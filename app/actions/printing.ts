"use server";

import { db } from "@/lib/db";
import { PrintRate, PrintSupply, Product } from "@/types";
import {
    getSupplyPackSalePrice,
    getSupplyUnitCost,
    getSupplyUnitSalePrice,
} from "@/lib/printing";
import { revalidatePath } from "next/cache";

export async function savePrintingConfigAction(
    supplies: PrintSupply[],
    rates: PrintRate[]
) {
    try {
        const products = await db.getProducts();
        const productById = new Map<string, Product>(products.map((p) => [p.id, p]));
        const updatedSupplies: PrintSupply[] = [];
        let syncedCount = 0;

        for (const raw of supplies) {
            const s: PrintSupply = {
                ...raw,
                id: raw.id || `sup_${crypto.randomUUID().slice(0, 8)}`,
                name: (raw.name || "Sin Nombre").trim(),
                packCost: Math.max(0, Number(raw.packCost) || 0),
                unitsPerPack: Math.max(1, Math.round(Number(raw.unitsPerPack) || 1)),
                saleMarkup: Number(raw.saleMarkup) || 0,
            };

            const packSalePrice = getSupplyPackSalePrice(s);
            const unitCost = Number(getSupplyUnitCost(s).toFixed(2));
            const unitSalePrice = getSupplyUnitSalePrice(s);

            // 1. Sync Pack / Bottle Product
            if (s.packProductId === "__AUTO_CREATE__") {
                const newPackId = `IMP_${crypto.randomUUID().slice(0, 6).toUpperCase()}`;
                const newPackProduct: Product = {
                    id: newPackId,
                    name: s.name,
                    description: s.type === "INK"
                        ? "Tinta gestionada desde Tintas y Hojas"
                        : `Pack / Resma x ${s.unitsPerPack} hojas (gestionado desde Tintas y Hojas)`,
                    price: packSalePrice,
                    stock: 0,
                    category: s.type === "INK" ? "Tintas" : "Papeles y Resmas",
                    imageUrl: "",
                    active: true,
                    cost: Number(s.packCost.toFixed(2)),
                    tag: "",
                };
                await db.createProduct(newPackProduct);
                s.packProductId = newPackId;
                syncedCount++;
            } else if (s.packProductId && productById.has(s.packProductId)) {
                const existing = productById.get(s.packProductId)!;
                const costChanged = Math.abs((existing.cost || 0) - s.packCost) > 0.01;
                const priceChanged = Math.abs((existing.price || 0) - packSalePrice) > 0.01;
                const nameChanged = existing.name !== s.name;
                if (costChanged || priceChanged || nameChanged) {
                    await db.updateProduct({
                        ...existing,
                        name: s.name,
                        cost: Number(s.packCost.toFixed(2)),
                        price: packSalePrice,
                    });
                    syncedCount++;
                }
            }

            // 2. Sync Single Sheet Product (for Papers when sellUnit is enabled)
            if (s.type === "PAPER" && s.sellUnit) {
                const unitName = s.name.toUpperCase().includes("HOJA")
                    ? s.name
                    : `${s.name} X HOJA`;

                if (s.unitProductId === "__AUTO_CREATE__") {
                    const newUnitId = `HOJA_${crypto.randomUUID().slice(0, 6).toUpperCase()}`;
                    const newUnitProduct: Product = {
                        id: newUnitId,
                        name: unitName,
                        description: "Hoja suelta gestionada desde Tintas y Hojas",
                        price: unitSalePrice,
                        stock: 0,
                        category: "Papeles y Resmas",
                        imageUrl: "",
                        active: true,
                        cost: unitCost,
                        tag: "",
                    };
                    await db.createProduct(newUnitProduct);
                    s.unitProductId = newUnitId;
                    syncedCount++;
                } else if (s.unitProductId && productById.has(s.unitProductId)) {
                    const existing = productById.get(s.unitProductId)!;
                    const costChanged = Math.abs((existing.cost || 0) - unitCost) > 0.01;
                    const priceChanged = Math.abs((existing.price || 0) - unitSalePrice) > 0.01;
                    if (costChanged || priceChanged) {
                        await db.updateProduct({
                            ...existing,
                            cost: unitCost,
                            price: unitSalePrice,
                        });
                        syncedCount++;
                    }
                }
            }

            updatedSupplies.push(s);
        }

        await db.savePrintSupplies(updatedSupplies);
        await db.savePrintRates(rates);

        revalidatePath("/admin/impresiones");
        revalidatePath("/admin/productos");
        revalidatePath("/admin/facturero");
        revalidatePath("/catalog");
        revalidatePath("/");

        return {
            success: true,
            supplies: updatedSupplies,
            rates,
            syncedCount,
        };
    } catch (error: any) {
        console.error("Error saving printing config:", error);
        return {
            success: false,
            error: error?.message || "No se pudo guardar la configuración de impresiones.",
        };
    }
}
