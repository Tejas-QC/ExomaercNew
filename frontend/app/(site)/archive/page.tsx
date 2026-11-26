import Link from "next/link";
import { randomInt } from "node:crypto";
import { getCollections, storePriceQuery, type Catalogue } from "../../../lib/storefront";
import { catalogueQuery } from "../../../lib/storeQueries";
import ProductCard from "../../../components/store/ProductCard";
import { ProductGrid } from "../../../components/store/StoreMotion";

export const dynamic = "force-dynamic";
export const metadata = { title: "Collections | Exomaerc", description: "Browse Exomaerc by category or brand." };

export default async function ArchivePage({ searchParams }: { searchParams: Promise<{ category?: string; page?: string }> }) {
  const params = await searchParams;
  const { storefrontCollections: { categories } } = await getCollections();
  const category = categories.find(({ slug }) => slug === params.category);
  const page = category && typeof params.page === "string" && /^\d{1,5}$/.test(params.page) ? Math.max(1, Number(params.page)) : 1;
  const getCatalogue = async (pageNumber: number) =>
    (await storePriceQuery<{ storefrontCatalogue: Catalogue }>(catalogueQuery, { category: category?.slug, page: pageNumber })).storefrontCatalogue;
  let catalogue = await getCatalogue(page);
  const lastPage = Math.max(1, Math.ceil(catalogue.total / catalogue.pageSize));
  let products = catalogue.products;
  if (!category) {
    const samplePage = randomInt(1, Math.min(lastPage, 99999) + 1);
    if (samplePage > 1) catalogue = await getCatalogue(samplePage);
    products = [...catalogue.products];
    for (let index = products.length - 1; index > 0; index--) {
      const swap = randomInt(index + 1);
      [products[index], products[swap]] = [products[swap], products[index]];
    }
    products = products.slice(0, 12);
  }
  return <main id="main-content" tabIndex={-1} className="page-width store-content">
    <div className="collection-hero">
      <nav className="store-crumbs" aria-label="Breadcrumb"><Link href="/">Home</Link><span aria-hidden="true">/</span><span>Collections</span></nav>
      <h1>Collections</h1>
      <p>Explore the catalogue by category.</p>
    </div>
    <nav className="archive-categories" aria-label="Filter products by category">
      <Link href="/archive" scroll={false} aria-current={category ? undefined : "true"}>All categories</Link>
      {categories.map(({ slug, name }) =>
        <Link key={slug} href={`/archive?category=${encodeURIComponent(slug)}`} scroll={false}
          aria-current={category?.slug === slug ? "true" : undefined}>{name}</Link>)}
    </nav>
    <section aria-labelledby="archive-products">
      <div className="section-heading"><h2 id="archive-products">{category?.name ?? "Discover products"}</h2>
        <Link href={category ? `/category/${category.slug}` : "/shop"}>{category ? "View category" : "Shop all"} ↗</Link>
      </div>
      {products.length ? <ProductGrid identity={`${category?.slug ?? "all"}-${page}`}>
        {products.map((product) => <ProductCard key={product.id} product={product} currency={catalogue.currency} />)}
      </ProductGrid> : <p className="store-panel">No products found.</p>}
      {category && lastPage > 1 && <nav className="collection-links" aria-label="Product pages">
        {page > 1 && <Link href={`/archive?category=${category.slug}&page=${Math.min(page - 1, lastPage)}`}>Previous</Link>}
        <span>Page {page} of {lastPage}</span>
        {page < lastPage && <Link href={`/archive?category=${category.slug}&page=${page + 1}`}>Next</Link>}
      </nav>}
    </section>
  </main>;
}
