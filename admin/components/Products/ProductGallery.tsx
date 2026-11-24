"use client";

import { Button } from "@/components/ui/button";
import MediaPicker from "@/components/Catalog/MediaPicker";
import MediaThumbnail from "@/components/Catalog/MediaThumbnail";
import type { CatalogImage } from "@/graphql/catalog/catalogOperations";

export default function ProductGallery({ images, onChange, canBrowse }: {
    images: CatalogImage[];
    onChange: (images: CatalogImage[]) => void;
    canBrowse: boolean;
}) {
    function move(index: number, by: number) {
        const next = [...images];
        [next[index], next[index + by]] = [next[index + by], next[index]];
        onChange(next);
    }

    return <div className="space-y-3">
        {canBrowse && images.length < 30 && <MediaPicker label="Add from Media Library" value={null} canBrowse
            onChange={(image) => { if (image && !images.some(({ id }) => id === image.id)) onChange([...images, image]); }} />}
        <ul className="space-y-2">
            {images.map((image, index) => <li key={image.id} className="flex flex-wrap items-center gap-2">
                <MediaThumbnail image={image} />
                {index === 0 && <span className="text-sm">Main image</span>}
                <Button type="button" variant="outline" size="sm" disabled={index === 0} onClick={() => move(index, -1)}>Move up</Button>
                <Button type="button" variant="outline" size="sm" disabled={index === images.length - 1} onClick={() => move(index, 1)}>Move down</Button>
                <Button type="button" variant="outline" size="sm" onClick={() => onChange(images.filter((item) => item.id !== image.id))}>Remove</Button>
            </li>)}
        </ul>
    </div>;
}
