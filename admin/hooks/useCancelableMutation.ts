import { DocumentNode, type DefaultContext, type OperationVariables } from "@apollo/client";
import {
    useMutation,
    type MutationHookOptions,
    type MutationFunctionOptions,
    type MutationTuple,
} from "@apollo/client/react";
import { useEffect, useRef } from "react";

export function useCancelableMutation<
    TData = unknown,
    TVariables extends OperationVariables = OperationVariables
>(
    mutation: DocumentNode,
    options?: MutationHookOptions<TData, TVariables>
): MutationTuple<TData, TVariables> {
    const controllerRef = useRef<AbortController | null>(null);

    const [mutate, result] = useMutation<TData, TVariables>(
        mutation,
        options
    );

    const cancelableMutate = ((...args: Parameters<typeof mutate>) => {
        const [mutateOptions] = args;
        controllerRef.current?.abort();

        const controller = new AbortController();
        controllerRef.current = controller;

        const context = mutateOptions?.context;

        const cancelableContext = (hookContext: DefaultContext | undefined) => {
            const resolvedContext =
                typeof context === "function" ? context(hookContext) : context;

            return {
                ...resolvedContext,
                fetchOptions: {
                    ...resolvedContext?.fetchOptions,
                    signal: controller.signal,
                },
            };
        };

        const executeMutation = mutate as unknown as (
            options: MutationFunctionOptions<TData, TVariables>,
        ) => ReturnType<typeof mutate>;

        return executeMutation({
            ...mutateOptions,
            context: cancelableContext,
        });
    }) as typeof mutate;

    useEffect(() => {
        return () => controllerRef.current?.abort();
    }, []);

    return [cancelableMutate as typeof mutate, result];
}
