import bcrypt from "bcrypt";
import { GraphQLError } from "graphql";
import type { CustomerSession } from "../lib/customerJwt.js";
import { Prisma } from "../generated/prisma/client.js";
import prisma from "../lib/prisma.js";
import storageService, { type ImageUpload } from "./storageService.js";

const customerFields = {
    id: true, firstName: true, lastName: true, email: true,
    phoneCode: true, phone: true, profileImage: true, verified: true, isActive: true,
} satisfies Prisma.CustomerSelect;

export interface CustomerInput {
    firstName: string;
    lastName: string;
    email: string;
    phoneCode?: string | null;
    phone?: string | null;
    profileImage?: ImageUpload | null;
}

export interface AddressInput {
    addressName: string;
    firstName: string;
    lastName: string;
    companyName?: string | null;
    addressLine1: string;
    addressLine2?: string | null;
    city: string;
    state?: string | null;
    postalCode?: string | null;
    countryCode: string;
    phoneCode?: string | null;
    phone?: string | null;
}

function invalid(message: string): never {
    throw new GraphQLError(message, { extensions: { code: "BAD_USER_INPUT" } });
}

function field(value: string, max: number, label: string) {
    const cleaned = value.trim();
    if (!cleaned || cleaned.length > max) invalid(`${label} is required and must be at most ${max} characters.`);
    return cleaned;
}

function optional(value: string | null | undefined, max: number, label: string) {
    return value?.trim() ? field(value, max, label) : null;
}

function contact({ phoneCode, phone }: Pick<CustomerInput, "phoneCode" | "phone">) {
    const code = optional(phoneCode, 10, "Phone code");
    const number = optional(phone, 32, "Phone number");
    if (code && (!/^\+[1-9]\d{0,7}$/.test(code) || !number)) invalid("Enter a valid phone code with a phone number.");
    if (number && (!/^[\d+(). -]+$/.test(number) || !/\d/.test(number))) invalid("Enter a valid phone number.");
    return { phoneCode: code, phone: number };
}

function profile(input: CustomerInput) {
    const email = field(input.email, 254, "Email").toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) invalid("Enter a valid email address.");
    return {
        email,
        firstName: field(input.firstName, 100, "First name"),
        lastName: field(input.lastName, 100, "Last name"),
        ...contact(input),
    };
}

function addressData(input: AddressInput) {
    const countryCode = field(input.countryCode, 2, "Country code").toUpperCase();
    if (!/^[A-Z]{2}$/.test(countryCode)) invalid("Enter a two-letter country code.");
    return {
        addressName: field(input.addressName, 80, "Address name"),
        firstName: field(input.firstName, 100, "First name"),
        lastName: field(input.lastName, 100, "Last name"),
        companyName: optional(input.companyName, 120, "Company name"),
        addressLine1: field(input.addressLine1, 200, "Address line 1"),
        addressLine2: optional(input.addressLine2, 200, "Address line 2"),
        city: field(input.city, 100, "City"),
        state: optional(input.state, 100, "State"),
        postalCode: optional(input.postalCode, 24, "Postal code"),
        countryCode,
        ...contact(input),
    };
}

function sessionWhere(session: CustomerSession) {
    return { id: session.customerId, sessionVersion: session.sessionVersion, verified: true, isActive: true, deletedAt: null };
}

function customerError(error: unknown): never {
    const code = (error as { code?: string })?.code;
    if (code === "P2002") invalid("A customer already uses this email address.");
    if (code === "P2025") invalid("Customer or address not found.");
    throw error;
}

async function cleanCustomerImage(key: string | null | undefined) {
    if (!key || !/^customer-profile-images\/[0-9a-f-]+\.(jpg|png|webp)$/.test(key)) return;
    try {
        await storageService.deleteFile(key);
    } catch (error) {
        console.error("Could not clean up a customer profile image.", error);
    }
}

/** Serializes address changes for the same customer to keep the default unique. */
async function writeAddress<T>(
    customerId: number, operation: (tx: Prisma.TransactionClient) => Promise<T>, session?: CustomerSession,
) {
    try {
        return await prisma.$transaction(async (tx) => {
            const rows = await tx.$queryRaw<{ id: number }[]>`
                SELECT id FROM customers WHERE id = ${customerId} AND deletedAt IS NULL
                ${session ? Prisma.sql`AND verified = 1 AND isActive = 1 AND session_version = ${session.sessionVersion}` : Prisma.empty}
                FOR UPDATE
            `;
            if (!rows.length) invalid("Customer not found.");
            return operation(tx);
        });
    } catch (error) {
        customerError(error);
    }
}

export const customerService = {
    async list(search: string, first: number, after?: number | null) {
        const term = search.trim().slice(0, 254);
        const size = Math.min(100, Math.max(1, first));
        const rows = await prisma.customer.findMany({
            where: {
                deletedAt: null,
                ...(after == null ? {} : { id: { gt: after } }),
                ...(term ? { OR: [
                    { firstName: { contains: term } },
                    { lastName: { contains: term } },
                    { email: { contains: term } },
                    { phone: { contains: term } },
                ] } : {}),
            },
            orderBy: { id: "asc" },
            take: size + 1,
            select: customerFields,
        });
        const data = rows.slice(0, size);
        return { data, pageInfo: { hasNextPage: rows.length > size, endCursor: data.at(-1)?.id ?? null } };
    },

    async get(id: number) {
        const customer = await prisma.customer.findFirst({
            where: { id, deletedAt: null },
            select: {
                ...customerFields,
                addresses: { orderBy: [{ isDefault: "desc" }, { id: "desc" }] },
            },
        });
        if (!customer) invalid("Customer not found.");
        return customer;
    },

    async getOwn(session: CustomerSession) {
        return prisma.customer.findFirst({
            where: sessionWhere(session),
            select: {
                ...customerFields,
                addresses: { orderBy: [{ isDefault: "desc" }, { id: "desc" }] },
            },
        });
    },

    async updateOwn(session: CustomerSession, input: Omit<CustomerInput, "email" | "profileImage">) {
        const data = {
            firstName: field(input.firstName, 100, "First name"),
            lastName: field(input.lastName, 100, "Last name"),
            ...contact(input),
        };
        try {
            return await prisma.customer.update({ where: sessionWhere(session), data, select: customerFields });
        } catch (error) {
            customerError(error);
        }
    },

    async create(input: CustomerInput & { password: string }) {
        const data = profile(input);
        if (input.password.length < 12 || Buffer.byteLength(input.password, "utf8") > 72) {
            invalid("Use a password of at least 12 characters and at most 72 bytes.");
        }
        const password = await bcrypt.hash(input.password, 12);
        const imageKey = input.profileImage ? await storageService.uploadCustomerProfileImage(input.profileImage) : null;
        try {
            return await prisma.customer.create({
                data: { ...data, password, profileImage: imageKey },
                select: customerFields,
            });
        } catch (error) {
            await cleanCustomerImage(imageKey);
            customerError(error);
        }
    },

    async update(id: number, input: CustomerInput) {
        const data = profile(input);
        const imageKey = input.profileImage ? await storageService.uploadCustomerProfileImage(input.profileImage) : null;
        let result;
        try {
            result = await prisma.$transaction(async (tx) => {
                const existing = await tx.customer.findFirst({
                    where: { id, deletedAt: null },
                    select: { email: true, profileImage: true },
                });
                if (!existing) invalid("Customer not found.");
                const updated = await tx.customer.update({
                    where: { id, deletedAt: null },
                    data: {
                        ...data,
                        ...(data.email !== existing.email ? {
                            verified: false,
                            sessionVersion: { increment: 1 },
                            customerOtps: { deleteMany: {} },
                        } : {}),
                        ...(imageKey ? { profileImage: imageKey } : {}),
                    },
                    select: customerFields,
                });
                return { updated, previousImage: existing.profileImage };
            }, { isolationLevel: "Serializable" });
        } catch (error) {
            await cleanCustomerImage(imageKey);
            customerError(error);
        }
        if (imageKey) await cleanCustomerImage(result.previousImage);
        return result.updated;
    },

    async setActive(id: number, isActive: boolean) {
        try {
            return await prisma.customer.update({
                where: { id, deletedAt: null }, data: { isActive, ...(!isActive ? { sessionVersion: { increment: 1 } } : {}) }, select: customerFields,
            });
        } catch (error) {
            customerError(error);
        }
    },

    async remove(id: number) {
        try {
            await prisma.customer.update({
                where: { id, deletedAt: null }, data: { deletedAt: new Date(), isActive: false },
                select: { id: true },
            });
            return true;
        } catch (error) {
            customerError(error);
        }
    },

    async addAddress(customerId: number, input: AddressInput, session?: CustomerSession) {
        const data = addressData(input);
        return writeAddress(customerId, async (tx) => {
            const count = await tx.customerAddress.count({ where: { customerId } });
            return tx.customerAddress.create({ data: { ...data, customerId, isDefault: count === 0 } });
        }, session);
    },

    async updateAddress(customerId: number, id: number, input: AddressInput, session?: CustomerSession) {
        const data = addressData(input);
        return writeAddress(customerId, (tx) => tx.customerAddress.update({ where: { id, customerId }, data }), session);
    },

    async makeDefault(customerId: number, id: number, session?: CustomerSession) {
        return writeAddress(customerId, async (tx) => {
            await tx.customerAddress.updateMany({ where: { customerId, isDefault: true, id: { not: id } }, data: { isDefault: false } });
            return tx.customerAddress.update({ where: { id, customerId }, data: { isDefault: true } });
        }, session);
    },

    async removeAddress(customerId: number, id: number, session?: CustomerSession) {
        return writeAddress(customerId, async (tx) => {
            const removed = await tx.customerAddress.delete({ where: { id, customerId }, select: { isDefault: true } });
            if (removed.isDefault) {
                const latest = await tx.customerAddress.findFirst({ where: { customerId }, orderBy: { id: "desc" }, select: { id: true } });
                if (latest) await tx.customerAddress.update({ where: { id: latest.id, customerId }, data: { isDefault: true } });
            }
            return true;
        }, session);
    },
};
