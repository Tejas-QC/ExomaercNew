export function formatMoney(value: string | number, currency: string) {
    return new Intl.NumberFormat("en-US", { style: "currency", currency }).format(Number(value));
}

export function currencySymbol(currency: string) {
    return new Intl.NumberFormat("en-US", { style: "currency", currency })
        .formatToParts(0).find((part) => part.type === "currency")?.value ?? currency;
}
