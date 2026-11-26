"use client";

import { useMutation, useQuery } from "@apollo/client/react";
import { Calculator, MapPin, ShoppingBag, Tag } from "lucide-react";
import { useState, type FormEvent } from "react";
import AdminListHeader from "@/components/CommonComps/AdminListHeader";
import DataTable from "@/components/CommonComps/DataTable";
import GeographySelect from "@/components/CommonComps/GeographySelect";
import InputField from "@/components/CommonComps/InputField";
import SelectField from "@/components/CommonComps/SelectField";
import { Button } from "@/components/ui/button";
import { PREVIEW_QUOTE, PRICING_CURRENCIES } from "@/graphql/pricing/pricingOperations";
import { usePermissionGuard } from "@/hooks/usePermissionGuard";
import { currencySymbol, formatMoney } from "@/utils/formatMoney";
import { getGraphQLError } from "@/utils/graphqlError";
import { hasPermission, PERMISSIONS } from "@/utils/hasPermission";
import PricingEntitySelect from "./PricingEntitySelect";

type Line = { sku: string; name: string; quantity: number; unitPrice: string; discount: string; tax: string; total: string };
type Quote = { currency: string; pricesIncludeTax: boolean; subtotal: string; merchandiseDiscount: string; shippingFee: string;
    shippingDiscount: string; tax: string; grandTotal: string; shippingMethodId: number; lines: Line[];
    shippingOptions: { id: number; name: string; fee: string; discount: string }[];
    taxBreakdown: { name: string; rate: string; amount: string }[] };

const empty = { country: "", region: "", postcode: "", coupons: "", customerId: null as number | null, currency: "USD" };
const totals = [
    ["Subtotal", "subtotal"], ["Merchandise discount", "merchandiseDiscount"], ["Shipping", "shippingFee"],
    ["Shipping discount", "shippingDiscount"], ["Tax", "tax"],
] as const;

export default function QuotePreview() {
    const permission = PERMISSIONS.PRICING_PREVIEW;
    const { user, isLoading } = usePermissionGuard(permission);
    const [draft, setDraft] = useState(empty);
    const [items, setItems] = useState<{ variantId: number; name: string; quantity: string }[]>([]);
    const [quote, setQuote] = useState<Quote | null>(null);
    const [method, setMethod] = useState<number | null>(null);
    const [error, setError] = useState("");
    const [preview, { loading }] = useMutation<{ previewPricingQuote: Quote }>(PREVIEW_QUOTE);
    const currencies = useQuery<{ pricingCurrencies: { code: string }[] }>(PRICING_CURRENCIES, { fetchPolicy: "no-cache" });
    if (isLoading || !hasPermission(user, permission)) return null;

    function invalidate() {
        setQuote(null);
        setMethod(null);
        setError("");
    }
    function update(patch: Partial<typeof empty>) {
        setDraft((previous) => ({ ...previous, ...patch }));
        invalidate();
    }

    async function submit(event: FormEvent) {
        event.preventDefault();
        if (loading) return;
        setError("");
        try {
            if (!items.length || items.some(({ quantity }) => !/^\d+$/.test(quantity) || Number(quantity) < 1 || Number(quantity) > 9999)) {
                throw new Error("Enter a quantity from 1 to 9999 for each selected item.");
            }
            const { data } = await preview({ variables: {
                customerId: draft.customerId,
                input: { lines: items.map(({ variantId, quantity }) => ({ variantId, quantity: Number(quantity) })),
                    currency: draft.currency, destination: { country: draft.country, region: draft.region, postcode: draft.postcode },
                    couponCodes: draft.coupons.split(",").map((part) => part.trim()).filter(Boolean), shippingMethodId: method },
            } });
            setQuote(data?.previewPricingQuote ?? null);
            setMethod(data?.previewPricingQuote.shippingMethodId ?? null);
        } catch (failure) { setQuote(null); setMethod(null); setError(getGraphQLError(failure)); }
    }

    const money = (value: string | number) => formatMoney(value, quote?.currency ?? draft.currency);
    const savings = quote ? Number(quote.merchandiseDiscount) + Number(quote.shippingDiscount) : 0;
    const panel = "space-y-4 rounded-xl border bg-background p-5 shadow-sm";

    return <section className="space-y-5">
        <AdminListHeader title="Pricing Preview" description="See how tax, shipping, and coupons affect a test basket." />
        <form onSubmit={submit} className="space-y-4">
            <fieldset disabled={loading} className="grid min-w-0 gap-4">
                <div className={panel}>
                    <h2 className="flex items-center gap-2 font-semibold"><ShoppingBag className="size-4 text-brand-blue-dark" aria-hidden="true" /> Basket</h2>
                    <PricingEntitySelect label="Products and variations" kind="VARIANT"
                        value={items.map(({ variantId }) => variantId)} disabled={loading}
                        onChange={(value, options) => {
                            const ids = Array.isArray(value) ? value.slice(0, 100) : [];
                            setItems(ids.map((variantId) => items.find((item) => item.variantId === variantId) ?? { variantId, name: options.find(({ id }) => id === variantId)?.name ?? `SKU #${variantId}`, quantity: "1" }));
                            invalidate();
                        }} />
                    {items.length > 0 && <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                        {items.map(({ variantId, name, quantity }) => <InputField key={variantId}
                            label={`Quantity · ${name}`} type="number" min={1} max={9999} value={quantity} required
                            onChange={(event) => {
                                const next = event.target.value;
                                setItems((previous) => previous.map((item) => item.variantId === variantId ? { ...item, quantity: next } : item));
                                invalidate();
                            }} />)}
                    </div>}
                    <div className="grid gap-4 sm:grid-cols-2">
                        <PricingEntitySelect label="Customer (optional)" kind="CUSTOMER" value={draft.customerId} disabled={loading}
                            onChange={(value) => update({ customerId: typeof value === "number" ? value : null })} />
                        <InputField label="Coupon codes" value={draft.coupons} placeholder="Comma-separated codes"
                            onChange={(e) => update({ coupons: e.target.value })} />
                    </div>
                </div>
                <div className={panel}>
                    <h2 className="flex items-center gap-2 font-semibold"><MapPin className="size-4 text-brand-blue-dark" aria-hidden="true" /> Delivery and currency</h2>
                    <div className="grid gap-4 sm:grid-cols-2">
                        <GeographySelect country={draft.country} region={draft.region} onChange={(country, region) => update({ country, region, postcode: "" })} />
                        <InputField label="Postcode" value={draft.postcode} onChange={(e) => update({ postcode: e.target.value })} />
                        <SelectField label="Quote currency" value={draft.currency} isClearable={false}
                            options={currencies.data?.pricingCurrencies.map(({ code }) => ({ value: code, name: `${code} · ${currencySymbol(code)}` }))}
                            onChange={(value) => { if (typeof value === "string") update({ currency: value }); }} />
                    </div>
                    {quote && <SelectField label="Delivery method" isClearable={false} value={method}
                        options={quote.shippingOptions.map(({ id, name, fee, discount }) => ({
                            id, name: `${name} · ${money(Number(fee) - Number(discount))}`,
                        }))}
                        onChange={(value) => setMethod(typeof value === "number" ? value : null)} />}
                </div>
            </fieldset>
            {error && <p role="alert" className="rounded-lg border border-destructive/20 bg-destructive/5 px-4 py-3 text-sm text-destructive">{error}</p>}
            <div className="flex justify-end"><Button type="submit" disabled={loading || !draft.country || !items.length}>
                <Calculator className="size-4" aria-hidden="true" /> {loading ? "Calculating…" : "Calculate Quote"}
            </Button></div>
        </form>
        {quote && method === quote.shippingMethodId && <div className="space-y-4">
            <section aria-labelledby="quote-items" className="min-w-0 space-y-2">
                <h2 id="quote-items" className="font-semibold">Quote items</h2>
                <DataTable data={quote.lines} noResultsText="No quote lines." hidePerPageCount columns={[
                    { accessorKey: "sku", header: "SKU" }, { accessorKey: "name", header: "Product" },
                    { accessorKey: "quantity", header: "Qty" }, { id: "unitPrice", header: "Unit price", cell: ({ row }) => money(row.original.unitPrice) },
                    { id: "discount", header: "Discount", cell: ({ row }) => Number(row.original.discount) > 0
                        ? <span className="font-semibold text-green-700">−{money(row.original.discount)}</span> : "—" },
                    { id: "tax", header: "Tax", cell: ({ row }) => money(row.original.tax) },
                    { id: "total", header: "Total", cell: ({ row }) => money(row.original.total) },
                ]} />
            </section>
            <aside className={panel}>
                <h2 className="font-semibold">Quote summary <span className="text-sm text-brand-text-subtle">· {quote.currency}</span></h2>
                {savings > 0 && <p className="flex items-center gap-2 rounded-md bg-green-50 px-3 py-2 text-sm font-semibold text-green-800">
                    <Tag className="size-4" aria-hidden="true" /> Savings {money(savings)}
                </p>}
                <dl className="space-y-2 text-sm sm:ml-auto sm:max-w-xl">
                    {totals.map(([label, key]) => {
                        const discount = key === "merchandiseDiscount" || key === "shippingDiscount";
                        return <div key={key} className={`flex justify-between gap-2 ${discount ? "text-green-700" : ""}`}>
                            <dt>{key === "tax" && quote.pricesIncludeTax ? "Included tax" : label}</dt>
                            <dd className="tabular-nums">{discount && Number(quote[key]) > 0 && "−"}{money(quote[key])}</dd>
                        </div>;
                    })}
                    {quote.taxBreakdown.map(({ name, rate, amount }, index) => <div key={index} className="flex justify-between text-brand-text-subtle">
                        <dt>{name} ({rate}%)</dt><dd>{money(amount)}</dd>
                    </div>)}
                    <div className="flex justify-between gap-2 rounded-lg bg-brand-blue/10 p-3 text-base font-semibold">
                        <dt>Grand total</dt><dd className="tabular-nums">{money(quote.grandTotal)}</dd>
                    </div>
                </dl>
            </aside>
        </div>}
    </section>;
}
