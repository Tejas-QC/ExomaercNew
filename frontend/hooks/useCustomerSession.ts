"use client";

import { useApolloClient } from "@apollo/client/react";
import { useDispatch, useSelector } from "react-redux";
import { fetchCustomer, sessionResolved } from "../store/authSlice";
import type { AppDispatch, RootState } from "../store/store";

const useAppDispatch = useDispatch.withTypes<AppDispatch>();
const useAppSelector = useSelector.withTypes<RootState>();

export function useCustomerSession() {
  const client = useApolloClient();
  const dispatch = useAppDispatch();
  const { customer, status, error } = useAppSelector((state) => state.auth);

  return {
    customer,
    loading: status === "loading",
    sessionError: error,
    async reloadCustomer() {
      dispatch(sessionResolved(await fetchCustomer(client)));
    },
    clearCustomer() {
      dispatch(sessionResolved(null));
    },
  };
}
