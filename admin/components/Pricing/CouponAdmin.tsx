"use client";

import { useQuery } from "@apollo/client/react";
import InputField from "@/components/CommonComps/InputField";
import SelectField from "@/components/CommonComps/SelectField";
import { Button } from "@/components/ui/button";
import { COUPONS, PRICING_CHOICES, SAVE_COUPON } from "@/graphql/pricing/pricingOperations";
import { usePermissionGuard } from "@/hooks/usePermissionGuard";
import { getGraphQLError } from "@/utils/graphqlError";
import { hasPermission, PERMISSIONS } from "@/utils/hasPermission";
import { ActiveField, type PricingChoices } from "./PricingFields";
import PricingEntitySelect from "./PricingEntitySelect";
import { formatMoney } from "@/utils/formatMoney";
import PricingRuleList from "./PricingRuleList";
import AdminRecordEditor from "@/components/CommonComps/AdminRecordEditor";

type Coupon = {
    id?: number; code: string; type: "PERCENTAGE" | "FIXED" | "FREE_SHIPPING"; value: string; minimumSpend: string | null;
    startsAt: string | null; endsAt: string | null; usageLimit: number | null; perCustomerLimit: number | null;
    isActive: boolean; canCombine: boolean; productIds: number[]; categoryIds: number[]; variantIds: number[]; customerIds: number[]
};
const empty: Coupon = {
    code: "", type: "PERCENTAGE", value: "", minimumSpend: null, startsAt: null, endsAt: null,
    usageLimit: null, perCustomerLimit: null, isActive: true, canCombine: false, productIds: [], categoryIds: [], variantIds: [], customerIds: []
};
const types = [
    { value: "PERCENTAGE", label: "Percentage off" },
    { value: "FIXED", label: "Fixed amount off" },
    { value: "FREE_SHIPPING", label: "Free shipping" },
] satisfies { value: Coupon["type"]; label: string }[];

function generateCouponCode() {
    const bytes = crypto.getRandomValues(new Uint8Array(8));
    const suffix = Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("").toUpperCase();
    return `SAVE-${suffix}`;
}

export default function CouponAdmin({ editorId }: { editorId?: number | "add" }) {
    const { user, isLoading } = usePermissionGuard(PERMISSIONS.COUPON.VIEW);

    const allowed = !isLoading && hasPermission(user, PERMISSIONS.COUPON.VIEW);

    const choices = useQuery<{ pricingChoices: PricingChoices }>(PRICING_CHOICES, { skip: !allowed, fetchPolicy: "no-cache" });

    if (!allowed) return null;

    const canEdit = hasPermission(user, PERMISSIONS.COUPON.EDIT);

    if (editorId !== undefined) return canEdit ? <AdminRecordEditor parentLabel="Discount Coupons" parentHref="/coupons"
        id={editorId === "add" ? undefined : editorId} name="Coupon"
        query={COUPONS} queryKey="pricingCoupons" mutation={SAVE_COUPON} empty={empty}
        toInput={({ id, code, type, value, minimumSpend, startsAt, endsAt, usageLimit, perCustomerLimit, isActive, canCombine,
            productIds, categoryIds, variantIds, customerIds }) => ({
                id, code, type, value: type === "FREE_SHIPPING" ? "0" : value.trim(), minimumSpend: minimumSpend?.trim() || null,
                startsAt, endsAt, usageLimit, perCustomerLimit, isActive, canCombine, categoryIds, productIds, variantIds, customerIds,
            })}
        fields={(draft, update) => <>
            <div className="grid min-w-0 items-end gap-4 sm:col-span-2 lg:grid-cols-1">
                <div className="flex min-w-0 flex-wrap items-end gap-2">
                    <div className="min-w-0 flex-1">
                        <InputField label="Coupon code" value={draft.code} required onChange={(e) => update({ code: e.target.value })} />
                    </div>
                    {editorId === "add" && <Button type="button" className="h-10.5"
                        aria-label="Generate coupon code" onClick={() => update({ code: generateCouponCode() })}>
                        Generate
                    </Button>}
                </div>
            </div>
            <InputField label="Starts at (UTC)" type="datetime-local" value={draft.startsAt?.slice(0, 16) ?? ""}
                onChange={(e) => update({ startsAt: e.target.value ? `${e.target.value}:00Z` : null })} />
            <InputField label="Ends at (UTC)" type="datetime-local" value={draft.endsAt?.slice(0, 16) ?? ""}
                onChange={(e) => update({ endsAt: e.target.value ? `${e.target.value}:00Z` : null })} />
            <SelectField label="Discount type" value={draft.type} options={types} isClearable={false}
                onChange={(value) => { const type = types.find((option) => option.value === value)?.value; if (type) update({ type }); }} />
            {draft.type !== "FREE_SHIPPING" && <InputField label={draft.type === "FIXED" ? "Amount ($)" : "Percentage (%)"}
                value={draft.value} required onChange={(e) => update({ value: e.target.value })} />}
            <InputField label="Minimum eligible spend (USD)" value={draft.minimumSpend ?? ""} onChange={(e) => update({ minimumSpend: e.target.value })} />
            <InputField label="Total usage limit" type="number" min={1} value={draft.usageLimit ?? ""}
                onChange={(e) => update({ usageLimit: e.target.value ? Number(e.target.value) : null })} />
            <InputField label="Per-customer limit" type="number" min={1} value={draft.perCustomerLimit ?? ""}
                onChange={(e) => update({ perCustomerLimit: e.target.value ? Number(e.target.value) : null })} />
            <SelectField label="Eligible categories" value={draft.categoryIds} isMulti options={choices.data?.pricingChoices.categories}
                onChange={(value) => update({ categoryIds: Array.isArray(value) ? value.map(Number) : [] })} />
            <PricingEntitySelect label="Eligible products (all variations)" kind="PRODUCT" value={draft.productIds}
                onChange={(value) => update({ productIds: Array.isArray(value) ? value : [] })} />
            <PricingEntitySelect label="Eligible variations (specific SKUs)" kind="VARIANT" value={draft.variantIds}
                onChange={(value) => update({ variantIds: Array.isArray(value) ? value : [] })} />
            <PricingEntitySelect label="Eligible customers" kind="CUSTOMER" value={draft.customerIds}
                onChange={(value) => update({ customerIds: Array.isArray(value) ? value : [] })} />
            <p className="text-sm text-brand-text-subtle sm:col-span-2">
                Items qualify if they match any selected product, variation, or category. Leave these fields empty for all items.
                Leave Eligible customers empty for any customer.
            </p>
            <ActiveField active={draft.isActive} onChange={(isActive) => update({ isActive })} />
            <SelectField label="Combine with another coupon" value={draft.canCombine ? "yes" : "no"} isClearable={false}
                options={[{ value: "no", label: "No" }, { value: "yes", label: "Yes" }]}
                onChange={(value) => update({ canCombine: value === "yes" })} />
        </>} /> : <p role="alert">You do not have permission to edit coupons.</p>;

    return <div className="space-y-4">
        {choices.error && <p role="alert" className="text-destructive">{getGraphQLError(choices.error)}</p>}
        <PricingRuleList<Coupon> title="Discount Coupons" description="Manage coupon eligibility, limits, and discounts." name="Coupon"
            query={COUPONS} queryKey="pricingCoupons" base="/coupons" canEdit={canEdit}
            match={(row, search) => row.code.toLowerCase().includes(search)}
            columns={[
                { accessorKey: "code", header: "Code" },
                { id: "type", header: "Type", cell: ({ row }) => types.find(({ value }) => value === row.original.type)?.label },
                {
                    id: "value", header: "Value", cell: ({ row }) => row.original.type === "FREE_SHIPPING" ? "—" :
                        row.original.type === "FIXED" ? formatMoney(row.original.value, "USD") : `${row.original.value}%`
                },
                { id: "limit", header: "Usage limit", cell: ({ row }) => row.original.usageLimit ?? "Unlimited" },
                { id: "active", header: "Status", cell: ({ row }) => row.original.isActive ? "Active" : "Inactive" },
            ]} />
    </div>;
}
