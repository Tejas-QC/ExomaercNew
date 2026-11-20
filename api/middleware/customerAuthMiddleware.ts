import type { Request } from "express";
import { verifyCustomerAccessToken } from "../lib/customerJwt.js";
import prisma from "../lib/prisma.js";

/** Loads an active, verified customer from the storefront session cookie. */
export async function customerAuthMiddleware(req: Request) {
    const token = req.cookies.customerAccessToken;
    if (typeof token !== "string") return null;

    let payload;
    try {
        payload = verifyCustomerAccessToken(token);
    } catch {
        return null;
    }
    if (typeof payload === "string" || !Number.isSafeInteger(payload.id) || payload.id <= 0) {
        return null;
    }

    return prisma.customer.findFirst({
        where: { id: payload.id, deletedAt: null, isActive: true, verified: true },
        select: { id: true, email: true, firstName: true, lastName: true },
    });
}
