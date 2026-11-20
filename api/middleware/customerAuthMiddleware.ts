import type { Request } from "express";
import { readCustomerSession } from "../lib/customerJwt.js";
import prisma from "../lib/prisma.js";

/** Loads only a current session for an active, verified customer. */
export async function customerAuthMiddleware(req: Request) {
    const session = readCustomerSession(req.cookies.customerAccessToken, "access");
    if (!session) return null;

    return prisma.customer.findFirst({
        where: {
            id: session.customerId, sessionVersion: session.sessionVersion,
            deletedAt: null, isActive: true, verified: true,
        },
        select: { id: true, sessionVersion: true },
    });
}
