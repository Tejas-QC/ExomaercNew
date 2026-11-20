import bcrypt from "bcrypt";
import { GraphQLError } from "graphql";
import type { Prisma } from "../generated/prisma/client.js";
import prisma from "../lib/prisma.js";

const staffFields = {
    id: true,
    firstName: true,
    lastName: true,
    email: true,
    isActive: true,
    adminRoles: {
        select: { role: { select: { id: true, slug: true, name: true } } },
    },
} satisfies Prisma.AdminSelect;

const roleGrants = {
    select: {
        role: {
            select: {
                slug: true,
                rolePermissions: { select: { permission: { select: { slug: true } } } },
            },
        },
    },
} satisfies Prisma.AdminRoleFindManyArgs;

interface StaffInput {
    firstName: string;
    lastName: string;
    email: string;
    roleIds?: number[] | null;
}

type Transaction = Prisma.TransactionClient;

function badInput(message: string): never {
    throw new GraphQLError(message, { extensions: { code: "BAD_USER_INPUT" } });
}

function forbidden(message: string): never {
    throw new GraphQLError(message, { extensions: { code: "FORBIDDEN" } });
}

function staffProfile(input: StaffInput) {
    const firstName = input.firstName.trim();
    const lastName = input.lastName.trim();
    const email = input.email.trim().toLowerCase();
    if (!firstName || !lastName || firstName.length > 100 || lastName.length > 100) {
        badInput("Enter a first and last name of up to 100 characters each.");
    }
    if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        badInput("Enter a valid email address.");
    }
    return { firstName, lastName, email };
}

function staffResult({ adminRoles, ...staff }: Prisma.AdminGetPayload<{ select: typeof staffFields }>) {
    return { ...staff, roles: adminRoles.map(({ role }) => role) };
}

/** Rechecks the actor and optionally the target inside the write transaction. */
async function authorize(tx: Transaction, actorId: number, permission: string, targetId?: number) {
    const actor = await tx.admin.findFirst({
        where: { id: actorId, isActive: true, deletedAt: null },
        select: { adminRoles: roleGrants },
    });
    if (!actor) forbidden("Your admin account is inactive.");

    const isSuper = actor.adminRoles.some(({ role }) => role.slug === "super-admin");
    const permissions = new Set(actor.adminRoles.flatMap(({ role }) =>
        role.rolePermissions.map(({ permission }) => permission.slug)));
    if (!isSuper && !permissions.has(permission)) forbidden("You cannot manage this admin.");

    const target = targetId === undefined ? null : await tx.admin.findFirst({
        where: { id: targetId, deletedAt: null },
        select: { isActive: true, adminRoles: roleGrants },
    });
    if (targetId !== undefined && !target) badInput("Admin user not found.");
    const targetIsSuper = target?.adminRoles.some(({ role }) => role.slug === "super-admin") ?? false;
    if (targetIsSuper && targetId !== actorId) {
        forbidden("Only the owner can manage this Super Admin account.");
    }
    if (!isSuper && target?.adminRoles.some(({ role }) =>
        role.rolePermissions.some(({ permission }) => !permissions.has(permission.slug)))) {
        forbidden("You cannot manage this admin.");
    }
    return { isSuper, target, targetIsSuper };
}

/** Keeps at least one active Super Admin when changing access. */
async function requireAnotherSuperAdmin(tx: Transaction, excludedId: number) {
    const another = await tx.admin.findFirst({
        where: {
            id: { not: excludedId },
            isActive: true,
            deletedAt: null,
            adminRoles: { some: { role: { slug: "super-admin" } } },
        },
        select: { id: true },
    });
    if (!another) badInput("Keep at least one active Super Admin.");
}

async function assignedRoles(tx: Transaction, roleIds: number[] | null | undefined, isSuper: boolean) {
    if (roleIds == null) return undefined;
    if (!isSuper) forbidden("Only a Super Admin can assign roles.");
    const ids = [...new Set(roleIds)];
    if (ids.length > 100) badInput("Select at most 100 roles.");
    const roles = await tx.role.findMany({
        where: { id: { in: ids } },
        select: { id: true, slug: true },
    });
    if (roles.length !== ids.length) badInput("One or more roles no longer exist.");
    return roles;
}

/** Retries competing writes so the last active Super Admin cannot be removed concurrently. */
async function writeStaff<T>(operation: (tx: Transaction) => Promise<T>): Promise<T> {
    for (let attempt = 0; ; attempt++) {
        try {
            return await prisma.$transaction(operation, { isolationLevel: "Serializable" });
        } catch (error) {
            const code = (error as { code?: string })?.code;
            if (code === "P2002") badInput("An admin already uses this email address.");
            if (code !== "P2034" || attempt >= 2) throw error;
        }
    }
}

export const adminService = {
    async getForEdit(actorId: number, id: number) {
        await authorize(prisma, actorId, "edit-admins", id);
        const staff = await prisma.admin.findFirst({
            where: { id, deletedAt: null },
            select: staffFields,
        });
        if (!staff) badInput("Admin user not found.");
        return staffResult(staff);
    },

    async list(actorId: number, search: string, first: number, after?: number | null) {
        const term = search.trim().slice(0, 254);
        const size = Math.min(Math.max(first, 1), 100);
        const rows = await prisma.admin.findMany({
            where: {
                deletedAt: null,
                AND: {
                    OR: [
                        { id: actorId },
                        { adminRoles: { none: { role: { slug: "super-admin" } } } },
                    ],
                },
                ...(after == null ? {} : { id: { gt: after } }),
                ...(term ? { OR: [
                    { firstName: { contains: term } },
                    { lastName: { contains: term } },
                    { email: { contains: term } },
                ] } : {}),
            },
            take: size + 1,
            orderBy: { id: "asc" },
            select: staffFields,
        });
        const data = rows.slice(0, size).map(staffResult);
        return { data, pageInfo: { hasNextPage: rows.length > size, endCursor: data.at(-1)?.id ?? null } };
    },

    async create(actorId: number, input: StaffInput & { password: string }) {
        const profile = staffProfile(input);
        if (input.password.length < 12 || Buffer.byteLength(input.password, "utf8") > 72) {
            badInput("Use a password of at least 12 characters and at most 72 bytes.");
        }
        const password = await bcrypt.hash(input.password, 12);
        return writeStaff(async (tx) => {
            const { isSuper } = await authorize(tx, actorId, "add-admins");
            const roles = await assignedRoles(tx, input.roleIds, isSuper);
            const staff = await tx.admin.create({
                data: { ...profile, password, adminRoles: { create: roles?.map(({ id }) => ({ roleId: id })) ?? [] } },
                select: staffFields,
            });
            await tx.adminActivityLog.create({ data: { actorId, targetId: staff.id, action: "ADMIN_CREATED" } });
            return staffResult(staff);
        });
    },

    async update(actorId: number, id: number, input: StaffInput) {
        const profile = staffProfile(input);
        return writeStaff(async (tx) => {
            const { isSuper, target, targetIsSuper } = await authorize(tx, actorId, "edit-admins", id);
            const roles = await assignedRoles(tx, input.roleIds, isSuper);
            if (target?.isActive && targetIsSuper && roles && !roles.some(({ slug }) => slug === "super-admin")) {
                await requireAnotherSuperAdmin(tx, id);
            }
            const staff = await tx.admin.update({
                where: { id },
                data: {
                    ...profile,
                    ...(roles ? { adminRoles: { deleteMany: {}, create: roles.map(({ id }) => ({ roleId: id })) } } : {}),
                },
                select: staffFields,
            });
            await tx.adminActivityLog.create({ data: { actorId, targetId: id, action: "ADMIN_UPDATED" } });
            return staffResult(staff);
        });
    },

    /** Removes access and keeps the admin record for audit history. */
    async remove(actorId: number, id: number) {
        return writeStaff(async (tx) => {
            const { targetIsSuper } = await authorize(tx, actorId, "delete-admins", id);
            if (targetIsSuper) forbidden("Super Admin accounts cannot be deleted.");
            if (actorId === id) forbidden("You cannot delete your own account.");

            await tx.admin.update({
                where: { id },
                data: { deletedAt: new Date(), isActive: false },
                select: { id: true },
            });
            await tx.adminActivityLog.create({ data: { actorId, targetId: id, action: "ADMIN_DELETED" } });
            return true;
        });
    },

    async setActive(actorId: number, id: number, isActive: boolean) {
        return writeStaff(async (tx) => {
            const { target } = await authorize(tx, actorId, "edit-admins", id);
            if (!isActive && actorId === id) badInput("You cannot deactivate your own account.");
            const staff = await tx.admin.update({ where: { id }, data: { isActive }, select: staffFields });
            if (target?.isActive !== isActive) {
                await tx.adminActivityLog.create({
                    data: { actorId, targetId: id, action: isActive ? "ADMIN_ACTIVATED" : "ADMIN_DEACTIVATED" },
                });
            }
            return staffResult(staff);
        });
    },
};
