"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { Pencil, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import TooltipWithContent from "@/components/CommonComps/TooltipWithContent";

interface TableActionsProps {
    editHref?: string;
    onEdit?: () => void;
    onDelete?: () => void;
    showEdit?: boolean;
    showDelete?: boolean;
    disabled?: boolean;
    children?: ReactNode;
}

export default function TableActions({
    editHref,
    onEdit,
    onDelete,
    showEdit = true,
    showDelete = true,
    disabled = false,
    children,
}: TableActionsProps) {

    return (
        <div className="flex items-center gap-2">
            {showEdit && (
                <TooltipWithContent content="Edit">
                    {editHref ? (
                        <Button
                            nativeButton={false}
                            render={<Link href={editHref} />}
                            variant="outline"
                            size="icon"
                            className="size-8"
                        >
                            <Pencil className="h-4 w-4" />
                            <span className="sr-only">Edit</span>
                        </Button>
                    ) : (
                        <Button
                            variant="outline"
                            size="icon"
                            className="size-8"
                            onClick={onEdit}
                            disabled={disabled}
                        >
                            <Pencil className="h-4 w-4" />
                            <span className="sr-only">Edit</span>
                        </Button>
                    )}
                </TooltipWithContent>
            )}

            {showDelete && onDelete && (
                <TooltipWithContent content="Delete">
                    <Button
                        variant="destructive"
                        size="icon"
                        className="size-8.5"
                        onClick={onDelete}
                        disabled={disabled}
                    >
                        <Trash2 className="h-4 w-4" />
                        <span className="sr-only">Delete</span>
                    </Button>
                </TooltipWithContent>
            )}
            {children}
        </div>
    );
}