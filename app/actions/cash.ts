"use server";

import { db } from "@/lib/db";
import { CashMovement, CashMovementType, PaymentMethod } from "@/types";
import { computeCashBalances } from "@/lib/cash";
import { revalidatePath } from "next/cache";

export async function addCashMovementAction(formData: FormData) {
    try {
        const type = (formData.get("type") as CashMovementType) || "OTHER_EXPENSE";
        const paymentMethod: PaymentMethod =
            (formData.get("paymentMethod") as string) === "DIGITAL"
                ? "DIGITAL"
                : (formData.get("paymentMethod") as string) === "COMBINED"
                ? "COMBINED"
                : "CASH";
        const rawAmount = parseFloat(formData.get("amount") as string);
        const amountCash = Math.abs(parseFloat(formData.get("amountCash") as string) || 0);
        const amountDigital = Math.abs(parseFloat(formData.get("amountDigital") as string) || 0);
        const description = (formData.get("description") as string)?.trim() || "";
        const supplier = (formData.get("supplier") as string)?.trim() || "";
        const invoiceNumber = (formData.get("invoiceNumber") as string)?.trim() || "";
        const invoiceUrl = (formData.get("invoiceUrl") as string)?.trim() || "";

        const defaultDesc =
            type === "SUPPLIER_PAYMENT"
                ? `Pago a proveedor${supplier ? `: ${supplier}` : ""}`
                : type === "PERSONAL_EXPENSE"
                ? "Gasto personal"
                : type === "MP_YIELD"
                ? "Rendimiento diario Mercado Pago"
                : type === "ADJUSTMENT"
                ? "Ajuste / Saldo inicial de caja"
                : "Otro gasto";

        const baseDesc = description || defaultDesc;
        const nowIso = new Date().toISOString();

        if (paymentMethod === "COMBINED" && type !== "MP_YIELD") {
            if (amountCash <= 0 && amountDigital <= 0) {
                return { success: false, error: "Ingresá el monto en Efectivo y/o Digital." };
            }

            const created: CashMovement[] = [];
            if (amountCash > 0) {
                const mCash: CashMovement = {
                    id: crypto.randomUUID(),
                    date: nowIso,
                    type,
                    paymentMethod: "CASH",
                    amount: amountCash,
                    description: amountDigital > 0 ? `${baseDesc} (parte Efectivo)` : baseDesc,
                    supplier,
                    invoiceNumber,
                    invoiceUrl,
                };
                await db.addCashMovement(mCash);
                created.push(mCash);
            }
            if (amountDigital > 0) {
                const mDigital: CashMovement = {
                    id: crypto.randomUUID(),
                    date: nowIso,
                    type,
                    paymentMethod: "DIGITAL",
                    amount: amountDigital,
                    description: amountCash > 0 ? `${baseDesc} (parte Digital)` : baseDesc,
                    supplier,
                    invoiceNumber,
                    invoiceUrl,
                };
                await db.addCashMovement(mDigital);
                created.push(mDigital);
            }

            revalidatePath("/admin/caja");
            revalidatePath("/admin");
            return { success: true, movements: created };
        }

        if (isNaN(rawAmount) || rawAmount === 0) {
            return { success: false, error: "Ingresá un monto válido distinto de 0." };
        }

        const amount = type === "ADJUSTMENT" ? rawAmount : Math.abs(rawAmount);

        const movement: CashMovement = {
            id: crypto.randomUUID(),
            date: nowIso,
            type,
            paymentMethod: type === "MP_YIELD" ? "DIGITAL" : paymentMethod,
            amount,
            description: baseDesc,
            supplier,
            invoiceNumber,
            invoiceUrl,
        };

        await db.addCashMovement(movement);

        revalidatePath("/admin/caja");
        revalidatePath("/admin");

        return { success: true, movement, movements: [movement] };
    } catch (error: any) {
        console.error("Error adding cash movement:", error);
        return {
            success: false,
            error: error?.message || "No se pudo registrar el movimiento.",
        };
    }
}

export async function syncMpBalanceAction(realCurrentMpBalance: number) {
    try {
        if (isNaN(realCurrentMpBalance)) {
            return { success: false, error: "Ingresá un saldo válido de Mercado Pago." };
        }

        const [orders, movements] = await Promise.all([
            db.getOrders(),
            db.getCashMovements(),
        ]);

        const { digitalBalance } = computeCashBalances(orders, movements);
        const diff = Number((realCurrentMpBalance - digitalBalance).toFixed(2));

        if (Math.abs(diff) < 0.01) {
            return { success: true, noChange: true, message: "Tu caja digital ya coincide exacto con Mercado Pago." };
        }

        const movement: CashMovement = {
            id: crypto.randomUUID(),
            date: new Date().toISOString(),
            type: diff > 0 ? "MP_YIELD" : "ADJUSTMENT",
            paymentMethod: "DIGITAL",
            amount: diff,
            description:
                diff > 0
                    ? `Rendimiento / ajuste MP (Saldo real: $${realCurrentMpBalance.toLocaleString("es-AR")})`
                    : `Ajuste saldo MP (Saldo real: $${realCurrentMpBalance.toLocaleString("es-AR")})`,
            supplier: "",
            invoiceNumber: "",
            invoiceUrl: "",
        };

        await db.addCashMovement(movement);

        revalidatePath("/admin/caja");
        revalidatePath("/admin");

        return { success: true, movement, diff };
    } catch (error: any) {
        console.error("Error syncing MP balance:", error);
        return {
            success: false,
            error: error?.message || "No se pudo actualizar el saldo de Mercado Pago.",
        };
    }
}

export async function deleteCashMovementAction(id: string) {
    try {
        await db.deleteCashMovement(id);
        revalidatePath("/admin/caja");
        revalidatePath("/admin");
        return { success: true };
    } catch (error: any) {
        console.error("Error deleting cash movement:", error);
        return {
            success: false,
            error: error?.message || "No se pudo eliminar el movimiento.",
        };
    }
}
