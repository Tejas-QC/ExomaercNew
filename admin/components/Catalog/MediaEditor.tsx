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
    const heading = asset ? "Edit Image" : "Upload Image";
    const [save, { loading }] = useMutation(asset ? UPDATE_MEDIA : UPLOAD_MEDIA);
    const [file, setFile] = useState<File | null>(null);
    const [altText, setAltText] = useState(asset?.altText ?? "");
    const [tags, setTags] = useState(asset?.tags.map(({ name }) => name).join(", ") ?? "");

    async function submit(event: FormEvent) {
        event.preventDefault();
        if (loading) return;
        if (!asset && (!file || file.size > 10 * 1024 * 1024)) {
            toast.error(file ? "Choose an image up to 10 MB." : "Choose an image to upload.");
            return;
        }
        try {
            const input = { altText, tags: tags.split(",").map((tag) => tag.trim()).filter(Boolean) };
            await save({ variables: asset ? { id: asset.id, input } : { file, input } });
            toast.success(asset ? "Image updated." : "Image uploaded.");
            router.push("/media");
        } catch (error) {
            toast.error(getGraphQLError(error));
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
                        <label htmlFor="media-file" className="block text-sm font-medium">Image</label>
                        <Input id="media-file" type="file" accept="image/jpeg,image/png,image/webp" required
                            onChange={(event) => setFile(event.target.files?.[0] ?? null)} />
                        <p className="text-sm text-brand-text-subtle">JPEG, PNG, or WebP. Up to 10 MB and 24 megapixels.</p>
                    </div>
                )}
                <InputField label="Alt Text" value={altText} onChange={(event) => setAltText(event.target.value)} />
                <InputField label="Tags" value={tags} placeholder="Enter comma-separated tags"
                    onChange={(event) => setTags(event.target.value)} />
                <FormActions name="Image" isEdit={Boolean(asset)} isLoading={loading} cancelHref="/media" />
            </form>
        </section>
    );
}
