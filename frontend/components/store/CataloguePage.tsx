import Link from "next/link";
import { notFound } from "next/navigation";
import { getCollections, storePriceQuery, type Catalogue } from "../../lib/storefront";
import { storeMoney } from "../../lib/storeMoney";
import ProductImage from "./ProductImage";

type Filters = { q?: string; category?: string; brand?: string; sort?: string; page?: string };
type Scope = { kind: "category" | "brand"; slug: string };

export async function collectionMetadata(scope: Scope) {
  const { storefrontCollections } = await getCollections();
  const collection = (scope.kind === "category" ? storefrontCollections.categories : storefrontCollections.brands)
    .find(({ slug }) => slug === scope.slug);
  if (!collection) notFound();
  return { title: collection.seoTitle || `${collection.name} | Exomaerc`, description: collection.metaDescription || collection.description || undefined };
}

export default async function CataloguePage({ filters, scope }: { filters: Filters; scope?: Scope }) {
  const q = typeof filters.q === "string" ? filters.q.trim().slice(0, 160) : "";
  const category = scope?.kind === "category" ? scope.slug : typeof filters.category === "string" ? filters.category : "";
  const brand = scope?.kind === "brand" ? scope.slug : typeof filters.brand === "string" ? filters.brand : "";
  const sort = filters.sort === "NAME_ASC" || filters.sort === "NAME_DESC" ? filters.sort : "NEWEST";
  const page = typeof filters.page === "string" && /^\d{1,5}$/.test(filters.page) ? Math.max(1, Number(filters.page)) : 1;
  const path = scope ? `/${scope.kind}/${encodeURIComponent(scope.slug)}` : "/shop";
  const [{ storefrontCollections: { categories, brands } }, { storefrontCatalogue: catalogue }] = await Promise.all([
    getCollections(),
    storePriceQuery<{ storefrontCatalogue: Catalogue }>(`query StoreCatalogue($search: String, $category: String, $brand: String, $sort: StoreSort, $page: Int, $currency: String) {
      storefrontCatalogue(search: $search, category: $category, brand: $brand, sort: $sort, page: $page, currency: $currency) {
        total currency pageSize products { id name slug brandName minPrice maxPrice stockStatus image { url altText } }
      }
    }`, { search: q, category: category || null, brand: brand || null, sort, page }),
  ]);
  const collection = scope && (scope.kind === "category" ? categories : brands).find(({ slug }) => slug === scope.slug);
  if (scope && !collection) notFound();
  const lastPage = Math.max(1, Math.ceil(catalogue.total / catalogue.pageSize));
  function pageLink(number: number) {
    const params = new URLSearchParams({ q, sort, page: String(number) });
    if (category && scope?.kind !== "category") params.set("category", category);
    if (brand && scope?.kind !== "brand") params.set("brand", brand);
    return `${path}?${params}`;
  }
  return <main className="page-width store-content" id="main-content" tabIndex={-1}>
    {scope && <Link className="store-back" href="/shop">← Shop all</Link>}
    <h1>{collection?.name ?? "Shop"}</h1>
    {collection?.description && <p className="store-muted">{collection.description}</p>}
    {!scope && categories.length > 0 && <nav className="collection-links" aria-label="Shop by category">
      {categories.map(({ slug, name }) => <Link key={slug} href={`/category/${slug}`}>{name}</Link>)}
    </nav>}
    <form action={path} className="shop-filters" aria-label="Filter products">
      <label>Search <input name="q" type="search" defaultValue={q} maxLength={160} placeholder="Search by name or SKU" /></label>
      {scope?.kind !== "category" && <label>Category <select name="category" defaultValue={category}>
        <option value="">All categories</option>
        {categories.map(({ slug, name }) => <option key={slug} value={slug}>{name}</option>)}
      </select></label>}
      {scope?.kind !== "brand" && <label>Brand <select name="brand" defaultValue={brand}>
        <option value="">All brands</option>
        {brands.map(({ slug, name }) => <option key={slug} value={slug}>{name}</option>)}
      </select></label>}
      <label>Sort by <select name="sort" defaultValue={sort}>
        <option value="NEWEST">Newest</option><option value="NAME_ASC">Name (A–Z)</option><option value="NAME_DESC">Name (Z–A)</option>
      </select></label>
      <button className="store-button">Apply</button>
    </form>
    <p className="store-muted">{catalogue.total} {catalogue.total === 1 ? "product" : "products"}</p>
    <ul className="shop-grid">
      {catalogue.products.map((product) => <li className="shop-card" key={product.id}>
        <Link href={`/product/${product.slug}`}>
          <ProductImage image={product.image} name={product.name} sizes="(max-width: 640px) 50vw, (max-width: 960px) 33vw, 25vw" />
          <div className="shop-card-copy">
            {product.brandName && <p className="store-muted">{product.brandName}</p>}
            <h2>{product.name}</h2>
            <p>{storeMoney(product.minPrice, catalogue.currency)}
              {product.maxPrice !== product.minPrice && ` – ${storeMoney(product.maxPrice, catalogue.currency)}`}</p>
            {product.stockStatus !== "IN_STOCK" && <p className="store-muted">{product.stockStatus === "BACKORDER" ? "Available on backorder" : "Out of stock"}</p>}
          </div>
        </Link>
      </li>)}
    </ul>
    {!catalogue.products.length && <p className="store-panel">No products found. <Link className="store-back" href={path}>Clear filters</Link></p>}
    {(lastPage > 1 || page > 1) && <nav className="collection-links" aria-label="Product pages">
      {page > 1 && <Link href={pageLink(Math.min(page - 1, lastPage))}>Previous</Link>}
      <span>Page {page} of {lastPage}</span>
      {page < lastPage && <Link href={pageLink(page + 1)}>Next</Link>}
    </nav>}
    {!scope && brands.length > 0 && <nav className="collection-links" aria-label="Shop by brand">
      <strong>Shop by brand</strong>
      {brands.map(({ slug, name }) => <Link key={slug} href={`/brand/${slug}`}>{name}</Link>)}
    </nav>}
  </main>;
}
