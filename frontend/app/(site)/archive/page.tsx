import Link from "next/link";
import { getCollections } from "../../../lib/storefront";

export const dynamic = "force-dynamic";
export const metadata = { title: "Collections | Exomaerc", description: "Browse Exomaerc by category or brand." };

export default async function ArchivePage() {
  const { storefrontCollections } = await getCollections();
  return <main id="main-content" tabIndex={-1} className="page-width store-content">
    <div className="collection-hero">
      <nav className="store-crumbs" aria-label="Breadcrumb"><Link href="/">Home</Link><span aria-hidden="true">/</span><span>Collections</span></nav>
      <h1>Collections</h1>
      <p>Find what you need by category or browse your favourite brands.</p>
    </div>
    {(["categories", "brands"] as const).map((group) => <section className="home-section" key={group}>
      <div className="section-heading"><h2>{group === "categories" ? "Categories" : "Brands"}</h2></div>
      {storefrontCollections[group].length ? <ul className="home-collections">
        {storefrontCollections[group].map(({ name, slug }) => <li key={slug}>
          <Link href={`/${group === "categories" ? "category" : "brand"}/${slug}`}>{name}<span aria-hidden="true">↗</span></Link>
        </li>)}
      </ul> : <p className="store-muted">No {group} available yet.</p>}
    </section>)}
  </main>;
}
