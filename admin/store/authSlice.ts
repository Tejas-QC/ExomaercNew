import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import { gql } from "@apollo/client";
import client from "@/lib/apolloClient";

export interface Admin {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
    profileImage: string;
    isActive: boolean;
    isSuperAdmin: boolean;
    permissions: string[];
}

export interface AuthState {
    user: Admin | null;
    status: "idle" | "loading" | "authenticated" | "unauthenticated";
    error: string | null;
}

const initialState: AuthState = {
    user: null,
    status: "loading",
    error: null,
};

const ADMIN_LOGIN = gql`
  mutation AdminLogin($email: String!, $password: String!) {
    adminLogin(email: $email, password: $password) {
      success
      message
      admin {
        id
        firstName
        lastName
        email
        profileImage
        isActive
        isSuperAdmin
        permissions
      }
    }
  }
`;

const ADMIN_REFRESH = gql`
  mutation AdminRefreshToken {
    adminRefreshToken {
      success
      message
      admin {
        id
        firstName
        lastName
        email
        profileImage
        isActive
        isSuperAdmin
        permissions
      }
    }
  }
`;

const ADMIN_LOGOUT = gql`
  mutation AdminLogout {
    adminLogout
  }
`;

interface LoginPayload {
    email: string;
    password: string;
}

interface LoginResponse {
    adminLogin: {
        success: boolean;
        message: string;
        admin: Admin;
    };
}

interface RefreshResponse {
    adminRefreshToken: {
        success: boolean;
        message: string;
        admin: Admin;
    };
}

export const loginUser = createAsyncThunk<
    Admin,
    LoginPayload,
    { rejectValue: string }
>("auth/loginUser", async (payload, { rejectWithValue }) => {
    try {
        const { data } = await client.mutate<LoginResponse>({
            mutation: ADMIN_LOGIN,
            variables: payload,
            fetchPolicy: "no-cache",
            context: { skipAuthRefresh: true },
        });

        if (!data?.adminLogin.success) {
            return rejectWithValue(data?.adminLogin.message ?? "Login failed");
        }

        return data.adminLogin.admin;
    } catch (err) {
        return rejectWithValue(
            err instanceof Error ? err.message : "Login failed"
        );
    }
});

export const refreshToken = createAsyncThunk<
    Admin,
    void,
    { rejectValue: string }
>("auth/refreshToken", async (_, { rejectWithValue }) => {
    try {
        const { data } = await client.mutate<RefreshResponse>({
            mutation: ADMIN_REFRESH,
            fetchPolicy: "no-cache",
            context: { skipAuthRefresh: true },
        });

        if (!data?.adminRefreshToken.success) {
            return rejectWithValue(
                data?.adminRefreshToken.message ?? "Session expired"
            );
        }

        return data.adminRefreshToken.admin;
    } catch {
        return rejectWithValue("Session expired");
    }
});

export const logoutUser = createAsyncThunk<
    boolean,
    void,
    { rejectValue: string }
>("auth/logoutUser", async (_, { rejectWithValue }) => {
    try {
        await client.mutate({
            mutation: ADMIN_LOGOUT,
            fetchPolicy: "no-cache",
            context: { skipAuthRefresh: true },
        });

        await client.clearStore();
        return true;
    } catch (err) {
        await client.clearStore();

        return rejectWithValue(
            err instanceof Error ? err.message : "Logout failed"
        );
    }
});


const authSlice = createSlice({
    name: "auth",
    initialState,
    reducers: {
        clearError(state) {
            state.error = null;
        },
        setUser(state, action) {
            state.user = action.payload;
        },
    },
    extraReducers: (builder) => {
        builder
            // Login
            .addCase(loginUser.pending, (state) => {
                state.status = "loading";
                state.error = null;
                state.user = null;
            })
            .addCase(loginUser.fulfilled, (state, action) => {
                state.user = action.payload;
                state.status = "authenticated";
                state.error = null;
            })
            .addCase(loginUser.rejected, (state, action) => {
                state.user = null;
                state.status = "unauthenticated";
                state.error = action.payload ?? "Login failed";
            })

            // Refresh
            .addCase(refreshToken.pending, (state) => {
                state.status = "loading";
            })
            .addCase(refreshToken.fulfilled, (state, action) => {
                state.user = action.payload;
                state.status = "authenticated";
                state.error = null;
            })
            .addCase(refreshToken.rejected, (state, action) => {
                state.user = null;
                state.status = "unauthenticated";
                state.error = action.payload ?? "Session expired";
            })

            // Update Profile


            // Logout
            .addCase(logoutUser.fulfilled, (state) => {
                state.user = null;
                state.status = "unauthenticated";
                state.error = null;
            })
            .addCase(logoutUser.rejected, (state) => {
                state.user = null;
                state.status = "unauthenticated";
            })
    },
});

export const { clearError, setUser } = authSlice.actions;

export default authSlice.reducer;