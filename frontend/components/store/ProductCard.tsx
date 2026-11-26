"use client";

import { AnimatePresence } from "motion/react";

import Link from "next/link";
import { useState } from "react";
import { gql } from "@apollo/client";
import { useMutation, useQuery } from "@apollo/client/react";
import type { Card, StoreProduct } from "../../lib/storefront";
import { productQuery } from "../../lib/storeQueries";
import { storeMoney } from "../../lib/storeMoney";
import { useOpenCart } from "./CartDrawer";
import { CART, UPDATE_CART } from "./cartOperations";
import ProductImage from "./ProductImage";
import ProductPurchase from "./ProductPurchase";
import Quantity from "./Quantity";
import StoreDialog from "./StoreDialog";

const PRODUCT = gql(productQuery);

function QuickProduct({ product, currency, quantity, close }: {
  product: Card; currency: string; quantity: string; close: () => void;
}) {
  const { data, error, loading } = useQuery<{ publicProduct: StoreProduct | null }>(PRODUCT, {
    variables: { slug: product.slug, currency }, fetchPolicy: "network-only",
  });
  return <StoreDialog title={product.name} close={close}>
    {loading ? <p role="status">Loading options…</p>
      : error || !data?.publicProduct ? <p role="alert">Product options are unavailable. <Link href={`/product/${product.slug}`}>View product</Link></p>
      : <ProductPurchase product={data.publicProduct} quick initialQuantity={quantity} onAdded={close} />}
  </StoreDialog>;
}

export default function ProductCard({ product, currency }: { product: Card; currency: string }) {
  const [quantity, setQuantity] = useState("1");
  const [quick, setQuick] = useState(false);
  const [add, { loading, error }] = useMutation(UPDATE_CART, { refetchQueries: [CART] });
  const openCart = useOpenCart();
  const available = product.stockStatus !== "OUT_OF_STOCK";
  const maximum = product.simpleQuantityLimit ?? 999;
  const href = `/product/${product.slug}`;

  return <li className="shop-card">
    <Link href={href} className="card-photo-link" aria-label={product.name}>
      <ProductImage image={product.image} name={product.name} sizes="(max-width: 640px) 50vw, (max-width: 960px) 33vw, 25vw" />
      {product.stockStatus !== "IN_STOCK" && <span className="card-stock">{available ? "Backorder" : "Out of stock"}</span>}
    </Link>
    <div className="shop-card-copy">
      {product.brandName && <p className="store-muted">{product.brandName}</p>}
      <h2><Link href={href}>{product.name}</Link></h2>
      <p className="card-price">{product.maxPrice !== product.minPrice && "From "}{storeMoney(product.minPrice, currency)}</p>
      <form className="card-actions" onSubmit={async (event) => {
        event.preventDefault();
        if (product.simpleVariantId === null) { setQuick(true); return; }
        try {
          await add({ variables: { variantId: product.simpleVariantId, quantity: Number(quantity), currency, mode: "ADD" } });
          openCart();
        } catch { /* The mutation reports the stock error below. */ }
      }}>
        <Quantity value={quantity} onChange={setQuantity} max={maximum} label={`Quantity for ${product.name}`} disabled={!available || loading} />
        <button className="store-button" disabled={!available || loading}>
          {loading ? "Adding…" : product.simpleVariantId === null ? "Choose options" : "Add to bag"}
        </button>
      </form>
      {error && <p className="stock-negative" role="alert">{error.message}</p>}
    </div>
    <AnimatePresence>
    {quick && <QuickProduct product={product} currency={currency} quantity={quantity} close={() => setQuick(false)} />}
    </AnimatePresence>
  </li>;
}
