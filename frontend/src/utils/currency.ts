
export function formatCurrency(
    amount: number | string
): string {

    return new Intl.NumberFormat("en-BD", {
        style: "currency",
        currency: "BDT",
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    }).format(Number(amount));
}
