"use client";

import Link from "next/link";
import { useState } from "react";
import { useMutation, useQuery } from "@apollo/client/react";
import { useStoreCurrency } from "../layout/StoreCurrency";
import { useCustomerSession } from "../../hooks/useCustomerSession";
import { storeMoney } from "../../lib/storeMoney";
import { CART, SYNC_CART, UPDATE_CART, type Cart } from "./cartOperations";

function CartLine({ line, currency, disabled, update }: { line: Cart["lines"][number]; currency: string; disabled: boolean;
  update: (variantId: number, quantity: number) => Promise<unknown> }) {
  const [quantity, setQuantity] = useState(String(line.quantity));
  const name = line.name ?? "Unavailable item";
  return <li className="cart-line">
    <div>
      {line.slug ? <Link className="store-back" href={`/product/${line.slug}`}>{name}</Link> : <strong>{name}</strong>}
      {line.sku && <p className="store-muted">{line.sku} · {line.unitPrice && storeMoney(line.unitPrice, currency)} each</p>}
      {!line.purchasable && <p className="stock-negative">{line.availableQuantity > 0
        ? `Only ${line.availableQuantity} available. Reduce the quantity to include this item in the subtotal.`
        : "This item is currently unavailable."}</p>}
      {line.purchasable && line.backorder && line.quantity > line.availableQuantity && <p className="store-muted">Includes backordered units</p>}
    </div>
    <form className="cart-quantity" onSubmit={(event) => {
      event.preventDefault();
      void update(line.variantId, Number(quantity));
    }}>
      <label>Quantity <input aria-label={`Quantity for ${line.sku ?? name}`} type="number" min={1} max={999} required
        value={quantity} onChange={(event) => setQuantity(event.target.value)} disabled={disabled} /></label>
      <button className="store-button secondary" disabled={disabled || Number(quantity) === line.quantity}>Update</button>
      <button type="button" className="store-back" disabled={disabled} onClick={() => void update(line.variantId, 0)}>Remove</button>
    </form>
    {line.purchasable && line.total !== null && <strong>{storeMoney(line.total, currency)}</strong>}
  </li>;
}

export default function CartPage() {
  const { currency } = useStoreCurrency();
  const session = useCustomerSession();
  const { data, loading, error, refetch } = useQuery<{ storeCart: Cart }>(CART, {
    variables: { currency }, fetchPolicy: "network-only", notifyOnNetworkStatusChange: true, skip: session.loading,
  });
  const [updateCart, update] = useMutation<{ updateStoreCart: Cart }>(UPDATE_CART);
  const [syncCart, sync] = useMutation(SYNC_CART);
  const cart = data?.storeCart;

  async function change(variantId: number, quantity: number) {
    try {
      const { data: result } = await updateCart({ variables: { variantId, quantity, mode: "SET", currency } });
      if (result) await refetch();
    } catch { /* Apollo exposes the mutation error below. */ }
  }

  return <main id="main-content" tabIndex={-1} className="page-width store-content">
    <Link className="store-back" href="/shop">← Continue shopping</Link>
    <h1>Your cart</h1>
    {(session.loading || (loading && !cart)) && <p role="status">Loading your cart…</p>}
    {error && <p role="alert" className="stock-negative">{error.message} <button className="store-back" onClick={() => void refetch()}>Retry</button></p>}
    {update.error && <p role="alert" className="stock-negative">{update.error.message}</p>}
    {sync.error && <p role="alert" className="stock-negative">{sync.error.message}</p>}
    {cart && (cart.lines.length ? <div className="store-panel">
      <ul>{cart.lines.map((line) => <CartLine key={`${line.variantId}-${line.quantity}`} line={line} currency={cart.currency}
        disabled={update.loading || loading || sync.loading} update={change} />)}</ul>
      <div className="cart-summary"><h2>Subtotal</h2><strong>{storeMoney(cart.subtotal, cart.currency)}</strong></div>
      <p className="store-muted cart-summary-note">Shipping and taxes are calculated at checkout.</p>
    </div> : <p className="store-panel">Your cart is empty.</p>)}
    {session.customer && !session.loading && <button className="store-back" disabled={sync.loading} onClick={async () => {
      try { await syncCart(); await refetch(); } catch { /* Apollo exposes the mutation error above. */ }
    }}>Sync saved cart</button>}
  </main>;
}
