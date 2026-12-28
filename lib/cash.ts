import { CashMovement, Order } from "@/types";

export function toArgentinaDayKey(isoString: string): string {
    const date = new Date(isoString);
    if (isNaN(date.getTime())) return "";
    const parts = new Intl.DateTimeFormat("en-CA", {
        timeZone: "America/Argentina/Buenos_Aires",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
    }).formatToParts(date);
    const y = parts.find((p) => p.type === "year")?.value || "";
    const m = parts.find((p) => p.type === "month")?.value || "";
    const d = parts.find((p) => p.type === "day")?.value || "";
    return `${y}-${m}-${d}`;
}

export function isExpenseType(type: CashMovement["type"]): boolean {
    return (
        type === "SUPPLIER_PAYMENT" ||
        type === "PERSONAL_EXPENSE" ||
        type === "OTHER_EXPENSE"
    );
}

/**
 * Devuelve el impacto con signo de un movimiento sobre su caja (Efectivo o Digital).
 */
export function getMovementSignedAmount(m: CashMovement): number {
    const amt = Number(m.amount) || 0;
    if (isExpenseType(m.type)) {
        return -Math.abs(amt);
    }
    if (m.type === "MP_YIELD") {
        return Math.abs(amt);
    }
    // ADJUSTMENT puede ser positivo o negativo
    return amt;
}

export function computeCashBalances(orders: Order[], movements: CashMovement[]) {
    const todayKey = toArgentinaDayKey(new Date().toISOString());
    const validOrders = orders.filter((o) => o.status !== "CANCELLED");

    let cashSalesTotal = 0;
    let digitalSalesTotal = 0;
    let todayCashSales = 0;
    let todayDigitalSales = 0;

    for (const o of validOrders) {
        const hasSplit = o.paidCash !== undefined || o.paidDigital !== undefined;
        const cashAmt = hasSplit
            ? Number(o.paidCash) || 0
            : o.paymentMethod === "DIGITAL"
            ? 0
            : Number(o.total) || 0;
        const digitalAmt = hasSplit
            ? Number(o.paidDigital) || 0
            : o.paymentMethod === "DIGITAL"
            ? Number(o.total) || 0
            : 0;

        const isToday = toArgentinaDayKey(o.createdAt) === todayKey;

        cashSalesTotal += cashAmt;
        digitalSalesTotal += digitalAmt;
        if (isToday) {
            todayCashSales += cashAmt;
            todayDigitalSales += digitalAmt;
        }
    }

    let cashMovementsNet = 0;
    let digitalMovementsNet = 0;
    let todayCashExpenses = 0;
    let todayDigitalExpenses = 0;
    let todayMpYield = 0;

    for (const m of movements) {
        const signed = getMovementSignedAmount(m);
        const isToday = toArgentinaDayKey(m.date) === todayKey;

        if (m.paymentMethod === "DIGITAL") {
            digitalMovementsNet += signed;
            if (isToday && isExpenseType(m.type)) {
                todayDigitalExpenses += Math.abs(Number(m.amount) || 0);
            }
            if (isToday && m.type === "MP_YIELD") {
                todayMpYield += Math.abs(Number(m.amount) || 0);
            }
        } else {
            cashMovementsNet += signed;
            if (isToday && isExpenseType(m.type)) {
                todayCashExpenses += Math.abs(Number(m.amount) || 0);
            }
        }
    }

    const cashBalance = cashSalesTotal + cashMovementsNet;
    const digitalBalance = digitalSalesTotal + digitalMovementsNet;

    return {
        todayKey,
        cashBalance,
        digitalBalance,
        totalBalance: cashBalance + digitalBalance,
        todayCashSales,
        todayDigitalSales,
        todayCashExpenses,
        todayDigitalExpenses,
        todayMpYield,
    };
}
