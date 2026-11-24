"use client";

import {
    useEffect,
    useRef,
    useState,
    type ReactNode,
} from "react";
import {
    ColumnDef,
    flexRender,
    getCoreRowModel,
    useReactTable,
} from "@tanstack/react-table";
import { ArrowUpDown, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import DataTableSkeleton from "../Skeletons/DataTableSkeleton";
import { getGraphQLError } from "@/utils/graphqlError";

export interface PaginationState {
    pageIndex: number;
    pageSize: number;
}

export interface SortingState {
    orderBy: string;
    orderDirection: "asc" | "desc";
}

interface DataTableProps<TData> {
    columns: ColumnDef<TData, unknown>[];
    data: TData[];
    isLoading?: boolean;
    isError?: Error | null;
    noResultsText: string;
    pagination?: PaginationState;
    hasNextPage?: boolean;
    onSearchChange?: (value: string) => void;
    onPaginationChange?: (
        pagination: PaginationState
    ) => void;
    SearchOption?: boolean;
    searchPlaceholder?: string;
    toolbar?: ReactNode;
    compact?: boolean;
    sorting?: SortingState;
    onSortingChange?: (
        updater: (
            prev?: SortingState
        ) => SortingState
    ) => void;
    hidePagination?: boolean;
    hidePerPageCount?: boolean;
    getRowClassName?: (row: TData) => string;
}

export default function DataTable<TData>({
    columns,
    data,
    isLoading = false,
    isError,
    noResultsText,
    pagination,
    hasNextPage,
    onSearchChange,
    onPaginationChange,
    SearchOption = false,
    searchPlaceholder = "Search...",
    toolbar,
    compact = false,
    sorting,
    onSortingChange,
    hidePagination = false,
    hidePerPageCount = false,
    getRowClassName,
}: DataTableProps<TData>) {

    const [globalFilter, setGlobalFilter] = useState("");

    const debounceTimeout = useRef<NodeJS.Timeout | null>(null);

    useEffect(() => {
        if (debounceTimeout.current) {
            clearTimeout(debounceTimeout.current);
        }

        debounceTimeout.current = setTimeout(() => {
            onSearchChange?.(globalFilter);
        }, 800);

        return () => {
            if (debounceTimeout.current) {
                clearTimeout(debounceTimeout.current);
            }
        };
    }, [globalFilter, onSearchChange]);

    const table = useReactTable({
        data,
        columns,
        getCoreRowModel: getCoreRowModel(),
    });

    const hideTopBar = !SearchOption && hidePerPageCount && !toolbar;

    return (
        <>
            {isLoading ? (
                <DataTableSkeleton />
            ) : isError ? (
                <div className="w-full rounded-lg border bg-red-100 p-4 text-red-600">
                    <p>
                        {getGraphQLError(isError) ?? "Something went wrong"}
                    </p>
                </div>
            ) : (
                <div className={compact ? "w-full rounded-xl border border-slate-200 bg-white shadow-sm" : "w-full rounded-lg border bg-white shadow-sm"}>
                    {!hideTopBar && (
                        <div className={compact ? "flex flex-wrap items-end justify-between gap-3 border-b p-3" : "flex flex-col gap-3 border-b p-4"}>
                            {toolbar}
                            <div className="flex flex-wrap items-center justify-between gap-3">
                                {SearchOption ? (
                                    <div className={compact ? "relative w-64 max-w-full" : "relative w-full max-w-lg"}>
                                        <Search className="absolute left-2 top-2.5 h-4 w-4 text-accent" />
                                        <Input
                                            placeholder={searchPlaceholder}
                                            aria-label={searchPlaceholder}
                                            value={globalFilter}
                                            onChange={(e) => setGlobalFilter(e.target.value)}
                                            className={compact ? "h-9 rounded-md bg-white pl-8" : "pl-8 bg-[#eef1f5]"}
                                        />
                                    </div>
                                ) : (
                                    <div />
                                )}

                                {!hidePerPageCount && pagination && onPaginationChange && (
                                    <div className="flex items-center gap-2">
                                        <span className="text-sm text-gray-500">
                                            Show
                                        </span>

                                        <Select
                                            value={String(pagination.pageSize)}
                                            onValueChange={(value) =>
                                                onPaginationChange({
                                                    ...pagination,
                                                    pageSize: Number(value),
                                                })
                                            }
                                        >
                                            <SelectTrigger className="h-8 w-fit">
                                                <SelectValue />
                                            </SelectTrigger>

                                            <SelectContent>
                                                {[10, 25, 50, 100].map(
                                                    (size) => (
                                                        <SelectItem key={size} value={String(size)}>
                                                            {size}
                                                        </SelectItem>
                                                    )
                                                )}
                                            </SelectContent>
                                        </Select>

                                        <span className="text-sm text-gray-500">
                                            records
                                        </span>
                                    </div>
                                )}
                            </div>
                        </div>
                    )}
                    <div className="relative w-full">
                        <div className="custom-scrollbar w-full overflow-x-auto">
                            <Table className="min-w-max">
                                <TableHeader>
                                    {table.getHeaderGroups().map((headerGroup) => (
                                        <TableRow key={headerGroup.id}>
                                            {headerGroup.headers.map(
                                                (header) => {
                                                    const isSortable = !!header.column.columnDef.enableSorting;

                                                    return (
                                                        <TableHead
                                                            key={header.id}
                                                            className="min-w-17.5 whitespace-nowrap"
                                                        >
                                                            <div className={`flex items-center ${isSortable ? "cursor-pointer" : ""}`}
                                                                onClick={() => {
                                                                    if (!isSortable) return;

                                                                    const column = header.column.id;

                                                                    onSortingChange?.((prev) => ({
                                                                        orderBy: column,
                                                                        orderDirection: prev?.orderBy === column && prev?.orderDirection === "asc" ? "desc" : "asc",
                                                                    })
                                                                    );
                                                                }}
                                                            >
                                                                {flexRender(header.column.columnDef.header,
                                                                    header.getContext()
                                                                )}

                                                                {isSortable && (
                                                                    <span className="ml-2">
                                                                        {sorting?.orderBy === header.column.id ? (
                                                                            sorting.orderDirection === "asc" ? ("↑") : ("↓")
                                                                        ) : (
                                                                            <ArrowUpDown className="h-3 w-3" />
                                                                        )}
                                                                    </span>
                                                                )}
                                                            </div>
                                                        </TableHead>
                                                    );
                                                }
                                            )}
                                        </TableRow>
                                    ))}
                                </TableHeader>

                                <TableBody>
                                    {table.getRowModel().rows.length ? (
                                        table.getRowModel().rows.map((row) => (
                                            <TableRow key={row.id} className={getRowClassName?.(row.original)}>
                                                {row.getVisibleCells().map((cell) => (
                                                    <TableCell
                                                        key={cell.id}
                                                        className="min-w-17.5 whitespace-nowrap"
                                                    >
                                                        {flexRender(cell.column.columnDef.cell,
                                                            cell.getContext()
                                                        )}
                                                    </TableCell>
                                                ))}
                                            </TableRow>
                                        ))
                                    ) : (
                                        <TableRow>
                                            <TableCell
                                                colSpan={columns.length}
                                                className="h-24 text-center"
                                            >
                                                {noResultsText}
                                            </TableCell>
                                        </TableRow>
                                    )}
                                </TableBody>
                            </Table>
                        </div>
                    </div>
                    {!hidePagination && pagination && onPaginationChange && (
                        <div className="flex flex-col sm:flex-row justify-between items-center gap-3 p-3 bg-[#F6F7F9] border-t text-sm rounded-b-md">
                            <div>
                                {/* {totalCount > 0 ? (
                                    <>
                                        Showing{" "}
                                        {pagination.pageIndex * pagination.pageSize + 1}{" "}
                                        to{" "}
                                        {Math.min(
                                            (pagination.pageIndex + 1) *
                                            pagination.pageSize,
                                            totalCount
                                        )}{" "}
                                        of {totalCount}{" "}
                                        entries
                                    </>
                                ) : (
                                    "No entries"
                                )} */}
                            </div>

                            <div className="flex items-center gap-2">
                                <Button
                                    size="sm"
                                    disabled={pagination.pageIndex === 0}
                                    onClick={() =>
                                        onPaginationChange({
                                            ...pagination,
                                            pageIndex:
                                                pagination.pageIndex - 1,
                                        })
                                    }
                                >
                                    Previous
                                </Button>

                                <span>
                                    Page {pagination.pageIndex + 1}
                                </span>

                                <Button
                                    size="sm"
                                    disabled={!hasNextPage}
                                    onClick={() =>
                                        onPaginationChange({
                                            ...pagination,
                                            pageIndex: pagination.pageIndex + 1,
                                        })
                                    }
                                >
                                    Next
                                </Button>
                            </div>
                        </div>
                    )}
                </div>
            )}
        </>
    )
};