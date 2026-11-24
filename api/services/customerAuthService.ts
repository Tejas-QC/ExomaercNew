import bcrypt from "bcrypt";
import { createHash, randomBytes } from "node:crypto";
import type { Request, Response } from "express";
import { GraphQLError } from "graphql";
import prisma from "../lib/prisma.js";
import {
    generateCustomerAccessToken, generateCustomerRefreshToken, readCustomerSession,
    type CustomerSession,
} from "../lib/customerJwt.js";
import { env } from "../utils/env.js";
import { customerService, type CustomerInput } from "./customerService.js";
import { sendCustomerLink } from "./customerMailService.js";

const VERIFY = 1;
const RESET = 2;
const MINUTE = 60_000;
const cookieOptions = { httpOnly: true, secure: env.NODE_ENV === "production", sameSite: "lax" as const, path: "/" };
const loginAttempts = new Map<string, { count: number; until: number }>();
let dummyPasswordHash: Promise<string> | undefined;

function fail(message: string, code = "BAD_USER_INPUT"): never {
    throw new GraphQLError(message, { extensions: { code } });
}

function normalizedEmail(email: string) {
    const normalized = email.trim().toLowerCase();
    if (normalized.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)) {
        fail("Enter a valid email address.");
    }
    return normalized;
}

function checkPassword(password: string) {
    if (password.length < 12 || Buffer.byteLength(password, "utf8") > 72) {
        fail("Use a password of at least 12 characters and at most 72 bytes.");
    }
}

function digest(token: string) {
    return createHash("sha256").update(token).digest("hex");
}

function rateLimitLogin(email: string) {
    const now = Date.now();
    if (loginAttempts.size >= 10_000) {
        for (const [key, entry] of loginAttempts) if (entry.until <= now) loginAttempts.delete(key);
        if (loginAttempts.size >= 10_000 && !loginAttempts.has(email)) fail("Try again in a few minutes.", "RATE_LIMITED");
    }
    const entry = loginAttempts.get(email);
    const attempt = !entry || entry.until <= now ? { count: 0, until: now + 5 * MINUTE } : entry;
    if (attempt.count >= 10) fail("Too many sign-in attempts. Try again in a few minutes.", "RATE_LIMITED");
    attempt.count++;
    loginAttempts.set(email, attempt);
}

function setCookies(res: Response, session: CustomerSession) {
    res.cookie("customerAccessToken", generateCustomerAccessToken(session), { ...cookieOptions, maxAge: 15 * MINUTE });
    res.cookie("customerRefreshToken", generateCustomerRefreshToken(session), { ...cookieOptions, maxAge: 7 * 24 * 60 * MINUTE });
}

function clearCookies(res: Response) {
    res.clearCookie("customerAccessToken", cookieOptions);
    res.clearCookie("customerRefreshToken", cookieOptions);
}

/** Issues a hashed link with a per-account resend cooldown. */
async function issueLink(email: string, type: number) {
    const token = randomBytes(32).toString("base64url");
    const hash = digest(token);
    const now = new Date();
    const issued = await prisma.$transaction(async (tx) => {
        const accounts = await tx.$queryRaw<{ id: number; verified: number | boolean }[]>`
            SELECT id, verified FROM customers WHERE email = ${email}
            AND isActive = 1 AND deletedAt IS NULL FOR UPDATE
        `;
        const account = accounts[0];
        if (!account || Boolean(account.verified) !== (type === RESET)) return false;
        const latest = await tx.customerOtp.findFirst({
            where: { customerId: account.id, type }, orderBy: { id: "desc" }, select: { createdAt: true },
        });
        if (latest && now.getTime() - latest.createdAt.getTime() < MINUTE) return false;
        await tx.customerOtp.deleteMany({ where: { customerId: account.id, type } });
        await tx.customerOtp.create({
            data: {
                customerId: account.id, otp: hash, type,
                expiresAt: new Date(now.getTime() + (type === VERIFY ? 24 * 60 : 30) * MINUTE),
            },
        });
        return true;
    });
    if (!issued) return true;
    try {
        await sendCustomerLink(email, type === VERIFY ? "verify" : "reset", token);
    } catch (error) {
        await prisma.customerOtp.deleteMany({ where: { type, otp: hash } });
        console.error("Customer email delivery failed.", (error as { code?: string })?.code ?? "MAIL_CONFIGURATION");
    }
    return true;
}

/** Consumes an unexpired link once and updates the account in the same transaction. */
async function consumeLink(token: string, type: number, passwordHash?: string) {
    const invalidLink = "This link has expired or has already been used. Request a new one.";
    if (!/^[A-Za-z0-9_-]{43}$/.test(token)) fail(invalidLink);
    const match = await prisma.customerOtp.findFirst({
        where: { type, otp: digest(token) },
        select: { id: true, customerId: true },
    });
    if (!match) fail(invalidLink);
    return prisma.$transaction(async (tx) => {
        const accounts = await tx.$queryRaw<{ id: number }[]>`
            SELECT id FROM customers WHERE id = ${match.customerId}
            AND isActive = 1 AND deletedAt IS NULL FOR UPDATE
        `;
        if (!accounts.length) fail(invalidLink);
        const used = await tx.customerOtp.updateMany({
            where: { id: match.id, isVerified: false, expiresAt: { gt: new Date() } },
            data: { isVerified: true },
        });
        if (used.count !== 1) fail(invalidLink);
        await tx.customer.update({
            where: { id: match.customerId },
            data: passwordHash
                ? { password: passwordHash, sessionVersion: { increment: 1 } }
                : { verified: true },
            select: { id: true },
        });
        return true;
    });
}

export const customerAuthService = {
    async register(input: CustomerInput & { password: string }) {
        const email = normalizedEmail(input.email);
        checkPassword(input.password);
        const existing = await prisma.customer.findUnique({ where: { email }, select: { id: true } });
        if (!existing) {
            try {
                await customerService.create({ firstName: input.firstName, lastName: input.lastName, email, password: input.password });
            } catch (error) {
                const duplicate = await prisma.customer.findUnique({ where: { email }, select: { id: true } });
                if (!duplicate) throw error;
            }
        }
        return issueLink(email, VERIFY);
    },

    requestVerification(email: string) {
        return issueLink(normalizedEmail(email), VERIFY);
    },

    async verify(token: string, password: string) {
        if (!/^[A-Za-z0-9_-]{43}$/.test(token)) fail("Request a new verification link.");
        const link = await prisma.customerOtp.findFirst({
            where: { type: VERIFY, otp: digest(token), expiresAt: { gt: new Date() }, isVerified: false },
            select: { customer: { select: { password: true } } },
        });
        if (!link) fail("This link has expired or has already been used. Request a new one.");
        if (!password || Buffer.byteLength(password, "utf8") > 72 || !await bcrypt.compare(password, link.customer.password)) {
            fail("Enter the password you chose when the account was created.");
        }
        return consumeLink(token, VERIFY);
    },

    requestReset(email: string) {
        return issueLink(normalizedEmail(email), RESET);
    },

    async reset(token: string, password: string, res: Response) {
        checkPassword(password);
        if (!/^[A-Za-z0-9_-]{43}$/.test(token)) fail("Request a new password reset link.");
        const found = await prisma.customerOtp.findFirst({
            where: { type: RESET, otp: digest(token), expiresAt: { gt: new Date() }, isVerified: false },
            select: { id: true },
        });
        if (!found) fail("This link has expired or has already been used. Request a new one.");
        const result = await consumeLink(token, RESET, await bcrypt.hash(password, 12));
        clearCookies(res);
        return result;
    },

    async login(emailInput: string, password: string, res: Response) {
        const email = normalizedEmail(emailInput);
        rateLimitLogin(email);
        if (!password || Buffer.byteLength(password, "utf8") > 72) fail("Incorrect email or password.");
        const account = await prisma.customer.findUnique({
            where: { email }, select: { id: true, password: true, verified: true, isActive: true, deletedAt: true, sessionVersion: true },
        });
        const hash = account?.password ?? await (dummyPasswordHash ??= bcrypt.hash(randomBytes(24).toString("hex"), 12));
        const matches = await bcrypt.compare(password, hash);
        if (!account || !matches || !account.isActive || account.deletedAt) fail("Incorrect email or password.");
        if (!account.verified) fail("Verify your email before signing in.", "EMAIL_NOT_VERIFIED");
        loginAttempts.delete(email);
        setCookies(res, { customerId: account.id, sessionVersion: account.sessionVersion });
        return true;
    },

    async refresh(req: Request, res: Response) {
        const session = readCustomerSession(req.cookies.customerRefreshToken, "refresh");
        const customer = session && await prisma.customer.findFirst({
            where: {
                id: session.customerId, sessionVersion: session.sessionVersion,
                isActive: true, verified: true, deletedAt: null,
            },
            select: { id: true },
        });
        if (!session || !customer) {
            clearCookies(res);
            return false;
        }
        setCookies(res, session);
        return true;
    },

    logout(res: Response) {
        clearCookies(res);
        return true;
    },
};
