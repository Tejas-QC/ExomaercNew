import { configureStore } from "@reduxjs/toolkit";

// Account and cart slices will be registered when those features are added.
export function createStorefrontStore() {
  return configureStore({ reducer: (state = null) => state });
}
