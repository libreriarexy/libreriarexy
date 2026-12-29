"use server";

import { db } from "@/lib/db";
import { OrderItem, PaymentMethod } from "@/types";
import { calculatePrintRateCost } from "@/lib/printing";
import { revalidatePath } from "next/cache";
import { randomUUID } from "crypto";
import { sendEmail } from "@/lib/email";

export async function createOrder(
    items: OrderItem[],
    total: number,
    userId: string,
    userEmail: string,
    options?: {
        skipStockCheck?: boolean;
        skipStockDeduction?: boolean;
        paymentMethod?: PaymentMethod;
        customerName?: string;
        paidCash?: number;
        paidDigital?: number;
    }
) {
    try {
        const skipStockCheck = options?.skipStockCheck ?? false;
        const skipStockDeduction = options?.skipStockDeduction ?? false;
        const rawMethod = options?.paymentMethod;
        const paymentMethod: PaymentMethod =
            rawMethod === "DIGITAL" ? "DIGITAL" : rawMethod === "COMBINED" ? "COMBINED" : "CASH";
        const customerName = options?.customerName?.trim() || "";
        const paidCash =
            options?.paidCash !== undefined
                ? Math.max(0, Number(options.paidCash) || 0)
                : paymentMethod === "DIGITAL"
                ? 0
                : total;
        const paidDigital =
            options?.paidDigital !== undefined
                ? Math.max(0, Number(options.paidDigital) || 0)
                : paymentMethod === "DIGITAL"
                ? total
                : 0;

        // 1. Validate Stock and Calculate Real Cost & Profit
        let totalCost = 0;
        const itemsWithCost: OrderItem[] = [];
        const hasPrintItems = items.some(i => i.productId.startsWith("PRINT:"));
        const [printSupplies, printRates] = hasPrintItems
            ? await Promise.all([db.getPrintSupplies(), db.getPrintRates()])
            : [[], []];

        const stockDeductions: { productId: string; delta: number }[] = [];

        for (const item of items) {
            if (item.productId.startsWith("PRINT:")) {
                const rateId = item.productId.replace("PRINT:", "");
                const rate = printRates.find(r => r.id === rateId);
                const cost = rate
                    ? calculatePrintRateCost(rate, printSupplies).totalCost
                    : (item.costAtPurchase || 0);

                totalCost += cost * item.quantity;

                itemsWithCost.push({
                    ...item,
                    costAtPurchase: Number(cost.toFixed(2))
                });

                // Si la hoja usada en la impresión tiene producto por hoja vinculado, descontamos esas hojas
                if (rate) {
                    const paper = printSupplies.find(s => s.id === rate.paperSupplyId);
                    if (paper?.unitProductId && paper.unitProductId !== "__AUTO_CREATE__") {
                        stockDeductions.push({
                            productId: paper.unitProductId,
                            delta: -item.quantity
                        });
                    }
                }
                continue;
            }

            const product = await db.getProduct(item.productId);
            if (!product) {
                return { success: false, error: `Producto no encontrado: ${item.productName}` };
            }
            if (!skipStockCheck && product.stock < item.quantity) {
                return { success: false, error: `Stock insuficiente para ${item.productName}` };
            }

            totalCost += product.cost * item.quantity;

            itemsWithCost.push({
                ...item,
                costAtPurchase: product.cost
            });

            stockDeductions.push({
                productId: item.productId,
                delta: -item.quantity
            });
        }

        // Ganancia real tomando el TOTAL efectivamente cobrado (incluye descuentos)
        const totalProfit = total - totalCost;

        // 2. Deduct Stock (unless it's a Presupuesto)
        if (!skipStockDeduction) {
            for (const d of stockDeductions) {
                const ok = await db.updateStock(d.productId, d.delta);
                if (!ok) {
                    console.warn("No se pudo actualizar stock de:", d.productId);
                }
            }
        }

        // 3. Create Order
        const orderId = await db.createOrder({
            id: crypto.randomUUID(),
            userId,
            userEmail,
            customerName,
            items: itemsWithCost,
            total,
            profit: totalProfit,
            status: "PENDING",
            paymentMethod,
            paidCash,
            paidDigital,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        });

        // 4. Send Email to Customer
        const itemsListHtml = itemsWithCost
            .map(i => `<li>${i.quantity} x ${i.productName} ($${(i.priceAtPurchase * i.quantity).toLocaleString("es-AR")})</li>`)
            .join("");

        const subject = `Confirmación de Pedido #${orderId.slice(0, 8)} - Librería Rexy`;
        const html = `
            <h2>¡Gracias por tu compra!</h2>
            <p>Hemos recibido tu pedido por un total de <strong>$${total.toLocaleString("es-AR")}</strong>.</p>
            <div class="card">
                <p><strong>Nro. de Pedido:</strong> #${orderId.slice(0, 8)}</p>
                <p><strong>Detalle de Artículos:</strong></p>
                <ul>${itemsListHtml}</ul>
                <p><strong>Total:</strong> $${total.toLocaleString("es-AR")}</p>
            </div>
            <p>Nos pondremos en contacto cuando tu pedido esté listo para retiro o despacho.</p>
        `;
        if (userEmail) {
            await sendEmail(userEmail, subject, html);
        }

        // 5. Send Notification Email to Admin
        const adminEmail = process.env.EMAIL_USER;
        if (adminEmail) {
            const adminSubject = `🛒 Nuevo Pedido #${orderId.slice(0, 8)} - $${total.toLocaleString("es-AR")}`;
            const adminHtml = `
                <h2>¡Nuevo Pedido Recibido en la Tienda!</h2>
                <p>Se ha generado una nueva orden online que aguarda gestión.</p>
                <div class="card">
                    <p><strong>Cliente:</strong> ${userEmail || "Consumidor Final"}</p>
                    <p><strong>Total del Pedido:</strong> $${total.toLocaleString("es-AR")}</p>
                    <p><strong>Ganancia Estimada:</strong> $${Math.round(totalProfit).toLocaleString("es-AR")}</p>
                    <p><strong>Detalle de Artículos:</strong></p>
                    <ul>${itemsListHtml}</ul>
                </div>
                <a href="https://libreriarexy.vercel.app/admin/orders" class="button">
                    Ver Pedidos en Panel Admin
                </a>
            `;
            await sendEmail(adminEmail, adminSubject, adminHtml);
        }

        revalidatePath("/admin/orders");
        revalidatePath("/admin/caja");
        revalidatePath("/admin");
        revalidatePath("/"); // Stock update
        revalidatePath("/catalog"); // Stock update

        return { success: true, orderId };
    } catch (error) {
        console.error("Order creation failed:", error);
        return { success: false, error: "Error interno del servidor." };
    }
}

export async function addOrderPaymentAction(
    orderId: string,
    addCash: number,
    addDigital: number
) {
    try {
        const cashDelta = Math.max(0, Number(addCash) || 0);
        const digitalDelta = Math.max(0, Number(addDigital) || 0);
        if (cashDelta <= 0 && digitalDelta <= 0) {
            return { success: false, error: "Ingresá un monto mayor a 0 en Efectivo o Digital." };
        }

        const orders = await db.getOrders();
        const order = orders.find(o => o.id === orderId);
        if (!order) {
            return { success: false, error: "Pedido no encontrado." };
        }

        const newCash = (Number(order.paidCash) || 0) + cashDelta;
        const newDigital = (Number(order.paidDigital) || 0) + digitalDelta;
        const newMethod: PaymentMethod =
            newCash > 0 && newDigital > 0
                ? "COMBINED"
                : newDigital > 0
                ? "DIGITAL"
                : "CASH";

        await db.updateOrderPayment(orderId, newCash, newDigital, newMethod);

        revalidatePath("/admin/orders");
        revalidatePath("/admin/caja");
        revalidatePath("/admin");

        return {
            success: true,
            paidCash: newCash,
            paidDigital: newDigital,
            paymentMethod: newMethod,
        };
    } catch (error: any) {
        console.error("Error adding payment to order:", error);
        return { success: false, error: error?.message || "No se pudo registrar el pago." };
    }
}

export async function updateOrderPaymentDirectAction(
    orderId: string,
    paidCash: number,
    paidDigital: number
) {
    try {
        const newCash = Math.max(0, Number(paidCash) || 0);
        const newDigital = Math.max(0, Number(paidDigital) || 0);
        const newMethod: PaymentMethod =
            newCash > 0 && newDigital > 0
                ? "COMBINED"
                : newDigital > 0
                ? "DIGITAL"
                : "CASH";

        await db.updateOrderPayment(orderId, newCash, newDigital, newMethod);

        revalidatePath("/admin/orders");
        revalidatePath("/admin/caja");
        revalidatePath("/admin");

        return {
            success: true,
            paidCash: newCash,
            paidDigital: newDigital,
            paymentMethod: newMethod,
        };
    } catch (error: any) {
        console.error("Error updating order payment directly:", error);
        return { success: false, error: error?.message || "No se pudo editar el pago." };
    }
}

export async function convertCreditNoteToRemitoAction(orderId: string) {
    try {
        const orders = await db.getOrders();
        const order = orders.find(o => o.id === orderId);
        if (!order) {
            return { success: false, error: "Pedido no encontrado." };
        }

        const hasNegative = order.items.some(i => i.quantity < 0);
        if (!hasNegative) {
            return { success: false, error: "Este pedido ya es un Remito." };
        }

        const [printSupplies, printRates] = order.items.some(i => i.productId.startsWith("PRINT:"))
            ? await Promise.all([db.getPrintSupplies(), db.getPrintRates()])
            : [[], []];

        let totalCost = 0;
        const fixedItems: OrderItem[] = [];

        for (const item of order.items) {
            const qty = Math.abs(item.quantity);
            const cost = item.costAtPurchase || 0;
            totalCost += cost * qty;

            fixedItems.push({
                ...item,
                quantity: qty
            });

            // Si antes estaba como nota de crédito (-qty), el stock había subido +qty.
            // Para pasarlo a venta real (-qty), hay que descontar 2 * qty.
            if (item.quantity < 0) {
                if (item.productId.startsWith("PRINT:")) {
                    const rateId = item.productId.replace("PRINT:", "");
                    const rate = printRates.find(r => r.id === rateId);
                    if (rate) {
                        const paper = printSupplies.find(s => s.id === rate.paperSupplyId);
                        if (paper?.unitProductId && paper.unitProductId !== "__AUTO_CREATE__") {
                            await db.updateStock(paper.unitProductId, -(2 * qty));
                        }
                    }
                } else {
                    await db.updateStock(item.productId, -(2 * qty));
                }
            }
        }

        const newProfit = Number((order.total - totalCost).toFixed(2));
        await db.updateOrderItemsAndProfit(orderId, fixedItems, newProfit);

        revalidatePath("/admin/orders");
        revalidatePath("/admin/reportes");
        revalidatePath("/admin/caja");
        revalidatePath("/admin");
        revalidatePath("/catalog");
        revalidatePath("/");

        return {
            success: true,
            items: fixedItems,
            profit: newProfit
        };
    } catch (error: any) {
        console.error("Error converting credit note to remito:", error);
        return {
            success: false,
            error: error?.message || "No se pudo convertir a Remito."
        };
    }
}
