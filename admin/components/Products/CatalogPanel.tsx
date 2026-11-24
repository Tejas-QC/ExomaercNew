import type { ReactNode } from "react";

export default function CatalogPanel({ title, action, children, id }: {
    title: string;
    action?: ReactNode;
    children: ReactNode;
    id?: string;
}) {
    return <section id={id} className="min-w-0 overflow-visible rounded-xl border border-slate-200 bg-white shadow-sm">
        <header className="flex min-h-12 flex-wrap items-center justify-between gap-2 rounded-t-xl border-b border-slate-100 bg-slate-50 px-4 py-2.5">
            <h2 className="text-sm font-semibold text-slate-800">{title}</h2>
            {action}
        </header>
        <div className="space-y-4 p-4">{children}</div>
    </section>;
}
