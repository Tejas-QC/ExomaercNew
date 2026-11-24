"use client";

import { useMutation, useQuery } from "@apollo/client/react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import Breadcrumb from "@/components/CommonComps/Breadcrumb";
import FormActions from "@/components/CommonComps/FormActions";
import InputField from "@/components/CommonComps/InputField";
import AddEditPageSkeleton from "@/components/Skeletons/AddEditPageSkeleton";
import { Input } from "@/components/ui/input";
import { MEDIA_ASSET, UPDATE_MEDIA, UPLOAD_MEDIA, type MediaAsset } from "@/graphql/catalog/catalogOperations";
import { usePermissionGuard } from "@/hooks/usePermissionGuard";
import { getGraphQLError } from "@/utils/graphqlError";
import { hasPermission, PERMISSIONS } from "@/utils/hasPermission";
import MediaThumbnail from "./MediaThumbnail";

export default function MediaEditor({ id }: { id?: number }) {
    const required = id ? PERMISSIONS.MEDIA.EDIT : PERMISSIONS.MEDIA.ADD;
    const { user, isLoading } = usePermissionGuard(required);
    const allowed = !isLoading && hasPermission(user, required);
    const result = useQuery<{ mediaAsset: MediaAsset | null }>(MEDIA_ASSET, {
        skip: !allowed || !id, variables: { id }, fetchPolicy: "no-cache",
    });
    if (isLoading || result.loading) return <AddEditPageSkeleton />;
    if (!allowed) return null;
    if (result.error) return <p role="alert" className="text-red-700">{getGraphQLError(result.error)}</p>;
    if (id && !result.data?.mediaAsset) return <p role="status">This image could not be found.</p>;

    return <MediaForm key={id ?? "new"} asset={result.data?.mediaAsset} />;
}

function MediaForm({ asset }: { asset?: MediaAsset | null }) {
    const router = useRouter();
    const heading = asset ? "Edit Image" : "Upload Images";
    const [save] = useMutation(asset ? UPDATE_MEDIA : UPLOAD_MEDIA);
    const [files, setFiles] = useState<{ file: File; error?: string }[]>([]);
    const [loading, setLoading] = useState(false);
    const [completed, setCompleted] = useState(0);
    const [altText, setAltText] = useState(asset?.altText ?? "");
    const [tags, setTags] = useState(asset?.tags.map(({ name }) => name).join(", ") ?? "");

    async function submit(event: FormEvent) {
        event.preventDefault();
        if (loading) return;
        if (!asset && !files.length) return;
        setLoading(true);
        setCompleted(0);
        const tagList = tags.split(",").map((tag) => tag.trim()).filter(Boolean);
        try {
            if (asset) {
                await save({ variables: { id: asset.id, input: { altText, tags: tagList } } });
                toast.success("Image updated.");
            } else {
                const failed: typeof files = [];
                const input = { altText: files.length === 1 ? altText : "", tags: tagList };
                for (const { file } of files) {
                    try {
                        if (file.size > 10 * 1024 * 1024) throw new Error("File exceeds 10 MB.");
                        await save({ variables: { file, input } });
                    } catch (error) {
                        failed.push({ file, error: getGraphQLError(error) });
                    }
                    setCompleted((count) => count + 1);
                }
                const uploaded = files.length - failed.length;
                if (uploaded) toast.success(uploaded === 1 ? "1 image uploaded." : `${uploaded} images uploaded.`);
                if (failed.length) {
                    setFiles(failed);
                    toast.error(failed.length === 1 ? "1 image failed to upload." : `${failed.length} images failed to upload.`);
                    return;
                }
            }
            router.push("/media");
        } catch (error) {
            toast.error(getGraphQLError(error));
        } finally {
            setLoading(false);
        }
    }

    return (
        <section className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-4">
                <h1 className="text-2xl font-semibold tracking-tight">{heading}</h1>
                <Breadcrumb items={[{ label: "Media Library", href: "/media" }, { label: heading }]} />
            </div>
            <form onSubmit={submit} className="space-y-5 rounded-lg border bg-white p-5 shadow-sm">
                {asset ? (
                    <div className="flex items-center gap-3">
                        <MediaThumbnail image={asset} />
                        <p className="break-all">{asset.originalFilename}</p>
                    </div>
                ) : (
                    <div className="space-y-2">
                        <label htmlFor="media-file" className="block text-sm font-medium">Images</label>
                        <Input id="media-file" type="file" accept="image/jpeg,image/png,image/webp" multiple disabled={loading}
                            onChange={(event) => {
                                setFiles(Array.from(event.currentTarget.files ?? [], (file) => ({ file })));
                                event.currentTarget.value = "";
                            }} />
                        <p className="text-sm text-brand-text-subtle">JPEG, PNG, or WebP. Up to 10 MB and 24 megapixels per image.</p>
                        {files.length > 0 && <ul className="max-h-48 space-y-1 overflow-y-auto text-sm">
                            {files.map(({ file, error }, index) => <li key={index} className="break-all">
                                {file.name}{error && <span className="block text-destructive">{error}</span>}
                            </li>)}
                        </ul>}
                        {loading && <p role="status" className="text-sm">Processed {completed} of {files.length} images.</p>}
                    </div>
                )}
                {(asset || files.length <= 1) && <InputField label="Alt Text" value={altText} disabled={loading}
                    onChange={(event) => setAltText(event.target.value)} />}
                <InputField label={files.length > 1 ? "Tags for all images" : "Tags"} value={tags} placeholder="Enter comma-separated tags" disabled={loading}
                    onChange={(event) => setTags(event.target.value)} />
                <FormActions name="Image" isEdit={Boolean(asset)} isLoading={loading} cancelHref="/media"
                    submitDisabled={!asset && !files.length} submitLabel={asset ? undefined :
                        files.length > 1 ? `Upload ${files.length} images` : "Upload Image"} />
            </form>
        </section>
    );
}
