export const setCookie = (name: string, value: string, maxAgeSeconds: number): void => {
    document.cookie = `${name}=${value}; path=/; max-age=${maxAgeSeconds}; SameSite=Lax`;
};

export const getCookie = (name: string): string | null => {
    if (typeof document === "undefined") return null;
    return (
        document.cookie.split("; ").find((row) => row.startsWith(name + "="))?.split("=")[1] ?? null
    );
};

export const getInitials = (name?: string | null): string => {
    if (!name) return "";

    const parts = name.trim().split(" ");
    const first = parts[0]?.charAt(0) || "";
    const second = parts[1]?.charAt(0) || "";

    return (first + second).toUpperCase();
};

export const formatDateTime = (dateString?: string | null): string => {
    if (!dateString) return "--";

    const date = new Date(dateString);

    if (isNaN(date.getTime())) return "--";

    return date.toLocaleString("en-US", {
        hour: "numeric",
        minute: "2-digit",
        year: "numeric",
        month: "short",
        day: "numeric",
        hour12: true,
    });
};

export const formatDate = (dateString?: string | null): string => {
    if (!dateString) return "--";

    const date = new Date(dateString);

    if (isNaN(date.getTime())) return "--";

    return date.toLocaleDateString("en-US", {
        day: "2-digit",
        month: "short",
        year: "numeric",
    });
};

export const toInputDate = (dateString?: string | null): string => {
    if (!dateString) return "";

    const date = new Date(dateString);

    if (isNaN(date.getTime())) return "";

    return date.toISOString().split("T")[0];
};

export const formatPrice = (price?: number | string | null): string => {
    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    }).format(Number(price ?? 0));
};

export const formatPriceNoZero = (price?: number | string | null): string => {
    const value = Number(price);

    if (!price || isNaN(value) || value === 0) {
        return "-";
    }

    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    }).format(value);
};

export const formatQuestionType = (type?: string): string => {
    if (!type) return "";

    return type
        .toLowerCase()
        .replace(/_/g, " ")
        .replace(/\b\w/g, (char) => char.toUpperCase());
};

export const formatPhoneCode = (phonecode: string) => {
    const code = String(phonecode ?? "").trim();

    if (!code) return "";

    return code.startsWith("+") ? code : `+${code}`;
};