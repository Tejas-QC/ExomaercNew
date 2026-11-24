import type { ApolloClient } from "@apollo/client";
import { configureStore } from "@reduxjs/toolkit";
import authReducer from "./authSlice";

export function createStorefrontStore(client: ApolloClient) {
  return configureStore({
    reducer: { auth: authReducer },
    middleware: (defaults) => defaults({ thunk: { extraArgument: client } }),
    devTools: false,
  });
}

export type StorefrontStore = ReturnType<typeof createStorefrontStore>;
export type RootState = ReturnType<StorefrontStore["getState"]>;
export type AppDispatch = StorefrontStore["dispatch"];
