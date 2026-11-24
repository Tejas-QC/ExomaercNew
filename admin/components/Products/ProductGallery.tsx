"use client";

import { ArrowDown, ArrowUp, ImageIcon, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { MediaBrowser } from "@/components/Catalog/MediaPicker";
import MediaThumbnail from "@/components/Catalog/MediaThumbnail";
import type { CatalogImage } from "@/graphql/catalog/catalogOperations";

export default function ProductGallery({ images, onChange, canBrowse, canUpload = false, featuredFirst = true, limit = 30, excludedIds = [] }: {
    images: CatalogImage[];
    onChange: (images: CatalogImage[]) => void;
    canBrowse: boolean;
    canUpload?: boolean;
    excludedIds?: number[];
    featuredFirst?: boolean;
    limit?: number;
}) {
    function move(index: number, by: number) {
        const next = [...images];
        [next[index], next[index + by]] = [next[index + by], next[index]];
        onChange(next);
    }

    return <div className="space-y-3">
        {images.length === 0 && <div className="flex items-center gap-2 rounded-lg border border-dashed border-slate-300 bg-slate-50 p-3 text-sm text-slate-600">
            <ImageIcon className="size-4" aria-hidden="true" /> No images selected
        </div>}
        {images.length > 0 && <ol className="grid gap-2 sm:grid-cols-2 xl:grid-cols-1">
            {images.map((image, index) => <li key={image.id} className="flex flex-wrap items-center gap-2 rounded-lg border border-slate-200 p-2">
                <MediaThumbnail image={image} />
                <div className="min-w-0 flex-1 space-y-1">
                    <p className="text-xs font-medium text-slate-700">{featuredFirst && index === 0 ? "Main image" : `Image ${index + 1}`}</p>
                    <div className="flex gap-1">
                        <Button type="button" variant="ghost" size="icon-xs" aria-label={`Move image ${index + 1} up`}
                            disabled={index === 0} onClick={() => move(index, -1)}><ArrowUp aria-hidden="true" /></Button>
                        <Button type="button" variant="ghost" size="icon-xs" aria-label={`Move image ${index + 1} down`}
                            disabled={index === images.length - 1} onClick={() => move(index, 1)}><ArrowDown aria-hidden="true" /></Button>
                        <Button type="button" variant="destructive" size="icon-xs" aria-label={`Remove image ${index + 1}`}
                            onClick={() => onChange(images.filter((item) => item.id !== image.id))}><X aria-hidden="true" /></Button>
                    </div>
                </div>
            </li>)}
        </ol>}
        {(canBrowse || canUpload) && images.length < limit &&
            <MediaBrowser label={featuredFirst ? "Choose images" : "Add gallery images"} canBrowse={canBrowse} canUpload={canUpload}
                limit={limit - images.length} excludedIds={[...excludedIds, ...images.map(({ id }) => id)]}
                onSelect={(chosen) => onChange([...images, ...chosen])} />}
    </div>;
}
