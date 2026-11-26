"use client";

import { useMutation, useQuery } from "@apollo/client/react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import AdminListHeader from "@/components/CommonComps/AdminListHeader";
import Breadcrumb from "@/components/CommonComps/Breadcrumb";
import FormActions from "@/components/CommonComps/FormActions";
import InputField from "@/components/CommonComps/InputField";
import SelectField from "@/components/CommonComps/SelectField";
import AddEditPageSkeleton from "@/components/Skeletons/AddEditPageSkeleton";
import { PRICING_SETTINGS, SAVE_SETTINGS } from "@/graphql/pricing/pricingOperations";
import { usePermissionGuard } from "@/hooks/usePermissionGuard";
import { getGraphQLError } from "@/utils/graphqlError";
import { hasPermission, PERMISSIONS } from "@/utils/hasPermission";

export default function TaxSettingsEditor() {
    const { user, isLoading } = usePermissionGuard(PERMISSIONS.TAX.EDIT);
    const allowed = !isLoading && hasPermission(user, PERMISSIONS.TAX.EDIT);
    const settings = useQuery<{ pricingSettings: { currency: string; pricesIncludeTax: boolean } }>(PRICING_SETTINGS,
        { skip: !allowed, fetchPolicy: "no-cache" });
    const [save, { loading }] = useMutation(SAVE_SETTINGS);
    const [draft, setDraft] = useState<boolean | null>(null);
    const router = useRouter();
    if (isLoading || settings.loading) return <AddEditPageSkeleton />;
    if (!allowed) return null;
    if (settings.error) return <p role="alert" className="text-destructive">{getGraphQLError(settings.error)}</p>;
    const config = settings.data?.pricingSettings;
    if (!config) return null;

    async function submit(event: FormEvent) {
        event.preventDefault();
        if (loading || draft === null) return;
        try {
            await save({ variables: { value: draft } });
            toast.success("Tax settings saved.");
            router.push("/taxes");
        } catch (error) { toast.error(getGraphQLError(error)); }
    }

    return <section className="space-y-4">
        <AdminListHeader title="Edit Tax Settings" description="Choose how catalogue prices are entered."
            breadcrumb={<Breadcrumb items={[{ label: "Taxes", href: "/taxes" }, { label: "Edit Tax Settings" }]} />} />
        <form onSubmit={submit} className="rounded-lg border bg-background p-5 shadow-sm">
            <div className="grid items-end gap-4 sm:grid-cols-2">
                <InputField label="Store currency" value={config.currency} readOnly />
                <SelectField label="Catalogue prices" value={(draft ?? config.pricesIncludeTax) ? "inclusive" : "exclusive"} isClearable={false}
                    options={[{ value: "exclusive", label: "Exclude tax" }, { value: "inclusive", label: "Include tax" }]}
                    disabled={loading} onChange={(value) => setDraft(value === "inclusive")} />
            </div>
            <FormActions name="Tax Settings" isEdit isLoading={loading}
                submitDisabled={draft === null || draft === config.pricesIncludeTax} cancelHref="/taxes" />
        </form>
    </section>;
}
