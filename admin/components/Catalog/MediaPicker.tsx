"use client";

import { useMutation, useQuery } from "@apollo/client/react";
import { Dialog } from "@base-ui/react/dialog";
import { Check, ImagePlus, Trash2, Upload, X } from "lucide-react";
import Image from "next/image";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PICK_MEDIA, UPLOAD_MEDIA, type CatalogImage, type CursorPage } from "@/graphql/catalog/catalogOperations";
import useDebouncedCallback from "@/hooks/useDebouncedCallback";
import { getGraphQLError } from "@/utils/graphqlError";
import MediaThumbnail from "./MediaThumbnail";

type Choice = CatalogImage & { originalFilename: string };

export function MediaBrowser({ label, canBrowse, canUpload = false, limit = 1, excludedIds = [], onSelect }: {
    label: string;
    canBrowse: boolean;
    canUpload?: boolean;
    limit?: number;
    excludedIds?: number[];
    onSelect: (images: CatalogImage[]) => void;
}) {
    const [open, setOpen] = useState(false);
    return <Dialog.Root open={open} onOpenChange={setOpen}>
        <Dialog.Trigger render={<Button type="button" variant="outline" />} disabled={(!canBrowse && !canUpload) || limit < 1}>
            <ImagePlus aria-hidden="true" />{label}
        </Dialog.Trigger>
        {open && <Dialog.Portal>
            <Dialog.Backdrop className="fixed inset-0 z-70 bg-slate-950/55" />
            <Dialog.Viewport className="fixed inset-0 z-70 grid place-items-center overflow-y-auto p-3 sm:p-6">
                <Dialog.Popup className="flex max-h-[calc(100dvh-1.5rem)] w-full max-w-4xl flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xl sm:max-h-[calc(100dvh-3rem)]">
                    <div className="flex items-center justify-between gap-4 border-b px-5 py-3">
                        <Dialog.Title className="text-lg font-semibold">Select media</Dialog.Title>
                        <Dialog.Close render={<Button type="button" variant="ghost" size="icon-sm" aria-label="Close media library" />}>
                            <X aria-hidden="true" />
                        </Dialog.Close>
                    </div>
                    <MediaBrowserContent canBrowse={canBrowse} canUpload={canUpload} limit={limit} excludedIds={excludedIds}
                        onSelect={(images) => { onSelect(images); setOpen(false); }} />
                </Dialog.Popup>
            </Dialog.Viewport>
        </Dialog.Portal>}
    </Dialog.Root>;
}

function MediaBrowserContent({ canBrowse, canUpload, limit, excludedIds, onSelect }: {
    canBrowse: boolean;
    canUpload: boolean;
    limit: number;
    excludedIds: number[];
    onSelect: (images: CatalogImage[]) => void;
}) {
    const [mode, setMode] = useState(canBrowse ? "library" : "upload");
    const [value, setValue] = useState("");
    const [search, setSearch] = useState("");
    const [cursors, setCursors] = useState<(number | null)[]>([null]);
    const [selected, setSelected] = useState<Choice[]>([]);
    const [recent, setRecent] = useState<Choice[]>([]);
    const [file, setFile] = useState<File | null>(null);
    const [fileVersion, setFileVersion] = useState(0);
    const [altText, setAltText] = useState("");
    const [upload, uploadState] = useMutation<{ uploadMediaAsset: Choice }>(UPLOAD_MEDIA);
    const list = useQuery<{ mediaAssets: CursorPage<Choice> }>(PICK_MEDIA, {
        skip: !canBrowse || mode !== "library",
        variables: { search, after: cursors.at(-1) },
        fetchPolicy: "network-only",
    });
    const { debounced, cancel } = useDebouncedCallback((text: string) => {
        setSearch(text.trim());
        setCursors([null]);
    }, 250);
    const page = list.data?.mediaAssets;
    const library = page?.data ?? [];
    const rows = cursors.length === 1 && !search ? [...recent, ...library.filter((image) => !recent.some((item) => item.id === image.id))] : library;

    function toggle(image: Choice) {
        setSelected((previous) => {
            if (previous.some(({ id }) => id === image.id)) return previous.filter(({ id }) => id !== image.id);
            if (limit === 1) return [image];
            return previous.length < limit ? [...previous, image] : previous;
        });
    }

    async function uploadImage() {
        if (!file || uploadState.loading) return;
        if (file.size > 10 * 1024 * 1024 || !["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
            toast.error("Choose a JPEG, PNG, or WebP image up to 10 MB.");
            return;
        }
        try {
            const response = await upload({ variables: { file, input: { altText, tags: [] } } });
            const asset = response.data?.uploadMediaAsset;
            if (!asset) throw new Error("The upload did not return an image.");
            setRecent((previous) => [asset, ...previous]);
            toggle(asset);
            setFile(null);
            setAltText("");
            setFileVersion((key) => key + 1);
            if (canBrowse) {
                setMode("library");
                setValue("");
                cancel();
                setSearch("");
                setCursors([null]);
            }
            toast.success("Image uploaded.");
        } catch (error) {
            toast.error(getGraphQLError(error));
        }
    }

    return <>
        {canBrowse && canUpload && <nav aria-label="Media source" className="flex gap-2 border-b px-5 py-2">
            <Button type="button" variant={mode === "library" ? "secondary" : "ghost"} aria-pressed={mode === "library"} onClick={() => setMode("library")}>Media Library</Button>
            <Button type="button" variant={mode === "upload" ? "secondary" : "ghost"} aria-pressed={mode === "upload"} onClick={() => setMode("upload")}>Upload image</Button>
        </nav>}
        <div className="min-h-0 overflow-y-auto p-5">
            {mode === "library" ? <div className="space-y-4">
                <Input value={value} type="search" aria-label="Search Media Library" placeholder="Search by filename or alt text"
                    onChange={(event) => { setValue(event.target.value); debounced(event.target.value); }} />
                {list.error && <p role="alert" className="text-sm text-red-700">{getGraphQLError(list.error)}</p>}
                {list.loading && <p role="status" className="text-sm text-slate-600">Loading images…</p>}
                {!rows.length && !list.loading && !list.error && <p className="rounded-lg border border-dashed p-5 text-sm text-slate-600">No images found.</p>}
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                    {rows.map((image) => {
                        const active = selected.some(({ id }) => id === image.id);
                        const excluded = excludedIds.includes(image.id);
                        return <button type="button" key={image.id} aria-pressed={active}
                            disabled={excluded || (limit > 1 && selected.length >= limit && !active)}
                            onClick={() => toggle(image)}
                            className="min-w-0 overflow-hidden rounded-lg border border-slate-200 bg-white text-left hover:border-brand-blue focus-visible:outline-2 focus-visible:outline-brand-blue disabled:opacity-60 aria-pressed:border-brand-blue aria-pressed:bg-blue-50">
                            <div className="relative aspect-square bg-slate-100">
                                <Image src={image.url} alt={image.altText ?? ""} fill sizes="220px" className="object-contain p-2" />
                                {active && <Check aria-hidden="true" className="absolute right-2 top-2 size-6 rounded-full bg-brand-blue p-1 text-white" />}
                            </div>
                            <span className="block truncate px-2 py-2 text-xs" title={image.originalFilename}>{image.originalFilename}{excluded ? " · Added" : ""}</span>
                        </button>;
                    })}
                </div>
                {(page?.pageInfo.hasNextPage || cursors.length > 1) && <div className="flex justify-end gap-2">
                    <Button type="button" variant="outline" size="sm" disabled={list.loading || cursors.length === 1} onClick={() => setCursors(cursors.slice(0, -1))}>Previous</Button>
                    <Button type="button" variant="outline" size="sm" disabled={list.loading || !page?.pageInfo.hasNextPage} onClick={() => {
                        const cursor = page?.pageInfo.endCursor;
                        if (cursor) setCursors([...cursors, cursor]);
                    }}>Next</Button>
                </div>}
            </div> : <div className="space-y-4">
                <label className="block space-y-1 text-sm font-medium">Image
                    <Input key={fileVersion} type="file" accept="image/jpeg,image/png,image/webp" disabled={uploadState.loading}
                        onChange={(event) => setFile(event.target.files?.[0] ?? null)} />
                </label>
                <label className="block space-y-1 text-sm font-medium">Alt text
                    <Input value={altText} maxLength={255} onChange={(event) => setAltText(event.target.value)} />
                </label>
                <Button type="button" variant="outline" disabled={!file || uploadState.loading || (limit > 1 && selected.length >= limit)} onClick={uploadImage}>
                    <Upload aria-hidden="true" />{uploadState.loading ? "Uploading…" : "Upload image"}
                </Button>
            </div>}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 border-t px-5 py-3">
            <div className="flex flex-wrap items-center gap-2" aria-label="Selected images">
                {selected.length === 0 && <span className="text-sm text-slate-600">No images selected</span>}
                {selected.map((image) => <Button key={image.id} type="button" variant="secondary" size="sm"
                    className="max-w-40" aria-label={`Deselect ${image.originalFilename}`} onClick={() => toggle(image)}>
                    <span className="truncate">{image.originalFilename}</span><X aria-hidden="true" />
                </Button>)}
            </div>
            <Button type="button" disabled={!selected.length || uploadState.loading} onClick={() => onSelect(selected)}>
                {limit === 1 ? "Select image" : selected.length ? `Add ${selected.length} images` : "Add images"}
            </Button>
        </div>
    </>;
}

export default function MediaPicker({ label, value, onChange, canBrowse, canUpload }: {
    label: string;
    value: CatalogImage | null;
    onChange: (image: CatalogImage | null) => void;
    canBrowse: boolean;
    canUpload?: boolean;
}) {
    return <div className="space-y-2">
        {value && <div className="flex items-center gap-2">
            <MediaThumbnail image={value} />
            <Button type="button" variant="destructive" size="icon-sm" aria-label="Remove image" title="Remove image" onClick={() => onChange(null)}>
                <Trash2 aria-hidden="true" />
            </Button>
        </div>}
        <MediaBrowser label={value ? "Replace image" : label} canBrowse={canBrowse} canUpload={canUpload}
            onSelect={([image]) => onChange(image)} />
    </div>;
}
