"use client";

import Quantity from "./Quantity";
import { useOpenCart } from "./CartDrawer";
import { useState } from "react";
import { useMutation } from "@apollo/client/react";
import type { StoreProduct } from "../../lib/storefront";
import { storeMoney } from "../../lib/storeMoney";
import ProductImage from "./ProductImage";
import { CART, UPDATE_CART } from "./cartOperations";

export default function ProductPurchase({ product, initialQuantity = "1", quick = false, onAdded }: { product: StoreProduct; initialQuantity?: string; quick?: boolean; onAdded?: () => void }) {
  const [variantId, setVariantId] = useState(product.variants[0].id);
  const [photoIndex, setPhotoIndex] = useState(0);
  const [quantity, setQuantity] = useState(initialQuantity);
  const openCart = useOpenCart();
  const [added, setAdded] = useState(false);
  const [updateCart, { loading, error, reset }] = useMutation(UPDATE_CART, { refetchQueries: [CART] });
  const variant = product.variants.find(({ id }) => id === variantId) ?? product.variants[0];
  const images = variant.images.length ? variant.images : product.images;
  const available = Math.max(0, variant.availableQuantity);
  const backorder = variant.stockPolicy === "BACKORDER";
  const maximum = backorder ? 999 : Math.min(available, 999);
  const parsed = Number(quantity);

  return <div className={quick ? "purchase-grid quick-purchase" : "purchase-grid"}>
    <section aria-label="Product images">
      <ProductImage image={images[photoIndex] ?? images[0]} name={product.name} sizes="(max-width: 760px) 95vw, 50vw" />
      {images.length > 1 && <div className="product-thumbnails" aria-label="Choose product image">
        {images.map((image, index) => <button key={`${image.url}-${index}`} type="button" aria-pressed={photoIndex === index}
          aria-label={`Show image ${index + 1}`} onClick={() => setPhotoIndex(index)}>
          <ProductImage image={{ ...image, altText: "" }} name="" sizes="64px" />
        </button>)}
      </div>}
    </section>
    <section className="store-panel purchase-details">
      {quick ? null : <h1>{product.name}</h1>}
      <p className="purchase-price">{storeMoney(variant.price, product.currency)}</p>
      {product.shortDescription && <p>{product.shortDescription}</p>}
      {(product.variants.length > 1 || variant.options.length > 0) && <label>Variation <select value={variant.id} onChange={(event) => {
        setVariantId(Number(event.target.value)); setPhotoIndex(0); setQuantity(initialQuantity); setAdded(false); reset();
      }}>
        {product.variants.map(({ id, sku, options }) => <option key={id} value={id}>
          {options.length ? options.map(({ attribute, value }) => `${attribute}: ${value}`).join(" / ") : sku}
        </option>)}
      </select></label>}
      <p className="store-muted">SKU {variant.sku}</p>
      <p className={maximum ? "stock-positive" : "stock-negative"}>
        {available > 0 ? `${available} available${backorder ? " · Backorders accepted" : ""}` : backorder ? "Available on backorder" : "Out of stock"}
      </p>
      <form className="purchase-actions" onSubmit={async (event) => {
        event.preventDefault();
        setAdded(false);
        try {
          await updateCart({ variables: { variantId: variant.id, quantity: parsed, mode: "ADD", currency: product.currency } });
          setAdded(true);
          onAdded?.();
          openCart();
        } catch { /* The mutation error is rendered below. */ }
      }}>
        <Quantity value={quantity} onChange={setQuantity} max={maximum} disabled={!maximum || loading} />
        <button className="store-button" disabled={loading || !Number.isInteger(parsed) || parsed < 1 || parsed > maximum}>
          {loading ? "Adding…" : "Add to cart"}
        </button>
      </form>
      {error && <p role="alert" className="stock-negative">{error.message}</p>}
      {added && <p role="status">Added to your bag.</p>}
    </section>
  </div>;
}
