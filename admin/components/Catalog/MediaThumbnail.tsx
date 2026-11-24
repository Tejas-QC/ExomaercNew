import Image from "next/image";
import type { CatalogImage } from "@/graphql/catalog/catalogOperations";

export default function MediaThumbnail({ image }: { image?: CatalogImage | null }) {
    if (!image) return <span className="text-brand-text-subtle">—</span>;

    return (
        <Image src={image.url} alt={image.altText ?? ""} width={56} height={56}
            className="size-14 rounded-md border bg-white object-contain" />
    );
}
