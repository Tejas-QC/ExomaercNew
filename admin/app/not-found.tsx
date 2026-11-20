"use client";

import Link from "next/link";
import {
    ArrowLeft,
    ArrowRight,
    Home,
    SearchX,
} from "lucide-react";

import { Button } from "@/components/ui/button";

export default function NotFound() {
    return (
        <main className="relative min-h-dvh overflow-hidden bg-brand-background text-white">

            <div className="pointer-events-none absolute inset-0 overflow-hidden">

                {/* Blue glow — same as login */}
                <div className="absolute -left-40 -top-40 h-[500px] w-[500px] rounded-full bg-brand-blue/20 blur-[120px]" />

                {/* Cyan glow — same as login */}
                <div className="absolute -bottom-40 right-0 h-[500px] w-[500px] rounded-full bg-brand-cyan/15 blur-[130px]" />

                {/* Center blue glow */}
                <div className="absolute left-1/2 top-1/2 h-[400px] w-[400px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-brand-blue/10 blur-[100px]" />

            </div>

            <div
                className="pointer-events-none absolute inset-0 opacity-[0.035]"
                style={{
                    backgroundImage:
                        "linear-gradient(rgba(255,255,255,0.8) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.8) 1px, transparent 1px)",
                    backgroundSize: "40px 40px",
                }}
            />

            <div className="pointer-events-none absolute right-20 top-28 h-32 w-32 rounded-full border border-white/10" />

            <div className="pointer-events-none absolute right-32 top-40 h-16 w-16 rounded-full border border-white/5" />

            <div className="pointer-events-none absolute bottom-24 left-20 h-24 w-24 rounded-full border border-white/10" />

            <div className="relative z-10 flex min-h-dvh flex-col">

                <header className="flex items-center justify-between px-6 py-7 sm:px-10 xl:px-14">

                    <Link
                        href="/"
                        className="group flex items-center gap-3"
                    >

                        <div className="flex h-11 w-11 items-center justify-center overflow-hidden rounded-xl bg-white shadow-lg shadow-black/20 transition-transform duration-200 group-hover:scale-105">
                            <span className="text-sm font-bold text-[#020B1C]">
                                EX
                            </span>
                        </div>

                        <div>
                            <p className="text-sm font-semibold text-white">
                                Exomaerc
                            </p>

                            <p className="mt-1 text-[11px] text-slate-500">
                                Management Platform
                            </p>
                        </div>
                    </Link>

                    <div className="hidden items-center gap-2 sm:flex">
                        <span className="relative flex h-2 w-2">

                            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-brand-cyan opacity-50" />

                            <span className="relative inline-flex h-2 w-2 rounded-full bg-brand-cyan" />

                        </span>
                        <span className="text-[11px] font-medium text-slate-500">
                            System operational
                        </span>
                    </div>
                </header>

                <section className="flex flex-1 items-center justify-center px-5 py-8 sm:px-8">
                    <div className="w-full max-w-xl text-center">
                        <div className="relative mx-auto w-fit">
                            <div className="absolute inset-0 scale-75 rounded-full bg-brand-blue/20 blur-[70px]" />
                            <h1
                                className="
                                    relative
                                    bg-gradient-to-r
                                    from-brand-blue-light
                                    via-brand-blue
                                    to-brand-cyan
                                    bg-clip-text
                                    text-[96px]
                                    font-semibold
                                    leading-none
                                    tracking-[-0.07em]
                                    text-transparent
                                    sm:text-[128px]
                                "
                            >
                                404
                            </h1>
                        </div>

                        <div className="mx-auto mt-5 flex h-14 w-14 items-center justify-center rounded-2xl border border-brand-border bg-brand-surface/70 shadow-xl shadow-black/30 backdrop-blur-sm">
                            <SearchX className="h-6 w-6 text-brand-cyan" />
                        </div>

                        <h2 className="mt-6 text-2xl font-semibold tracking-tight text-white sm:text-3xl">
                            Page not found
                        </h2>

                        <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-slate-400 sm:text-[15px]">
                            Sorry, we couldn't find the page you're looking
                            for. It may have been moved or no longer exists.
                        </p>

                        <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
                            <Button
                                asChild
                                className="
                                    h-11
                                    min-w-[170px]
                                    rounded-xl
                                    border-0
                                    bg-gradient-to-r
                                    from-brand-blue-dark
                                    to-brand-blue
                                    px-6
                                    text-sm
                                    font-medium
                                    text-white
                                    shadow-[0_8px_24px_rgba(0,102,214,0.25)]
                                    transition-all
                                    duration-200
                                    hover:-translate-y-0.5
                                    hover:from-brand-blue-dark
                                    hover:to-brand-blue
                                    hover:shadow-[0_10px_28px_rgba(0,102,214,0.35)]
                                "
                            >
                                <Link
                                    href="/"
                                    className="flex items-center justify-center gap-2"
                                >
                                    <Home className="h-4 w-4" />
                                    <span>Go to dashboard</span>
                                </Link>
                            </Button>

                            <Button
                                asChild
                                variant="outline"
                                className="
                                    h-11
                                    min-w-[120px]
                                    rounded-xl
                                    border-brand-border
                                    bg-brand-background
                                    px-6
                                    text-sm
                                    font-medium
                                    text-slate-200
                                    transition-all
                                    duration-200
                                    hover:-translate-y-0.5
                                    hover:border-brand-blue/60
                                    hover:bg-brand-background/80
                                    hover:text-white
                                "
                            >
                                <Link
                                    href="/login"
                                    className="flex items-center justify-center gap-2"
                                >
                                    <span>Sign in</span>
                                    <ArrowRight className="h-4 w-4" />
                                </Link>
                            </Button>
                        </div>

                        <button
                            type="button"
                            onClick={() => window.history.back()}
                            className="
                                mx-auto
                                mt-6
                                inline-flex
                                items-center
                                gap-2
                                rounded-lg
                                px-3
                                py-2
                                text-xs
                                font-medium
                                text-slate-500
                                transition-all
                                duration-200
                                hover:bg-white/[0.04]
                                hover:text-brand-blue
                            "
                        >
                            <ArrowLeft className="h-3.5 w-3.5" />
                            Go back
                        </button>
                    </div>
                </section>

                <footer className="px-6 py-5 text-center sm:px-8">
                    <div className="mx-auto max-w-xl border-t border-white/5 pt-4">

                        <p className="text-[10px] text-slate-600 sm:text-[11px]">
                            © 2026 Exomaerc · All rights reserved
                        </p>

                    </div>
                </footer>
            </div>
        </main>
    );
}