"use server";

import { db } from "@/lib/db";
import { Product } from "@/types";
import { getManagedProductIds } from "@/lib/printing";
import { revalidatePath } from "next/cache";

export async function createProductAction(formData: FormData) {
    try {
        const name = (formData.get("name") as string)?.trim();
        const category = (formData.get("category") as string)?.trim() || "General";
        const price = parseFloat(formData.get("price") as string) || 0;
        const cost = parseFloat(formData.get("cost") as string) || 0;
        const stock = parseInt(formData.get("stock") as string) || 0;
        const imageUrl = (formData.get("imageUrl") as string)?.trim() || "";
        const description = (formData.get("description") as string)?.trim() || "";
        const tag = (formData.get("tag") as string)?.trim() || "";

        if (!name) {
            return { success: false, error: "El nombre del producto es obligatorio." };
        }

        const newProduct: Product = {
            id: crypto.randomUUID(),
            name,
            category,
            price,
            cost,
            stock,
            imageUrl,
            description,
            active: true,
            tag
        };

        await db.createProduct(newProduct);

        revalidatePath("/admin/productos");
        revalidatePath("/admin/facturero");
        revalidatePath("/catalog");
        revalidatePath("/");

        return { success: true };
    } catch (error: any) {
        console.error("Error creating product:", error);
        return { success: false, error: error.message || "Error al crear el producto." };
    }
}

export async function updateProductAction(id: string, formData: FormData) {
    try {
        const supplies = await db.getPrintSupplies();
        const managedIds = getManagedProductIds(supplies);
        const imageUrl = (formData.get("imageUrl") as string)?.trim() || "";

        if (managedIds.has(id)) {
            const existing = await db.getProduct(id);
            if (!existing) {
                return { success: false, error: "Producto no encontrado." };
            }
            await db.updateProduct({
                ...existing,
                imageUrl,
            });

            revalidatePath("/admin/productos");
            revalidatePath("/admin/facturero");
            revalidatePath("/catalog");
            revalidatePath("/");
            return { success: true, imageOnly: true };
        }

        const name = (formData.get("name") as string)?.trim();
        const category = (formData.get("category") as string)?.trim() || "General";
        const price = parseFloat(formData.get("price") as string) || 0;
        const cost = parseFloat(formData.get("cost") as string) || 0;
        const stock = parseInt(formData.get("stock") as string) || 0;
        const description = (formData.get("description") as string)?.trim() || "";
        const active = formData.get("active") === "true";
        const tag = (formData.get("tag") as string)?.trim() || "";

        if (!name) {
            return { success: false, error: "El nombre del producto es obligatorio." };
        }

        const updatedProduct: Product = {
            id,
            name,
            category,
            price,
            cost,
            stock,
            imageUrl,
            description,
            active,
            tag
        };

        await db.updateProduct(updatedProduct);

        revalidatePath("/admin/productos");
        revalidatePath("/admin/facturero");
        revalidatePath("/catalog");
        revalidatePath("/");

        return { success: true };
    } catch (error: any) {
        console.error("Error updating product:", error);
        return { success: false, error: error.message || "Error al actualizar el producto." };
    }
}

export async function quickUpdateTagAction(id: string, tag: string) {
    try {
        const product = await db.getProduct(id);
        if (!product) {
            return { success: false, error: "Producto no encontrado." };
        }

        const updated: Product = {
            ...product,
            tag: tag.trim()
        };

        await db.updateProduct(updated);

        revalidatePath("/admin/productos");
        revalidatePath("/admin/facturero");
        revalidatePath("/catalog");
        revalidatePath("/");

        return { success: true };
    } catch (error: any) {
        console.error("Error updating tag:", error);
        return { success: false, error: error.message || "Error al actualizar la etiqueta." };
    }
}

export async function quickUpdateStockAction(id: string, delta: number) {
    try {
        const ok = await db.updateStock(id, delta);
        if (!ok) {
            return { success: false, error: "No se pudo actualizar el stock." };
        }

        revalidatePath("/admin/productos");
        revalidatePath("/admin/facturero");
        revalidatePath("/catalog");
        revalidatePath("/");

        return { success: true };
    } catch (error: any) {
        console.error("Error updating stock:", error);
        return { success: false, error: error.message || "Error al modificar stock." };
    }
}

export async function toggleProductActiveAction(id: string, active: boolean) {
    try {
        const product = await db.getProduct(id);
        if (!product) return { success: false, error: "Producto no encontrado." };

        await db.updateProduct({
            ...product,
            active
        });

        revalidatePath("/admin/productos");
        revalidatePath("/admin/facturero");
        revalidatePath("/catalog");
        revalidatePath("/");

        return { success: true };
    } catch (error: any) {
        console.error("Error toggling product active:", error);
        return { success: false, error: error.message || "Error al cambiar estado." };
    }
}

export async function deleteProductAction(id: string) {
    try {
        const supplies = await db.getPrintSupplies();
        if (getManagedProductIds(supplies).has(id)) {
            return {
                success: false,
                error: "Este producto se gestiona desde la pestaña Tintas y Hojas y no puede eliminarse desde acá.",
            };
        }

        await db.deleteProduct(id);

        revalidatePath("/admin/productos");
        revalidatePath("/admin/facturero");
        revalidatePath("/catalog");
        revalidatePath("/");

        return { success: true };
    } catch (error: any) {
        console.error("Error deleting product:", error);
        return { success: false, error: error.message || "Error al eliminar producto." };
    }
}
