type GraphQLErrorShape = {
    message?: string;
    errors?: GraphQLErrorShape[];
    graphQLErrors?: GraphQLErrorShape[];
    networkError?: GraphQLErrorShape;
    cause?: unknown;
    response?: {
        message?: string;
        errors?: GraphQLErrorShape[];
    };
};

export function getGraphQLError(error: unknown): string {
    if (!error) return "Something went wrong";

    if (error instanceof Error) {
        const nested = error as Error & GraphQLErrorShape;

        if (nested.graphQLErrors?.length) {
            return nested.graphQLErrors[0].message ?? nested.message;
        }

        if (nested.errors?.length) {
            return nested.errors[0].message ?? nested.message;
        }

        if (nested.response?.errors?.length) {
            return (
                nested.response.errors[0].message ??
                nested.response.message ??
                nested.message
            );
        }

        if (nested.response?.message) {
            return nested.response.message;
        }

        if (nested.networkError) {
            return getGraphQLError(nested.networkError);
        }

        if (nested.cause) {
            return getGraphQLError(nested.cause);
        }

        return nested.message;
    }

    if (typeof error === "object" && error !== null) {
        const err = error as GraphQLErrorShape;

        if (err.graphQLErrors?.length) {
            return err.graphQLErrors[0].message ?? "Something went wrong";
        }

        if (err.errors?.length) {
            return err.errors[0].message ?? "Something went wrong";
        }

        if (err.response?.errors?.length) {
            return (
                err.response.errors[0].message ??
                err.response.message ??
                "Something went wrong"
            );
        }

        if (err.response?.message) {
            return err.response.message;
        }

        if (err.networkError) {
            return getGraphQLError(err.networkError);
        }

        if (err.cause) {
            return getGraphQLError(err.cause);
        }

        if (err.message) {
            return err.message;
        }
    }

    if (typeof error === "string") {
        return error;
    }

    return "Something went wrong";
}