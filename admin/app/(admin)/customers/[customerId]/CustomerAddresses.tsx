"use client";

import { useMutation } from "@apollo/client/react";
import { useState } from "react";
import Link from "next/link";
import type { SavedAddress } from "./CustomerAddressEditor";
import { toast } from "sonner";
import { MapPin, Plus } from "lucide-react";
import DeleteAlertModal from "@/components/Modals/DeleteAlertModal";
import { Button } from "@/components/ui/button";
import { DELETE_CUSTOMER_ADDRESS, MAKE_DEFAULT_ADDRESS } from "@/graphql/customers/customerOperations";
import { getGraphQLError } from "@/utils/graphqlError";

const regions = new Intl.DisplayNames(["en"], { type: "region" });
interface Props {
    customerId: number;
    addresses: SavedAddress[];
    onChange: () => Promise<void>;
}

export default function CustomerAddresses({ customerId, addresses, onChange }: Props) {
    const addressBase = `/customers/${customerId}/addresses`;
    const [deleteTarget, setDeleteTarget] = useState<SavedAddress | null>(null);
    const [setDefault, { loading: settingDefault }] = useMutation(MAKE_DEFAULT_ADDRESS);
    const [deleteAddress, { loading: deleting }] = useMutation(DELETE_CUSTOMER_ADDRESS);
    const busy = settingDefault || deleting;

    async function makeDefault(id: number) {
        try {
            await setDefault({ variables: { customerId, id } });
            await onChange();
            toast.success("Default address updated.");
        } catch (error) {
            toast.error(getGraphQLError(error));
        }
    }

    async function remove(id: number) {
        try {
            await deleteAddress({ variables: { customerId, id } });
            await onChange();
            toast.success("Address deleted.");
        } catch (error) {
            toast.error(getGraphQLError(error));
        }
    }

    return (
        <section aria-labelledby="saved-addresses" className="space-y-4 rounded-md border bg-white p-5 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                    <h2 id="saved-addresses" className="text-lg font-semibold">Saved Addresses</h2>
                    <p className="mt-1 text-sm text-brand-text-subtle">Manage delivery addresses and choose the default.</p>
                </div>
                {addresses.length > 0 && (
                    <Button nativeButton={false} render={<Link href={`${addressBase}/add`} />} disabled={busy}>
                        <Plus aria-hidden="true" className="size-4" /> Add Address
                    </Button>
                )}
            </div>
            {addresses.length === 0 ? (
                <div className="flex flex-col items-center gap-3 rounded-lg border border-dashed bg-brand-blue/5 p-7 text-center">
                    <span className="grid size-11 place-items-center rounded-full bg-brand-blue/10 text-brand-blue-dark">
                        <MapPin aria-hidden="true" className="size-5" />
                    </span>
                    <div>
                        <p className="font-semibold">No saved addresses</p>
                        <p className="mt-1 text-sm text-brand-text-subtle">The first address you add becomes the default.</p>
                    </div>
                    <Button nativeButton={false} render={<Link href={`${addressBase}/add`} />} variant="outline" disabled={busy}>
                        <Plus aria-hidden="true" className="size-4" /> Add Address
                    </Button>
                </div>
            ) : (
                <ul className="grid gap-4 md:grid-cols-2">
                    {addresses.map((address) => (
                        <li key={address.id} className={`space-y-3 rounded-lg border p-4 ${address.isDefault ? "border-brand-blue/30 bg-brand-blue/5" : ""}`}>
                            <div className="flex items-center justify-between gap-2">
                                <h3 className="flex items-center gap-2 font-semibold">
                                    <MapPin aria-hidden="true" className="size-4 shrink-0 text-brand-blue-dark" />
                                    {address.addressName}
                                </h3>
                                {address.isDefault && <span className="rounded-full bg-brand-blue/10 px-2.5 py-1 text-xs font-medium text-brand-blue-dark">Default</span>}
                            </div>
                            <address className="text-sm not-italic leading-relaxed text-brand-text-subtle">
                                {[ `${address.firstName} ${address.lastName}`, address.companyName, address.addressLine1,
                                    address.addressLine2, [address.city, address.state, address.postalCode].filter(Boolean).join(", "),
                                    address.countryCode ? regions.of(address.countryCode) ?? address.countryCode : null, [address.phoneCode, address.phone].filter(Boolean).join(" ") ]
                                    .filter(Boolean).map((line, index) => <div key={index}>{line}</div>)}
                            </address>
                            <div className="flex flex-wrap gap-2">
                                <Button nativeButton={false} render={<Link href={`${addressBase}/${address.id}`} />} size="sm" variant="outline" disabled={busy}>Edit</Button>
                                {!address.isDefault && (
                                    <Button type="button" size="sm" variant="outline" disabled={busy}
                                        onClick={() => makeDefault(address.id)}>Make Default</Button>
                                )}
                                <Button type="button" size="sm" variant="destructive" disabled={busy}
                                    onClick={() => setDeleteTarget(address)}>Delete</Button>
                            </div>
                        </li>
                    ))}
                </ul>
            )}
            {deleteTarget && (
                <DeleteAlertModal isOpen itemId={deleteTarget.id} name={`Address ${deleteTarget.addressName}`}
                    loadingDelete={deleting} onClose={() => setDeleteTarget(null)} onConfirm={remove} />
            )}
        </section>
    );
}
