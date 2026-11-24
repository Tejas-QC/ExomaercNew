"use client";

import { AlertDialog } from "@base-ui/react/alert-dialog";
import { AlertTriangle } from "lucide-react";
import { useRef, useState } from "react";
import { Button } from "../ui/button";
import { Spinner } from "../ui/spinner";

type DeleteAlertModalProps = {
    isOpen: boolean;
    onClose: () => void;
    loadingDelete?: boolean;
    name: string;
    description?: string;
    action?: "Delete" | "Remove" | "Continue";
} & ({ itemId: number; onConfirm: (itemId: number) => unknown } | { itemId?: undefined; onConfirm: () => unknown });

export default function DeleteAlertModal({
    isOpen, onClose, onConfirm, loadingDelete, itemId, name, description, action = "Delete",
}: DeleteAlertModalProps) {
    const cancel = useRef<HTMLButtonElement>(null);
    const inFlight = useRef(false);
    const [confirming, setConfirming] = useState(false);
    const busy = loadingDelete || confirming;

    async function confirm() {
        if (busy || inFlight.current) return;
        inFlight.current = true;
        setConfirming(true);
        try {
            await (itemId === undefined ? onConfirm() : onConfirm(itemId));
            onClose();
        } catch {
            // Mutation callers report their own errors. Leave the prompt open if they reject.
        } finally {
            inFlight.current = false;
            setConfirming(false);
        }
    }

    return <AlertDialog.Root open={isOpen} onOpenChange={(open, event) => {
        if (open) return;
        if (busy || inFlight.current) event.cancel();
        else onClose();
    }}>
        <AlertDialog.Portal>
            <AlertDialog.Backdrop className="fixed inset-0 z-50 bg-black/60" />
            <AlertDialog.Popup initialFocus={cancel}
                className="fixed left-1/2 top-1/2 z-50 w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 -translate-y-1/2 rounded-lg border bg-background p-6 shadow-lg">
                <div className="mb-4 flex justify-center">
                    <div className="rounded-full bg-red-100 p-3 text-destructive">
                        <AlertTriangle size={24} aria-hidden="true" />
                    </div>
                </div>
                <AlertDialog.Title className="mb-2 break-words text-center text-lg font-semibold">
                    {action === "Continue" ? name : `${action} ${name}?`}
                </AlertDialog.Title>
                <AlertDialog.Description className="mb-6 break-words text-center text-sm text-brand-text-subtle">
                    {description ?? "This action cannot be undone."}
                </AlertDialog.Description>
                <div className="flex justify-center gap-3">
                    <AlertDialog.Close render={<Button ref={cancel} type="button" variant="outline" disabled={busy} />}>
                        Cancel
                    </AlertDialog.Close>
                    <Button type="button" variant="destructive" disabled={busy} onClick={() => void confirm()}>
                        {busy && <Spinner data-icon="inline-start" />}
                        {action}
                    </Button>
                </div>
            </AlertDialog.Popup>
        </AlertDialog.Portal>
    </AlertDialog.Root>;
}
