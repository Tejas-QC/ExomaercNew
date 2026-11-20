import {
    DocumentNode,
    type DefaultContext,
    type OperationVariables,
} from "@apollo/client";
import {
    useQuery,
    type QueryHookOptions,
    type QueryResult,
} from "@apollo/client/react";
import { useEffect, useRef, useState } from "react";

export function useCancelableQuery<
    TData = unknown,
    TVariables extends OperationVariables = OperationVariables,
>(
    query: DocumentNode,
    options?: QueryHookOptions<TData, TVariables>,
): QueryResult<TData, TVariables> {
    const [controller] = useState(() => new AbortController());
    const abortTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    const cancelableContext: DefaultContext = {
        ...options?.context,
        fetchOptions: {
            ...options?.context?.fetchOptions,
            signal: controller.signal,
        },
    };

    const executeQuery = useQuery as unknown as (
        query: DocumentNode,
        options?: QueryHookOptions<TData, TVariables>,
    ) => QueryResult<TData, TVariables>;

    const result = executeQuery(
        query,
        {
            ...options,
            context: cancelableContext,
        } as QueryHookOptions<TData, TVariables>,
    );

    useEffect(() => {
        if (abortTimeoutRef.current !== null) {
            clearTimeout(abortTimeoutRef.current);
            abortTimeoutRef.current = null;
        }

        return () => {
            // In development, Strict Mode immediately cleans up and re-runs
            // effects. Delaying the abort keeps that replay from poisoning the
            // controller used by the second effect run.
            abortTimeoutRef.current = setTimeout(() => {
                controller.abort();
                abortTimeoutRef.current = null;
            }, 0);
        };
    }, [controller]);

    return result;
}
