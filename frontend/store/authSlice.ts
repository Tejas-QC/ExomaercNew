import type { ApolloClient } from "@apollo/client";
import { createAsyncThunk, createSlice, type PayloadAction } from "@reduxjs/toolkit";
import { CUSTOMER_ME, CUSTOMER_REFRESH } from "../graphql/customer/accountOperations";
import type { CustomerAccount } from "../app/(site)/account/AccountDetails";

type AuthState = {
  customer: CustomerAccount | null;
  status: "loading" | "authenticated" | "guest";
  error: string;
  pendingRequest: string | null;
};

const initialState: AuthState = { customer: null, status: "loading", error: "", pendingRequest: null };

export async function fetchCustomer(client: ApolloClient) {
  const result = await client.query<{ customerMe: CustomerAccount | null }>({
    query: CUSTOMER_ME,
    fetchPolicy: "no-cache",
  });
  return result.data?.customerMe ?? null;
}

export const restoreCustomerSession = createAsyncThunk<
  CustomerAccount | null, void, { extra: ApolloClient; state: { auth: AuthState } }
>("auth/restoreCustomerSession", async (_, { extra: client }) => {
  const customer = await fetchCustomer(client);
  if (customer) return customer;
  const refreshed = await client.mutate<{ customerRefresh: boolean }>({ mutation: CUSTOMER_REFRESH });
  return refreshed.data?.customerRefresh ? fetchCustomer(client) : null;
}, {
  condition: (_, { getState }) => {
    const auth = getState().auth;
    return auth.status === "loading" && !auth.pendingRequest;
  },
});

function resolveSession(state: AuthState, customer: CustomerAccount | null, error = "") {
  state.customer = customer;
  state.status = customer ? "authenticated" : "guest";
  state.error = error;
  state.pendingRequest = null;
}

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    sessionResolved(state, action: PayloadAction<CustomerAccount | null>) {
      resolveSession(state, action.payload);
    },
  },
  extraReducers: (builder) => {
    builder.addCase(restoreCustomerSession.pending, (state, action) => {
      state.pendingRequest = action.meta.requestId;
    });
    builder.addCase(restoreCustomerSession.fulfilled, (state, action) => {
      if (state.pendingRequest === action.meta.requestId) resolveSession(state, action.payload);
    });
    builder.addCase(restoreCustomerSession.rejected, (state, action) => {
      if (state.pendingRequest === action.meta.requestId) {
        resolveSession(state, null, action.error.message ?? "Could not load your account.");
      }
    });
  },
});

export const { sessionResolved } = authSlice.actions;
export default authSlice.reducer;
