"use server";

import { db } from "@/lib/db";
import { OrderItem } from "@/types";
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
    }
) {
    try {
        const skipStockCheck = options?.skipStockCheck ?? false;
        const skipStockDeduction = options?.skipStockDeduction ?? false;

        // 1. Validate Stock and Calculate Profit
        let totalProfit = 0;
        const itemsWithCost: OrderItem[] = [];

        for (const item of items) {
            const product = await db.getProduct(item.productId);
            if (!product) {
                return { success: false, error: `Producto no encontrado: ${item.productName}` };
            }
            if (!skipStockCheck && product.stock < item.quantity) {
                return { success: false, error: `Stock insuficiente para ${item.productName}` };
            }

            // Calculate item profit
            const itemProfit = (item.priceAtPurchase - product.cost) * item.quantity;
            totalProfit += itemProfit;

            itemsWithCost.push({
                ...item,
                costAtPurchase: product.cost
            });
        }

        // 2. Deduct Stock (unless it's a Presupuesto)
        if (!skipStockDeduction) {
            for (const item of items) {
                const ok = await db.updateStock(item.productId, -item.quantity);
                if (!ok) {
                    return { success: false, error: "Error al actualizar stock al momento de pagar." };
                }
            }
        }

        // 3. Create Order
        const orderId = await db.createOrder({
            id: crypto.randomUUID(),
            userId,
            userEmail,
            items: itemsWithCost,
            total,
            profit: totalProfit,
            status: "PENDING",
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
        revalidatePath("/"); // Stock update
        revalidatePath("/catalog"); // Stock update

        return { success: true, orderId };
    } catch (error) {
        console.error("Order creation failed:", error);
        return { success: false, error: "Error interno del servidor." };
    }
}
