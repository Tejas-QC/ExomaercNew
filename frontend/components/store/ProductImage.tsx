import Image from "next/image";
import type { StoreImage } from "../../lib/storefront";

export default function ProductImage({ image, name, sizes }: { image?: StoreImage | null; name: string; sizes: string }) {
  return <div className="product-photo">
    {image ? <Image src={image.url} alt={image.altText || name} fill unoptimized sizes={sizes} /> : <span>Image unavailable</span>}
  </div>;
}
