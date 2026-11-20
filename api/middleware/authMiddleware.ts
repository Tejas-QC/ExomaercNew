import type { Request } from "express";
import { verifyAccessToken } from "../lib/adminJwt.js";
import { defineAbility } from "../lib/ability.js";
import prisma from "../lib/prisma.js";
import permissionService from "../services/permissionService.js";

/** Loads an active admin and their current permissions from the admin session. */
export async function authMiddleware(req: Request) {
    const token = req.cookies.adminAccessToken;
    if (typeof token !== "string") return null;

    let payload;
    try {
        payload = verifyAccessToken(token);
    } catch {
        return null;
    }
    if (typeof payload === "string" || !Number.isSafeInteger(payload.id) || payload.id <= 0) {
        return null;
    }

    const admin = await prisma.admin.findFirst({
        where: { id: payload.id, deletedAt: null, isActive: true },
        select: { id: true, firstName: true, lastName: true, email: true },
    });
    if (!admin) return null;

    const { permissions, isSuperAdmin } = await permissionService.getAdminPermissions(admin.id);
    return { ...admin, permissions, isSuperAdmin, ability: defineAbility(permissions, isSuperAdmin) };
}
