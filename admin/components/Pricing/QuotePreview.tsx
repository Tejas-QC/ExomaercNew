"use client";

import { useMutation, useQuery } from "@apollo/client/react";
import { useState, type FormEvent } from "react";
import AdminListHeader from "@/components/CommonComps/AdminListHeader";
import DataTable from "@/components/CommonComps/DataTable";
import GeographySelect from "@/components/CommonComps/GeographySelect";
import InputField from "@/components/CommonComps/InputField";
import SelectField from "@/components/CommonComps/SelectField";
import TextareaField from "@/components/CommonComps/TextareaField";
import { Button } from "@/components/ui/button";
import { PREVIEW_QUOTE, PRICING_CURRENCIES } from "@/graphql/pricing/pricingOperations";
import { usePermissionGuard } from "@/hooks/usePermissionGuard";
import { getGraphQLError } from "@/utils/graphqlError";
import { hasPermission, PERMISSIONS } from "@/utils/hasPermission";
import { positiveId } from "./PricingFields";

type Line = { sku: string; name: string; quantity: number; unitPrice: string; discount: string; tax: string; total: string };
type Quote = { currency: string; pricesIncludeTax: boolean; subtotal: string; merchandiseDiscount: string; shippingFee: string;
    shippingDiscount: string; tax: string; grandTotal: string; shippingMethodId: number; lines: Line[];
    shippingOptions: { id: number; name: string; fee: string; discount: string }[];
    taxBreakdown: { name: string; rate: string; amount: string }[] };
const empty = { lines: "", country: "", region: "", postcode: "", coupons: "", customerId: "", currency: "" };
const rows = [
    ["Subtotal", "subtotal"], ["Merchandise discount", "merchandiseDiscount"], ["Shipping", "shippingFee"],
    ["Shipping discount", "shippingDiscount"], ["Tax", "tax"], ["Grand total", "grandTotal"],
] as const;

export default function QuotePreview() {
    const permission = PERMISSIONS.PRICING_PREVIEW;
    const { user, isLoading } = usePermissionGuard(permission);
    const [draft, setDraft] = useState(empty);
    const [quote, setQuote] = useState<Quote | null>(null);
    const [method, setMethod] = useState<number | null>(null);
    const [error, setError] = useState("");
    const [preview, { loading }] = useMutation<{ previewPricingQuote: Quote }>(PREVIEW_QUOTE);
    const currencies = useQuery<{ pricingCurrencies: { code: string }[] }>(PRICING_CURRENCIES, { fetchPolicy: "no-cache" });
    if (isLoading || !hasPermission(user, permission)) return null;

    function update(patch: Partial<typeof empty>) {
        setDraft((previous) => ({ ...previous, ...patch }));
        setQuote(null);
        setMethod(null);
        setError("");
    }

    const change = (key: keyof typeof empty, value: string) => update({ [key]: value });

    async function submit(event: FormEvent) {
        event.preventDefault();
        if (loading) return;
        setError("");
        try {
            const lines = draft.lines.split(/\r?\n/).filter((line) => line.trim()).map((line) => {
                const [sku, quantity, extra] = line.split(",").map((part) => part.trim());
                if (!sku || !quantity || extra !== undefined) throw new Error("Enter each quote line as SKU, quantity.");
                return { sku, quantity: positiveId(quantity, "quantity") };
            });
            const { data } = await preview({ variables: {
                customerId: draft.customerId.trim() ? positiveId(draft.customerId.trim(), "customer ID") : null,
                input: { lines, currency: draft.currency || null, destination: { country: draft.country, region: draft.region, postcode: draft.postcode },
                    couponCodes: draft.coupons.split(",").map((part) => part.trim()).filter(Boolean), shippingMethodId: method },
            } });
            setQuote(data?.previewPricingQuote ?? null);
            setMethod(data?.previewPricingQuote.shippingMethodId ?? null);
        } catch (failure) { setQuote(null); setError(getGraphQLError(failure)); }
    }

    return <section className="space-y-4">
        <AdminListHeader title="Pricing Preview" description="Test a basket against your current tax, shipping, and coupon rules." />
        <form onSubmit={submit} className="space-y-4 rounded-lg border bg-background p-5 shadow-sm">
            <fieldset disabled={loading} className="grid items-start gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <div className="sm:col-span-2 lg:col-span-3">
                    <TextareaField label="SKUs and quantities" required value={draft.lines} onChange={(e) => change("lines", e.target.value)}
                        placeholder="EXO-DEMO-2411-020-BLACK, 2" />
                    <p className="mt-1 text-sm text-brand-text-subtle">Enter one SKU and quantity per line, separated by a comma.</p>
                </div>
                <GeographySelect country={draft.country} region={draft.region} onChange={(country, region) => update({ country, region })} />
                <SelectField label="Quote currency" value={draft.currency || null} placeholder="Base currency (USD)"
                    options={currencies.data?.pricingCurrencies.map(({ code }) => ({ value: code, name: code }))}
                    onChange={(value) => change("currency", typeof value === "string" ? value : "")} />
                <InputField label="Postcode" value={draft.postcode} onChange={(e) => change("postcode", e.target.value)} />
                <InputField label="Coupon codes" value={draft.coupons} placeholder="Comma-separated codes" onChange={(e) => change("coupons", e.target.value)} />
                <InputField label="Customer ID" value={draft.customerId} placeholder="Optional" onChange={(e) => change("customerId", e.target.value)} />
                {quote && <SelectField label="Delivery method" isClearable={false} value={method}
                    options={quote.shippingOptions.map(({ id, name, fee, discount }) => ({
                        id, name: `${name} · ${quote.currency} ${discount === fee ? fee.replace(/\d/g, "0") : fee}`,
                    }))}
                    onChange={(value) => setMethod(typeof value === "number" ? value : null)} />}
            </fieldset>
            {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
            <div className="flex justify-end"><Button type="submit" disabled={loading || !draft.country.trim() || !draft.lines.trim()}>
                {loading ? "Calculating…" : "Calculate Quote"}
            </Button></div>
        </form>
        {quote && method === quote.shippingMethodId && <>
            <DataTable data={quote.lines} noResultsText="No quote lines." hidePerPageCount columns={[
                { accessorKey: "sku", header: "SKU" }, { accessorKey: "name", header: "Product" },
                { accessorKey: "quantity", header: "Quantity" }, { accessorKey: "unitPrice", header: "Unit price" },
                { accessorKey: "discount", header: "Discount" }, { accessorKey: "tax", header: "Tax" },
                { accessorKey: "total", header: "Total" },
            ]} />
            <dl className="ml-auto max-w-md space-y-2 rounded-lg border bg-background p-5 text-sm shadow-sm">
                {rows.map(([label, key]) => <div key={key} className={key === "grandTotal" ? "flex justify-between border-t pt-2 font-semibold" : "flex justify-between"}>
                    <dt>{key === "tax" && quote.pricesIncludeTax ? "Included tax" : label}</dt><dd>{quote.currency} {quote[key]}</dd>
                </div>)}
                {quote.taxBreakdown.map(({ name, rate, amount }, index) => <div key={index} className="flex justify-between text-brand-text-subtle">
                    <dt>{name} ({rate}%)</dt><dd>{quote.currency} {amount}</dd>
                </div>)}
            </dl>
        </>}
    </section>;
}
