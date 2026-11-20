"use client";

import { SidebarTrigger } from "@/components/ui/sidebar";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuGroup,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
    ChevronDown,
    LogOut,
    SquareAsterisk,
    UserRoundPen,
} from "lucide-react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/hooks/useAuth";
import { getInitials } from "@/utils/helper";
import { logoutUser } from "@/store/authSlice";
import { useAppDispatch } from "@/store/hooks";
import Image from "next/image";

export default function Header() {
    const dispatch = useAppDispatch();
    const router = useRouter();
    const { user } = useAuth();

    const handleLogout = async () => {
        await dispatch(logoutUser());
        router.push("/login");
    };

    const fullName =
        `${user?.firstName ?? ""} ${user?.lastName ?? ""}`.trim();

    return (
        <header className="h-18 w-full border-b border-slate-200 bg-white">
            <div className="flex h-full items-center justify-between px-4 sm:px-6">

                {/* Left */}
                <div className="flex items-center gap-4">
                    <SidebarTrigger
                        className="
                            h-9 w-9
                            rounded-lg
                            border border-slate-200
                            bg-white
                            text-slate-600
                            shadow-sm
                            transition-all
                            hover:border-brand-blue/30
                            hover:bg-brand-blue/5
                            hover:text-brand-blue
                        "
                    />
                </div>

                <div className="flex items-center">
                    <DropdownMenu>
                        <DropdownMenuTrigger>
                            <button
                                type="button"
                                className="
                                    flex items-center gap-2.5
                                    rounded-xl
                                    border border-transparent
                                    px-2 py-1.5
                                    outline-none
                                    transition-all
                                    hover:border-slate-200
                                    hover:bg-slate-50
                                    focus-visible:ring-2
                                    focus-visible:ring-brand-blue/20
                                "
                            >
                                {user?.profileImage ? (
                                    <Image
                                        src={user.profileImage}
                                        alt={fullName || "Admin"}
                                        width={40}
                                        height={40}
                                        className="
                                            h-9 w-9
                                            rounded-full
                                            border border-slate-200
                                            object-cover
                                        "
                                    />
                                ) : (
                                    <span
                                        className="
                                            flex h-9 w-9
                                            items-center justify-center
                                            rounded-full
                                            bg-gradient-to-br
                                            from-brand-blue
                                            to-brand-cyan
                                            text-xs
                                            font-semibold
                                            text-white
                                            shadow-sm
                                        "
                                    >
                                        {getInitials(fullName || "Admin")}
                                    </span>
                                )}

                                <div className="hidden text-left sm:flex sm:flex-col">
                                    <span className="text-xs font-semibold leading-4 text-[#020B1C]">
                                        Admin
                                    </span>

                                    <span className="max-w-32 truncate text-[11px] leading-4 text-slate-500">
                                        {fullName || "Administrator"}
                                    </span>
                                </div>

                                <ChevronDown
                                    className="h-4 w-4 text-slate-400 transition-transform"
                                />
                            </button>
                        </DropdownMenuTrigger>

                        <DropdownMenuContent
                            align="end"
                            sideOffset={8}
                            className="
                                w-64
                                rounded-xl
                                border border-slate-200
                                bg-white
                                p-1.5
                                shadow-xl
                                shadow-slate-900/10
                            "
                        >
                            <DropdownMenuGroup>
                                <DropdownMenuLabel className="px-3 py-3">
                                    <div className="flex items-center gap-3">
                                        {user?.profileImage ? (
                                            <Image
                                                src={user.profileImage}
                                                alt={fullName || "Admin"}
                                                width={40}
                                                height={40}
                                                className="
                                                    h-10 w-10
                                                    rounded-full
                                                    border border-slate-200
                                                    object-cover
                                                "
                                            />
                                        ) : (
                                            <span
                                                className="
                                                    flex h-10 w-10
                                                    shrink-0
                                                    items-center justify-center
                                                    rounded-full
                                                    bg-gradient-to-br
                                                    from-brand-blue
                                                    to-brand-cyan
                                                    text-xs
                                                    font-semibold
                                                    text-white
                                                "
                                            >
                                                {getInitials(
                                                    fullName || "Admin"
                                                )}
                                            </span>
                                        )}

                                        <div className="min-w-0">
                                            <p className="truncate text-sm font-semibold text-[#020B1C]">
                                                {fullName || "Administrator"}
                                            </p>

                                            <p className="truncate text-xs font-normal text-slate-500">
                                                {user?.email}
                                            </p>
                                        </div>
                                    </div>
                                </DropdownMenuLabel>

                                <DropdownMenuSeparator className="bg-slate-100" />

                                <Link href="/account/profile">
                                    <DropdownMenuItem
                                        className="
                                            cursor-pointer
                                            rounded-lg
                                            px-3 py-2.5
                                            text-slate-600
                                            focus:bg-brand-blue/5
                                            focus:text-brand-blue
                                        "
                                    >
                                        <UserRoundPen className="mr-3 h-4 w-4" />
                                        <span>Profile</span>
                                    </DropdownMenuItem>
                                </Link>

                                <Link href="/account/change-password">
                                    <DropdownMenuItem
                                        className="
                                            cursor-pointer
                                            rounded-lg
                                            px-3 py-2.5
                                            text-slate-600
                                            focus:bg-brand-blue/5
                                            focus:text-brand-blue
                                        "
                                    >
                                        <SquareAsterisk className="mr-3 h-4 w-4" />
                                        <span>Change Password</span>
                                    </DropdownMenuItem>
                                </Link>

                                <DropdownMenuSeparator className="my-1 bg-slate-100" />

                                <DropdownMenuItem
                                    onClick={handleLogout}
                                    className="
                                        cursor-pointer
                                        rounded-lg
                                        px-3 py-2.5
                                        text-red-500
                                        focus:bg-red-50
                                        focus:text-red-600
                                    "
                                >
                                    <LogOut className="mr-3 h-4 w-4" />
                                    <span>Logout</span>
                                </DropdownMenuItem>
                            </DropdownMenuGroup>
                        </DropdownMenuContent>
                    </DropdownMenu>
                </div>
            </div>
        </header>
    );
}