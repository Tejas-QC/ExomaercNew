"use client";

import { useEffect } from "react";
import { X, AlertTriangle } from "lucide-react";
import { Button } from "../ui/button";
import { Spinner } from "../ui/spinner";

type DeleteAlertModalProps = {
    isOpen: boolean;
    onClose: () => void;
    loadingDelete: boolean;
    name?: string;
} & ({ itemId: number; onConfirm: (itemId: number) => void } | { itemId?: undefined; onConfirm: () => void });

export default function DeleteAlertModal({
    isOpen,
    onClose,
    onConfirm,
    loadingDelete,
    itemId,
    name,
}: DeleteAlertModalProps) {
    useEffect(() => {
        document.body.style.overflow = isOpen ? "hidden" : "";

        return () => {
            document.body.style.overflow = "";
        };
    }, [isOpen]);

    const handleOutsideClick = (
        e: React.MouseEvent<HTMLDivElement>
    ) => {
        if (e.target === e.currentTarget) {
            onClose();
        }
    };

    if (!isOpen) return null;

    return (
        <div
            onClick={handleOutsideClick}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60"
        >
            <div className="relative w-full max-w-sm rounded-md bg-white p-6 shadow-lg">
                <button
                    onClick={onClose}
                    className="absolute cursor-pointer top-4 right-4 text-gray-400 hover:text-gray-600"
                >
                    <X size={20} />
                </button>

                <div className="mb-4 flex items-center justify-center">
                    <div className="rounded-full bg-red-100 p-3 text-red-600">
                        <AlertTriangle size={24} />
                    </div>
                </div>

                <h2 className="mb-2 text-center text-lg font-semibold">
                    Delete {name}?
                </h2>

                <p className="mb-6 text-center text-sm text-gray-500">
                    Are you sure you want to delete{" "}
                    <span className="font-medium">{name?.toLowerCase()}</span>? This
                    action cannot be undone.
                </p>

                <div className="flex justify-center gap-3">
                    <Button
                        variant="outline"
                        onClick={onClose}
                        className="rounded-md border px-4 py-2 text-gray-600 hover:bg-gray-100"
                    >
                        Cancel
                    </Button>

                    <Button
                        disabled={loadingDelete}
                        onClick={() => {
                            if (itemId === undefined) onConfirm();
                            else onConfirm(itemId);
                            onClose();
                        }}
                        className="rounded-md bg-red-600 px-4 py-2 text-white hover:bg-red-700"
                    >
                        {loadingDelete && <Spinner data-icon="inline-start" />}
                        Delete
                    </Button>
                </div>
            </div>
        </div>
    );
}
