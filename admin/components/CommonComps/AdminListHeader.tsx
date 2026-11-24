"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";

type AddAction = { label: string } & (
    { href: string; onClick?: never; disabled?: never } |
    { onClick: () => void; disabled?: boolean; href?: never }
);

interface AdminListHeaderProps {
    title: string;
    description: string;
    addAction?: AddAction;
    breadcrumb?: ReactNode;
}

export default function AdminListHeader({ title, description, addAction, breadcrumb }: AdminListHeaderProps) {
    return (
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
                <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
                <p className="mt-1 text-sm text-brand-text-subtle">{description}</p>
            </div>
            {(breadcrumb || addAction) && (
                <div className="flex flex-wrap items-center justify-between gap-3 sm:justify-end">
                    {breadcrumb}
                    {addAction && (
                        <Button
                            type={addAction.href ? undefined : "button"}
                            nativeButton={!addAction.href}
                            render={addAction.href ? <Link href={addAction.href} /> : undefined}
                            onClick={addAction.onClick}
                            disabled={addAction.disabled}
                            className="ml-auto h-10 w-fit rounded-lg bg-brand-blue px-4 text-sm font-medium text-white shadow-sm transition-all hover:bg-brand-blue-dark hover:shadow-md focus-visible:ring-2 focus-visible:ring-brand-blue/30"
                        >
                            <Plus aria-hidden="true" className="mr-1.5 h-4 w-4" />
                            {addAction.label}
                        </Button>
                    )}
                </div>
            )}
        </div>
    );
}
