import { ReactNode } from "react";
import {
    Tooltip,
    TooltipContent,
    TooltipProvider,
    TooltipTrigger,
} from "@/components/ui/tooltip";

interface TooltipWithContentProps {
    children: ReactNode;
    content: ReactNode;
    side?: "top" | "right" | "bottom" | "left";
    align?: "start" | "center" | "end";
}

export default function TooltipWithContent({
    children,
    content,
    side = "top",
    align = "center",
}: TooltipWithContentProps) {
    return (
        <TooltipProvider>
            <Tooltip>
                <TooltipTrigger>
                    {children}
                </TooltipTrigger>

                <TooltipContent side={side} align={align}>
                    {content}
                </TooltipContent>
            </Tooltip>
        </TooltipProvider>
    );
}