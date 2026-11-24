import type { ReactNode } from "react";

export default function ProductPanel({ title, action, children, flush = false }: {
    title: string;
    action?: ReactNode;
    children: ReactNode;
    flush?: boolean;
}) {
    return <section className="min-w-0 rounded-xl border border-slate-200 bg-white shadow-sm">
        <header className="flex min-h-12 flex-wrap items-center justify-between gap-2 rounded-t-xl border-b border-slate-200 bg-slate-50 px-4 py-2">
            <h2 className="text-sm font-semibold text-slate-800">{title}</h2>
            {action}
        </header>
        <div className={flush ? "min-w-0" : "min-w-0 space-y-4 p-4"}>{children}</div>
    </section>;
}
