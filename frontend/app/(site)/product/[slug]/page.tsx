import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import ProductPurchase from "../../../../components/store/ProductPurchase";
import { getProduct } from "../../../../lib/storefront";

const productFor = cache(async (slug: string) => (await getProduct(slug)).publicProduct);

type Props = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: Props) {
  const product = await productFor((await params).slug);
  if (!product) notFound();
  return { title: product.seoTitle || `${product.name} | Exomaerc`,
    description: product.metaDescription || product.shortDescription || undefined };
}

export default async function ProductPage({ params }: Props) {
  const product = await productFor((await params).slug);
  if (!product) notFound();
  return <main id="main-content" tabIndex={-1} className="page-width store-content">
    <nav className="store-crumbs" aria-label="Breadcrumb"><Link href="/">Home</Link><span aria-hidden="true">/</span><Link href="/shop">Shop</Link><span aria-hidden="true">/</span><span>{product.name}</span></nav>
    <ProductPurchase key={product.slug} product={product} />
    {product.description && <section className="store-panel product-description">
      <h2>Product details</h2>
      <div dangerouslySetInnerHTML={{ __html: product.description }} />
    </section>}
  </main>;
}
