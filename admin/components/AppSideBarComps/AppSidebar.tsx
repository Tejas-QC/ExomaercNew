"use client";

import {
    CalendarRange,
    ChevronDown,
    FileCog,
    Handshake,
    Images,
    Languages,
    LayoutDashboard,
    ListSortAscending,
    ListTree,
    LogOut,
    LucideIcon,
    NotepadText,
    Package,
    Boxes,
    History,
    Warehouse,
    Settings,
    ShieldCheck,
    ShieldUser,
    SquareDashedText,
    Tags,
    Transgender,
    Users,
    ShoppingBag,
    CirclePercent,
    TicketPercent,
    Truck,
    Calculator,
    Coins,
} from "lucide-react";

import Image from "next/image";
import Link from "next/link";
import clsx from "clsx";

import {
    Sidebar,
    SidebarContent,
    SidebarFooter,
    SidebarGroup,
    SidebarGroupContent,
    SidebarHeader,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
    SidebarMenuSub,
    SidebarMenuSubItem,
    useSidebar,
} from "@/components/ui/sidebar";

import {
    Collapsible,
    CollapsibleContent,
    CollapsibleTrigger,
} from "@/components/ui/collapsible";

import { useRouter, usePathname } from "next/navigation";
import { useAuth } from "@/hooks/useAuth";
import { logoutUser } from "@/store/authSlice";
import {
    hasPermission,
    Permission,
    PERMISSIONS,
} from "@/utils/hasPermission";
import { useAppDispatch } from "@/store/hooks";

type SidebarSubItem = {
    title: string;
    url: string;
    icon?: LucideIcon;
    permission: Permission;
};

type SidebarGroupType = {
    groupLabel: string;
    items: SidebarSubItem[];
};

type SidebarItem = {
    title: string;
    url?: string;
    icon: LucideIcon;
    permission: Permission;
    children?: SidebarGroupType[];
};

export default function AppSidebar() {
    const dispatch = useAppDispatch();
    const router = useRouter();
    const pathname = usePathname();
    const { state } = useSidebar();
    const { user } = useAuth();

    const items: SidebarItem[] = [
        {
            title: "Dashboard",
            url: "/",
            icon: LayoutDashboard,
            permission: PERMISSIONS.NO_PERMISSION,
        },
        {
            title: "Roles",
            url: "/roles",
            icon: ShieldCheck,
            permission: PERMISSIONS.ROLE.VIEW,
        },
        {
            title: "Admins",
            url: "/admins",
            icon: ShieldUser,
            permission: PERMISSIONS.ADMIN.VIEW,
        },
        {
            title: "Customers",
            url: "/customers",
            icon: Users,
            permission: PERMISSIONS.CUSTOMER.VIEW,
        },
        {
            title: "Products", url: "/products", icon: Package, permission: PERMISSIONS.PRODUCT.VIEW,
        },
        {
            title: "Inventory", url: "/inventory", icon: Boxes, permission: PERMISSIONS.INVENTORY.VIEW,
        },
        {
            title: "Stock History", url: "/stock-history", icon: History, permission: PERMISSIONS.INVENTORY.HISTORY,
        },
        {
            title: "Stock Locations", url: "/stock-locations", icon: Warehouse, permission: PERMISSIONS.INVENTORY.LOCATIONS,
        },
        {
            title: "Attributes", url: "/attributes", icon: ListSortAscending, permission: PERMISSIONS.ATTRIBUTE.VIEW,
        },
        {
            title: "Media Library", url: "/media", icon: Images, permission: PERMISSIONS.MEDIA.VIEW,
        },
        {
            title: "Categories", url: "/categories", icon: ListTree, permission: PERMISSIONS.CATEGORY.VIEW,
        },
        {
            title: "Brands", url: "/brands", icon: Tags, permission: PERMISSIONS.BRAND.VIEW,
        },
        {
            title: "Settings",
            icon: Settings,
            permission: PERMISSIONS.NO_PERMISSION,
            children: [
                {
                    groupLabel: "",
                    items: [
                        {
                            title: "Discount Coupons",
                            url: "/coupons",
                            icon: TicketPercent,
                            permission: PERMISSIONS.COUPON.VIEW,
                        },
                        {
                            title: "Taxes",
                            url: "/taxes",
                            icon: CirclePercent,
                            permission: PERMISSIONS.TAX.VIEW,
                        },
                        {
                            title: "Shipping",
                            url: "/shipping",
                            icon: Truck,
                            permission: PERMISSIONS.SHIPPING.VIEW,
                        },
                        {
                            title: "Pricing Preview",
                            url: "/pricing-preview",
                            icon: Calculator,
                            permission: PERMISSIONS.PRICING_PREVIEW,
                        },
                        {
                            title: "Currencies",
                            url: "/currencies",
                            icon: Coins,
                            permission: PERMISSIONS.TAX.VIEW,
                        },
                        {
                            title: "General Settings",
                            url: "/general-settings",
                            icon: FileCog,
                            permission: PERMISSIONS.GENERAL_SETTINGS.VIEW,
                        },
                    ],
                },
            ],
        },
    ];

    const handleLogout = async () => {
        await dispatch(logoutUser());
        router.push("/login");
    };

    const filteredItems = items
        .map((item) => {
            if (!item.children) {
                return hasPermission(user, item.permission) ? item : null;
            }

            const children = item.children
                .map((group) => ({
                    ...group,
                    items: group.items.filter((sub) =>
                        hasPermission(user, sub.permission)
                    ),
                }))
                .filter((group) => group.items.length > 0);

            if (children.length === 0) {
                return null;
            }

            return {
                ...item,
                children,
            };
        })
        .filter(Boolean) as SidebarItem[];

    return (
        <Sidebar
            collapsible="icon"
            className="border-r-0"
        >
            {/* Header */}
            <SidebarHeader className="border-b border-sidebar-border bg-sidebar">
                <Link
                    href="/"
                    className={clsx(
                        "flex w-full items-center transition-all duration-300",
                        state === "collapsed"
                            ? "justify-center py-4"
                            : "justify-start px-4 py-5"
                    )}
                >
                    {state === "collapsed" ? (
                        <Image
                            src="/images/metadata.webp"
                            width={48}
                            height={48}
                            alt="Exomaerc"
                            className="h-9 w-9 rounded-xl object-cover"
                            priority
                        />
                    ) : (
                        <div className="flex items-center gap-3">
                            <Image
                                src="/images/metadata.webp"
                                width={48}
                                height={48}
                                alt="Exomaerc"
                                className="h-10 w-10 rounded-xl object-cover"
                                priority
                            />

                            <div className="flex flex-col">
                                <span className="text-sm font-semibold text-sidebar-foreground">
                                    Exomaerc
                                </span>

                                <span className="text-[11px] text-sidebar-foreground/50">
                                    Management Platform
                                </span>
                            </div>
                        </div>
                    )}
                </Link>
            </SidebarHeader>

            {/* Content */}
            <SidebarContent className="bg-sidebar px-2 py-4">
                <SidebarGroup>
                    <SidebarGroupContent>
                        <SidebarMenu className="gap-1">
                            {filteredItems.map((item, index) => {
                                const isActive =
                                    item.url === "/"
                                        ? pathname === "/"
                                        : item.url
                                            ? pathname === item.url ||
                                            pathname.startsWith(
                                                item.url + "/"
                                            )
                                            : false;


                                if (item.children) {
                                    const isChildActive = item.children.some(
                                        (group) =>
                                            group.items.some(
                                                (sub) =>
                                                    pathname === sub.url ||
                                                    pathname.startsWith(
                                                        sub.url + "/"
                                                    )
                                            )
                                    );

                                    return (
                                        <Collapsible
                                            key={index}
                                            defaultOpen={isChildActive}
                                            className="group/collapsible"
                                        >
                                            <SidebarMenuItem className="mb-2">
                                                <CollapsibleTrigger className="group w-full">
                                                    <SidebarMenuButton
                                                        tooltip={item.title}
                                                        className={clsx(
                                                            "h-10 w-full rounded-xl px-3",
                                                            "text-slate-300",
                                                            "transition-all duration-200",
                                                            "hover:bg-sidebar-accent",
                                                            "hover:text-sidebar-accent-foreground",
                                                            isActive &&
                                                            "bg-sidebar-primary text-sidebar-primary-foreground shadow-lg shadow-brand-blue/20"
                                                        )}
                                                    >
                                                        <item.icon
                                                            className={clsx(
                                                                "w-5! h-5!",
                                                                isChildActive
                                                                    ? "text-white"
                                                                    : "text-slate-400"
                                                            )}
                                                        />

                                                        <span className="font-medium">
                                                            {item.title}
                                                        </span>

                                                        <ChevronDown
                                                            className="
                                                            ml-auto
                                                            h-4
                                                            w-4
                                                            transition-transform
                                                            duration-200
                                                            group-data-[state=open]/collapsible:rotate-180
                                                        "
                                                        />
                                                    </SidebarMenuButton>
                                                </CollapsibleTrigger>

                                                <CollapsibleContent>
                                                    <SidebarMenuSub
                                                        className="
                                                        ml-4
                                                        mt-1
                                                        border-l
                                                        border-brand-blue
                                                        pl-3
                                                    "
                                                    >
                                                        {item.children.map(
                                                            (group) =>
                                                                group.items.map(
                                                                    (
                                                                        sub,
                                                                        subIndex
                                                                    ) => {
                                                                        const isSubActive =
                                                                            pathname ===
                                                                            sub.url ||
                                                                            pathname.startsWith(
                                                                                sub.url +
                                                                                "/"
                                                                            );

                                                                        return (
                                                                            <Link
                                                                                key={
                                                                                    subIndex
                                                                                }
                                                                                href={
                                                                                    sub.url
                                                                                }
                                                                                className="block"
                                                                            >
                                                                                <SidebarMenuSubItem
                                                                                    className={clsx(
                                                                                        "flex h-9 items-center gap-2 rounded-lg px-3",
                                                                                        "text-sm text-slate-400",
                                                                                        "transition-all duration-200",
                                                                                        "hover:bg-brand-surface-hover",
                                                                                        "hover:text-white",
                                                                                        isSubActive &&
                                                                                        "bg-brand-blue/10 text-brand-blue-light"
                                                                                    )}
                                                                                >
                                                                                    {sub.icon && (
                                                                                        <sub.icon
                                                                                            className={clsx(
                                                                                                "h-4 w-4",
                                                                                                isSubActive
                                                                                                    ? "text-brand-blue-light"
                                                                                                    : "text-slate-500"
                                                                                            )}
                                                                                        />
                                                                                    )}

                                                                                    <span>
                                                                                        {
                                                                                            sub.title
                                                                                        }
                                                                                    </span>
                                                                                </SidebarMenuSubItem>
                                                                            </Link>
                                                                        );
                                                                    }
                                                                )
                                                        )}
                                                    </SidebarMenuSub>
                                                </CollapsibleContent>
                                            </SidebarMenuItem>
                                        </Collapsible>
                                    );
                                }

                                /*
                                 * Normal menu item
                                 */
                                return (
                                    <SidebarMenuItem key={index}>
                                        <Link
                                            href={item.url!}
                                            className="block w-full"
                                        >
                                            <SidebarMenuButton
                                                tooltip={item.title}
                                                className={clsx(
                                                    "h-10 w-full rounded-xl px-3",
                                                    "text-slate-400",
                                                    "transition-all duration-200",
                                                    "hover:bg-brand-surface-hover",
                                                    "hover:text-white",
                                                    isActive &&
                                                    "bg-gradient-to-r from-brand-blue-dark to-brand-blue text-white shadow-lg shadow-brand-blue/20"
                                                )}
                                            >
                                                <item.icon
                                                    className={clsx(
                                                        "w-5! h-5!",
                                                        isActive
                                                            ? "text-white"
                                                            : "text-slate-500"
                                                    )}
                                                />

                                                <span className="font-medium">
                                                    {item.title}
                                                </span>
                                            </SidebarMenuButton>
                                        </Link>
                                    </SidebarMenuItem>
                                );
                            })}
                        </SidebarMenu>
                    </SidebarGroupContent>
                </SidebarGroup>
            </SidebarContent>

            {/* Footer */}
            <SidebarFooter className="border-t border-sidebar-border bg-sidebar p-2">
                <SidebarMenu>
                    <SidebarMenuItem>
                        <SidebarMenuButton
                            tooltip="Logout"
                            onClick={handleLogout}
                            className="
                            h-10
                            rounded-xl
                            px-3
                            text-slate-300
                            transition-all
                            duration-200
                            hover:bg-red-500/10
                            hover:text-red-300
                        "
                        >
                            <LogOut className="h-[18px] w-[18px]" />

                            <span className="font-medium">
                                Logout
                            </span>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                </SidebarMenu>
            </SidebarFooter>
        </Sidebar>
    );
}