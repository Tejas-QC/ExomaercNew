type ToastVariant = "success" | "error" | "warning" | "info";

type ToastStyle = {
    style: {
        background: string;
        color: string;
        border: string;
    };
};

export const toastStyles: Record<ToastVariant, ToastStyle> = {
    success: {
        style: {
            background: "#ecfdf5",
            color: "#065f46",
            border: "1px solid #a7f3d0",
        },
    },
    error: {
        style: {
            background: "#fef2f2",
            color: "#991b1b",
            border: "1px solid #fecaca",
        },
    },
    warning: {
        style: {
            background: "#fffbeb",
            color: "#92400e",
            border: "1px solid #fde68a",
        },
    },
    info: {
        style: {
            background: "#eff6ff",
            color: "#1e3a8a",
            border: "1px solid #bfdbfe",
        },
    },
};