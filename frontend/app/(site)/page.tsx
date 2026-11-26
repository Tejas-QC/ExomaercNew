import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { getCollections, storePriceQuery, type Catalogue } from "../../lib/storefront";
import { catalogueQuery } from "../../lib/storeQueries";
import ProductCard from "../../components/store/ProductCard";

async function HomeCatalogue() {
  const [{ storefrontCollections }, { storefrontCatalogue }] = await Promise.all([
    getCollections(), storePriceQuery<{ storefrontCatalogue: Catalogue }>(catalogueQuery, {}),
  ]);
  const { categories, brands } = storefrontCollections;
  return <>
    {!!categories.length && <section className="page-width home-section">
      <div className="section-heading"><h2>Shop by category</h2><Link href="/archive">All collections ↗</Link></div>
      <ul className="home-collections">{categories.slice(0, 8).map(({ name, slug }) => <li key={slug}>
        <Link href={`/category/${slug}`}>{name}<span aria-hidden="true">↗</span></Link>
      </li>)}</ul>
    </section>}
    {!!storefrontCatalogue.products.length && <section className="page-width home-section">
      <div className="section-heading"><h2>Recently added</h2><Link href="/shop">Shop all ↗</Link></div>
      <ul className="shop-grid">{storefrontCatalogue.products.slice(0, 4).map((product) =>
        <ProductCard key={product.id} product={product} currency={storefrontCatalogue.currency} />)}</ul>
    </section>}
    {!!brands.length && <section className="page-width home-section brand-section">
      <div className="section-heading"><h2>Shop by brand</h2><Link href="/archive">Explore collections ↗</Link></div>
      <ul className="brand-strip">{brands.map(({ slug, name }) => <li key={slug}>
        <Link href={`/brand/${slug}`}>{name}<span aria-hidden="true">↗</span></Link>
      </li>)}</ul>
    </section>}
  </>;
}

export default function HomePage() {
  return <main id="main-content" tabIndex={-1}>
    <section className="page-width hero" aria-labelledby="hero-title">
      <div className="hero-copy">
        <h1 id="hero-title">Good things for <em>every day.</em></h1>
        <p className="hero-description">Explore thoughtfully chosen essentials for your desk, your bag, and the places in between.</p>
        <div className="hero-actions">
          <Link className="store-button" href="/shop">Explore the shop ↗</Link>
          <Link className="store-back" href="/archive">Browse collections</Link>
        </div>
      </div>
      <div className="hero-art">
        <Image src="/storefront/everyday-edit.webp" alt="Olive headphones, folded fabric, and a ceramic mug in warm sunlight"
          fill preload sizes="(max-width: 768px) calc(100vw - 2rem), 56vw" />
      </div>
    </section>
    <Suspense fallback={<p className="page-width store-muted" role="status">Loading collections…</p>}><HomeCatalogue /></Suspense>
  </main>;
}
