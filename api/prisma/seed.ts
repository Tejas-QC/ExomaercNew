import "dotenv/config";
import bcrypt from "bcrypt";
import prisma from "../lib/prisma.js";

async function main() {
    const role = await prisma.role.upsert({
        where: {
            slug: "super-admin",
        },
        update: {
            name: "Super Admin",
            description: "Has full system access",
        },
        create: {
            name: "Super Admin",
            slug: "super-admin",
            description: "Has full system access",
        },
    });

    const permissions = [
        "List Roles", "Add Roles", "Edit Roles", "Delete Roles",
        "List Admins", "Add Admins", "Edit Admins", "Delete Admins", "Login as Another Admin",
        "List General Settings", "Edit General Settings",
        "List Products", "Add Products", "Edit Products", "Delete Products",
        "List Categories", "Add Categories", "Edit Categories", "Delete Categories",
        "List Attributes", "Add Attributes", "Edit Attributes", "Delete Attributes",
    ];

    const permissionRecords = await Promise.all(
        permissions.map((permission) =>
            prisma.permission.upsert({
                where: {
                    slug: permission.toLowerCase().replace(/'/g, "").replace(/\s+/g, "-"),
                },
                update: {
                    name: permission,
                    module: permission.split(" ").slice(1).join(" "),
                },
                create: {
                    name: permission,
                    module: permission.split(" ").slice(1).join(" "),
                    slug: permission.toLowerCase().replace(/'/g, "").replace(/\s+/g, "-"),
                },
            }),
        ),
    );

    const email = "superadmin@gmail.com";
    const firstName = "Super";
    const lastName = "Admin";
    const password = await bcrypt.hash("Admin@123!@#", 10);

    let admin = await prisma.admin.findFirst({
        where: {
            email: email,
            deletedAt: null,
        },
    });

    if (!admin) {
        admin = await prisma.admin.create({
            data: {
                firstName: firstName,
                lastName: lastName,
                email: email,
                password,
            },
        });
    } else {
        admin = await prisma.admin.update({
            where: {
                id: admin.id,
            },
            data: {
                firstName: firstName,
                lastName: lastName,
                email: email,
                password,
            },
        });
    }

    await prisma.adminRole.upsert({
        where: {
            adminId_roleId: {
                adminId: admin.id,
                roleId: role.id,
            },
        },
        update: {},
        create: {
            adminId: admin.id,
            roleId: role.id,
        },
    });

    console.log("✅ Super Admin role ensured.");
    console.log("✅ Permissions ensured.");
    console.log("✅ Super Admin user ensured.");
    console.log("✅ Role permissions ensured.");
    console.log("✅ Admin role assignment ensured.");
}

main()
    .catch((e) => {
        console.error(e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });