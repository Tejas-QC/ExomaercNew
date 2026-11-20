import { useCallback, useState } from "react";

interface PageInfo {
    hasNextPage?: boolean;
    endCursor?: number | null;
}

export function useCursorPagination(defaultPageSize = 10) {
    const [pagination, setPagination] = useState({
        pageIndex: 0,
        pageSize: defaultPageSize,
    });

    const [cursors, setCursors] = useState<(number | null)[]>([null]);

    const resetPagination = useCallback(() => {
        setPagination((prev) => ({ ...prev, pageIndex: 0 }));
        setCursors([null]);
    }, []);

    const handlePaginationChange = (
        nextPagination: typeof pagination,
        pageInfo?: PageInfo
    ) => {
        const endCursor = pageInfo?.endCursor;

        if (nextPagination.pageSize !== pagination.pageSize) {
            setPagination({ ...nextPagination, pageIndex: 0 });
            setCursors([null]);
            return;
        }

        if (
            nextPagination.pageIndex > pagination.pageIndex &&
            pageInfo?.hasNextPage &&
            endCursor != null
        ) {
            setCursors((prev) => {
                const next = [...prev];
                next[nextPagination.pageIndex] = endCursor;
                return next;
            });
        }

        setPagination(nextPagination);
    };

    return {
        pagination,
        cursors,
        resetPagination,
        handlePaginationChange,
    };
}