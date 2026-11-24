import type { ReactNode } from "react";

export default function ProductPanel({ title, action, children, flush = false }: {
    title: string;
    action?: ReactNode;
    children: ReactNode;
    flush?: boolean;
}) {
    return <section className="min-w-0 rounded-sm border border-slate-300 bg-white shadow-sm">
        <header className="flex min-h-10 flex-wrap items-center gap-x-3 gap-y-1 border-b border-slate-200 px-3 py-1.5">
            <h2 className="text-sm font-semibold text-slate-800">{title}</h2>
            {action}
        </header>
        <div className={flush ? "min-w-0" : "min-w-0 space-y-3 p-3"}>{children}</div>
    </section>;
}
