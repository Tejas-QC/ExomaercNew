"use client";

import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import Image from "next/image";
import type { CatalogImage } from "@/graphql/catalog/catalogOperations";

export default function MediaThumbnail({ image, onRemove, removeLabel = "Remove image", removeDisabled = false }: {
    image?: CatalogImage | null;
    onRemove?: () => void;
    removeLabel?: string;
    removeDisabled?: boolean;
}) {
    if (!image) return <span className="text-brand-text-subtle">—</span>;

    return <span className="relative inline-flex shrink-0 align-middle">
        <Image src={image.url} alt={image.altText ?? ""} width={56} height={56}
            className="size-14 rounded-md border bg-white object-contain" />
        {onRemove && <Button type="button" variant="destructive" size="icon-xs" aria-label={removeLabel} title={removeLabel}
            className="absolute -right-1.5 -top-1.5 z-10 rounded-full border-white bg-red-100 shadow-sm hover:bg-red-200"
            onClick={onRemove} disabled={removeDisabled}><Trash2 aria-hidden="true" /></Button>}
    </span>;
}
