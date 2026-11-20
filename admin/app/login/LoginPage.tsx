"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { LockKeyhole } from "lucide-react";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import InputField from "@/components/CommonComps/InputField";
import { toast } from "sonner";
import { toastStyles } from "@/utils/toastStyles";
import { useFormHandler } from "@/hooks/useFormHandler";
import { loginUser, clearError } from "@/store/authSlice";
import { getGraphQLError } from "@/utils/graphqlError";
import Image from "next/image";

interface LoginPageProps {
    redirect: string;
}

export default function LoginPage({ redirect, }: LoginPageProps) {

    const dispatch = useAppDispatch();
    const router = useRouter();

    const { status } = useAppSelector((state) => state.auth);

    const {
        form,
        handleChange,
        errors,
        setErrors,
    } = useFormHandler({
        email: "",
        password: "",
    });

    useEffect(() => {
        return () => {
            dispatch(clearError());
        };
    }, [dispatch]);

    const validate = () => {
        const newErrors: {
            email?: string;
            password?: string;
        } = {};

        if (!form.email.trim()) { newErrors.email = "Email is required"; }
        if (!form.password.trim()) { newErrors.password = "Password is required"; }

        setErrors(newErrors);

        return Object.keys(newErrors).length === 0;
    };

    const handleSubmit = async (event: React.SubmitEvent<HTMLFormElement>) => {
        event.preventDefault();

        if (!validate()) return;

        try {
            await dispatch(
                loginUser({
                    email: form.email,
                    password: form.password,
                })
            ).unwrap();

            toast.success("Login successful", toastStyles.success);
            router.replace(redirect);
        } catch (error) {
            toast.error(getGraphQLError(error), toastStyles.error);
        }
    };

    return (
        <main className="min-h-dvh overflow-hidden bg-[#F4F8FC]">
            <div className="grid min-h-dvh lg:grid-cols-2">

                {/* LEFT SIDE */}
                <section className="relative hidden overflow-hidden bg-brand-background lg:flex">

                    {/* Background gradients */}
                    <div className="absolute inset-0">
                        <div className="absolute -left-32 -top-32 h-[500px] w-[500px] rounded-full bg-brand-blue/20 blur-[120px]" />

                        <div className="absolute -bottom-40 right-0 h-[500px] w-[500px] rounded-full bg-brand-cyan/15 blur-[130px]" />

                        <div className="absolute left-1/2 top-1/2 h-[400px] w-[400px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#087CFF]/10 blur-[100px]" />
                    </div>

                    {/* Grid */}
                    <div
                        className="absolute inset-0 opacity-[0.035]"
                        style={{
                            backgroundImage:
                                "linear-gradient(rgba(255,255,255,0.8) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.8) 1px, transparent 1px)",
                            backgroundSize: "40px 40px",
                        }}
                    />

                    {/* Decorative circles */}
                    <div className="absolute right-20 top-28 h-32 w-32 rounded-full border border-white/10" />

                    <div className="absolute right-32 top-40 h-16 w-16 rounded-full border border-white/5" />

                    <div className="absolute bottom-24 left-20 h-24 w-24 rounded-full border border-white/10" />

                    {/* Content */}
                    <div className="relative z-10 flex min-h-dvh w-full flex-col px-10 py-7 xl:px-14">

                        {/* Logo */}
                        <div className="flex items-center gap-3">
                            <div className="flex h-11 w-11 items-center justify-center overflow-hidden rounded-xl">
                                <Image
                                    src="/images/metadata.webp"
                                    alt="Exomaerc"
                                    width={44}
                                    height={44}
                                    className="h-11 w-11 object-cover"
                                    priority
                                />
                            </div>

                            <div>
                                <p className="text-sm font-semibold text-white">
                                    Exomaerc
                                </p>

                                <p className="text-[11px] text-slate-500">
                                    Management Platform
                                </p>
                            </div>
                        </div>

                        {/* Hero */}
                        <div className="my-auto max-w-xl py-8">

                            {/* Badge */}
                            <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-brand-border bg-[#06152E]/70 px-3.5 py-1.5 backdrop-blur-sm">

                                <span className="relative flex h-2 w-2">
                                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#19C8F5] opacity-50" />

                                    <span className="relative inline-flex h-2 w-2 rounded-full bg-[#19C8F5]" />
                                </span>

                                <span className="text-xs font-medium text-slate-300">
                                    Powerful tools for your business
                                </span>
                            </div>

                            {/* Heading */}
                            <h1 className="text-4xl font-semibold leading-[1.02] tracking-[-0.03em] text-white xl:text-[54px]">
                                Everything you need

                                <span className="mt-1 block bg-gradient-to-r from-[#4DA3FF] via-[#168CFF] to-[#19C8F5] bg-clip-text text-transparent">
                                    to run your store.
                                </span>
                            </h1>

                            {/* Description */}
                            <p className="mt-5 max-w-lg text-sm leading-6 text-slate-400">
                                Manage your products, orders, customers and
                                business operations from one simple and powerful
                                administration platform.
                            </p>

                            {/* Dashboard Preview */}
                            <div className="relative mt-6 max-w-[460px]">

                                <div className="absolute -inset-4 rounded-3xl bg-brand-blue/15 blur-2xl" />

                                <div className="relative overflow-hidden rounded-2xl border border-brand-border bg-white/[0.045] shadow-2xl shadow-black/30 backdrop-blur-xl">

                                    {/* Header */}
                                    <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">

                                        <div>
                                            <p className="text-xs font-medium text-white">
                                                Store overview
                                            </p>

                                            <p className="mt-1 text-[10px] text-slate-500">
                                                Your business at a glance
                                            </p>
                                        </div>

                                        <div className="rounded-lg border border-white/10 bg-white/5 px-2.5 py-1.5">
                                            <span className="text-[10px] text-slate-400">
                                                This month
                                            </span>
                                        </div>

                                    </div>

                                    {/* Stats */}
                                    <div className="grid grid-cols-3 gap-2.5 p-3">

                                        <Stat
                                            title="Revenue"
                                            value="$24.8K"
                                            change="+12.5%"
                                        />

                                        <Stat
                                            title="Orders"
                                            value="1,284"
                                            change="+8.2%"
                                        />

                                        <Stat
                                            title="Customers"
                                            value="8,492"
                                            change="+5.4%"
                                        />

                                    </div>

                                    {/* Chart */}
                                    <div className="px-3 pb-3">

                                        <div className="rounded-xl border border-white/10 bg-white/[0.025] p-4">

                                            <div className="mb-4 flex items-center justify-between">

                                                <p className="text-[10px] text-slate-400">
                                                    Sales overview
                                                </p>

                                                <span className="text-[9px] text-slate-600">
                                                    Last 7 days
                                                </span>

                                            </div>

                                            <div className="flex h-12 items-end gap-2">

                                                {[30, 45, 38, 65, 52, 78, 92].map(
                                                    (height, index) => (
                                                        <div
                                                            key={index}
                                                            className="flex-1 rounded-t bg-gradient-to-t from-[#087CFF] to-[#19C8F5]"
                                                            style={{
                                                                height: `${height}%`,
                                                            }}
                                                        />
                                                    )
                                                )}

                                            </div>

                                        </div>

                                    </div>

                                </div>
                            </div>

                        </div>

                        {/* Footer */}
                        <div className="flex items-center justify-between border-t border-white/5 pt-3">

                            <p className="text-xs text-slate-600">
                                © 2026 Exomaerc
                            </p>

                            <div className="flex items-center gap-4 text-[11px] text-slate-600">
                                <span>Secure</span>
                                <span>•</span>
                                <span>Reliable</span>
                            </div>

                        </div>

                    </div>
                </section>

                {/* RIGHT SIDE */}
                <section className="flex min-h-dvh w-full items-center justify-center bg-[#F4F8FC] px-5 py-8 sm:px-8 md:px-12 lg:px-16 xl:px-20">

                    <div className="w-full max-w-md">

                        {/* Mobile Logo */}
                        <div className="mb-8 flex items-center gap-3 lg:hidden">
                            <div className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-xl">
                                <Image
                                    src="/metadata.webp"
                                    alt="Exomaerc"
                                    width={40}
                                    height={40}
                                    className="h-10 w-10 object-cover"
                                    priority
                                />
                            </div>

                            <span className="text-lg font-semibold text-slate-950">
                                Exomaerc
                            </span>
                        </div>

                        {/* Header */}
                        <div className="mb-8">

                            <h2 className="text-2xl font-semibold tracking-tight text-slate-950 sm:text-3xl">
                                Welcome back
                            </h2>

                            <p className="mt-2 text-sm leading-6 text-slate-500">
                                Sign in to access your admin dashboard.
                            </p>

                        </div>

                        {/* Form */}
                        <form
                            onSubmit={handleSubmit}
                            className="space-y-5"
                        >

                            {/* Email */}
                            <div className="space-y-2">
                                <InputField
                                    label="Email"
                                    type="email"
                                    placeholder="Enter email"
                                    value={form.email}
                                    onChange={handleChange("email")}
                                    error={errors.email ?? ""}
                                    required
                                />
                            </div>

                            {/* Password */}
                            <div className="space-y-2">
                                <InputField
                                    label="Password"
                                    type="password"
                                    placeholder="Enter password"
                                    value={form.password}
                                    onChange={handleChange("password")}
                                    error={errors.password ?? ""}
                                    required
                                />
                            </div>

                            {/* Forgot password */}
                            <div className="flex justify-end">

                                <Link
                                    href="/forgot-password"
                                    className="text-sm font-medium text-slate-500 transition hover:text-slate-950 hover:underline"
                                >
                                    Forgot password?
                                </Link>

                            </div>

                            {/* Submit */}
                            <Button
                                type="submit"
                                className="mt-1.5 w-full bg-gradient-to-r from-brand-blue-dark to-brand-blue text-white shadow-lg shadow-brand-blue/25 transition-all hover:from-[#004A9E] hover:to-[#0066C2]"
                                disabled={status === "loading"}
                            >
                                {status === "loading" && (
                                    <Spinner data-icon="inline-start" />
                                )}
                                {status === "loading"
                                    ? "Signing in..."
                                    : "Sign In"}
                            </Button>

                        </form>

                        {/* Security */}
                        <div className="mt-8 flex items-center justify-center gap-2 text-xs text-slate-400">
                            <LockKeyhole className="h-3.5 w-3.5" />
                            <span>
                                Secure admin access
                            </span>
                        </div>

                    </div>
                </section>

            </div>
        </main>
    );
}


interface StatProps {
    title: string;
    value: string;
    change: string;
}

function Stat({
    title,
    value,
    change,
}: StatProps) {
    return (
        <div className="rounded-xl border border-white/10 bg-white/[0.035] p-3">
            <p className="text-[10px] text-slate-500">
                {title}
            </p>

            <p className="mt-2 text-sm font-semibold text-white">
                {value}
            </p>

            <p className="mt-1 text-[9px] text-emerald-400">
                {change}
            </p>
        </div>
    );
}