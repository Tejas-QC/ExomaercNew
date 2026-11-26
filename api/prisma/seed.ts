import "dotenv/config";
import bcrypt from "bcrypt";
import prisma from "../lib/prisma.js";
import { seedGeography } from "./geographySeed.js";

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
        "List Customers", "Add Customers", "Edit Customers", "Delete Customers",
        "List Media", "Add Media", "Edit Media", "Delete Media",
        "List Brands", "Add Brands", "Edit Brands", "Delete Brands",
        "List General Settings", "Edit General Settings",
        "List Products", "Add Products", "Edit Products", "Delete Products", "Import Products", "Export Products",
        "List Categories", "Add Categories", "Edit Categories", "Delete Categories",
        "List Inventory", "Adjust Inventory", "Transfer Inventory", "List Stock History", "Manage Stock Locations",
        "List Taxes", "Edit Taxes", "List Shipping", "Edit Shipping", "List Coupons", "Edit Coupons", "Preview Pricing",
        "List Attributes", "Add Attributes", "Edit Attributes", "Delete Attributes",
    ];

    await Promise.all(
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

    for (const [slug, name] of [["standard", "Standard"], ["zero-rated", "Zero-rated"]]) {
        await prisma.taxClass.upsert({ where: { slug }, update: {}, create: { slug, name } });
    }

    await prisma.stockLocation.upsert({
        where: { code: "MAIN" }, update: {}, create: { code: "MAIN", name: "Main" },
    });

    const email = process.env.SEED_ADMIN_EMAIL?.trim();

    if (!email) {
        console.log("Roles and permissions seeded. Set SEED_ADMIN_EMAIL to bootstrap an admin.");
        return;
    }

    let admin = await prisma.admin.findFirst({
        where: { email, deletedAt: null },
    });

    if (!admin) {
        const password = process.env.SEED_ADMIN_PASSWORD;
        if (!password || password.length < 12) {
            throw new Error("Set SEED_ADMIN_PASSWORD to at least 12 characters to create the admin.");
        }

        admin = await prisma.admin.create({
            data: {
                firstName: "Super",
                lastName: "Admin",
                email,
                password: await bcrypt.hash(password, 12),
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

    await seedGeography();

    console.log("✅ Super Admin role ensured.");
    console.log("✅ Permissions ensured.");
    console.log("✅ Super Admin user ensured.");
    console.log("✅ Admin role assignment ensured.");
    console.log("✅ Country ensured.");
}

main()
    .catch((e) => {
        console.error(e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
