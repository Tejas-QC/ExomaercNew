"use client";

import { useQuery } from "@apollo/client/react";
import { useState } from "react";
import SelectField from "@/components/CommonComps/SelectField";
import { Button } from "@/components/ui/button";
import { PICK_MEDIA, type CatalogImage } from "@/graphql/catalog/catalogOperations";
import MediaThumbnail from "./MediaThumbnail";

type Choice = CatalogImage & { originalFilename: string };
type Props = {
    label: string;
    value: CatalogImage | null;
    onChange: (image: CatalogImage | null) => void;
    canBrowse: boolean;
};

export default function MediaPicker({ label, value, onChange, canBrowse }: Props) {
    const [search, setSearch] = useState("");
    const { data, error } = useQuery<{ mediaAssets: { data: Choice[] } }>(PICK_MEDIA, {
        skip: !canBrowse,
        variables: { search },
        fetchPolicy: "no-cache",
    });
    const assets = data?.mediaAssets.data ?? [];
    const options = assets.map((asset) => ({
        value: asset.id, label: asset.originalFilename, searchText: asset.altText ?? "",
    }));
    if (value && !assets.some(({ id }) => id === value.id)) {
        options.unshift({ value: value.id, label: value.altText || `Image #${value.id}`, searchText: "" });
    }

    return (
        <div className="space-y-2">
            <SelectField label={label} value={value?.id ?? null} options={options}
                placeholder="Search Media Library by filename or alt text"
                disabled={!canBrowse} onSearchInput={setSearch}
                error={error ? "Could not load Media Library images." : undefined}
                onChange={(id) => onChange(id === value?.id ? value : assets.find((asset) => asset.id === id) ?? null)} />
            {value && <MediaThumbnail image={value} />}
            {value && !canBrowse && <Button type="button" variant="outline" onClick={() => onChange(null)}>Remove image</Button>}
        </div>
    );
}
