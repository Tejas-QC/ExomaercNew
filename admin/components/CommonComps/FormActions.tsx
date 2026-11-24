"use client";

import { useRouter } from "next/navigation";
import { Button } from "../ui/button";
import { Spinner } from "../ui/spinner";

interface FormActionsProps {
    isLoading?: boolean;
    isEdit?: boolean;
    name: string;
    cancelHref?: string;
    onCancel?: () => void;
    submitDisabled?: boolean;
    submitLabel?: string;
    rightBtn?: boolean;
}

export default function FormActions({
    isLoading = false,
    isEdit = false,
    name,
    cancelHref,
    onCancel,
    submitDisabled = false,
    submitLabel,
    rightBtn = false
}: FormActionsProps) {
    const router = useRouter();

    return (
        <div className={`flex justify-end gap-3 ${!rightBtn ? "mt-8 border-t pt-5" : ""}`}>
            <Button
                type="button"
                variant="outline"
                disabled={isLoading}
                onClick={onCancel ?? (() => cancelHref ? router.push(cancelHref) : router.back())}
            >
                Cancel
            </Button>

            <Button
                type="submit"
                disabled={isLoading || submitDisabled}
            >
                {isLoading && <Spinner data-icon="inline-start" />}
                {submitLabel ?? (isEdit ? `Update ${name}` : `Create ${name}`)}
            </Button>
        </div>
    );
}
