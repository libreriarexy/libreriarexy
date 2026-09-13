"use server";

import { db } from "@/lib/db";
import { Banner } from "@/types";
import { revalidatePath } from "next/cache";

export async function createBanner(formData: FormData) {
    try {
        const imageUrl = (formData.get("imageUrl") as string)?.trim();
        const title = (formData.get("title") as string)?.trim() || "";
        const description = (formData.get("description") as string)?.trim() || "";
        const link = (formData.get("link") as string)?.trim() || "";
        const buttonText = (formData.get("buttonText") as string)?.trim() || "Ver más";

        if (!imageUrl) {
            return { success: false, error: "La URL de la imagen es obligatoria." };
        }

        const currentBanners = await db.getBanners();
        const maxOrder = currentBanners.reduce((max, b) => Math.max(max, b.order || 0), 0);

        const newBanner: Banner = {
            id: crypto.randomUUID(),
            imageUrl,
            title,
            description,
            link,
            buttonText: buttonText || "Ver más",
            active: true,
            order: maxOrder + 1,
            createdAt: new Date().toISOString()
        };

        await db.saveBanner(newBanner);

        revalidatePath("/");
        revalidatePath("/admin/banners");

        return { success: true };
    } catch (error: any) {
        console.error("Error creating banner:", error);
        return { success: false, error: error.message || "Error al crear el banner." };
    }
}

export async function updateBanner(id: string, formData: FormData) {
    try {
        const imageUrl = (formData.get("imageUrl") as string)?.trim();
        const title = (formData.get("title") as string)?.trim() || "";
        const description = (formData.get("description") as string)?.trim() || "";
        const link = (formData.get("link") as string)?.trim() || "";
        const buttonText = (formData.get("buttonText") as string)?.trim() || "Ver más";
        const active = formData.get("active") === "true";

        if (!imageUrl) {
            return { success: false, error: "La URL de la imagen es obligatoria." };
        }

        const currentBanners = await db.getBanners();
        const existing = currentBanners.find(b => b.id === id);

        const updatedBanner: Banner = {
            id,
            imageUrl,
            title,
            description,
            link,
            buttonText: buttonText || "Ver más",
            active,
            order: existing?.order ?? 0,
            createdAt: existing?.createdAt || new Date().toISOString()
        };

        await db.saveBanner(updatedBanner);

        revalidatePath("/");
        revalidatePath("/admin/banners");

        return { success: true };
    } catch (error: any) {
        console.error("Error updating banner:", error);
        return { success: false, error: error.message || "Error al actualizar el banner." };
    }
}

export async function toggleBannerStatus(id: string, active: boolean) {
    try {
        const currentBanners = await db.getBanners();
        const existing = currentBanners.find(b => b.id === id);
        if (!existing) return { success: false, error: "Banner no encontrado" };

        await db.saveBanner({
            ...existing,
            active
        });

        revalidatePath("/");
        revalidatePath("/admin/banners");

        return { success: true };
    } catch (error: any) {
        console.error("Error toggling banner status:", error);
        return { success: false, error: error.message || "Error al cambiar estado." };
    }
}

export async function deleteBannerAction(id: string) {
    try {
        await db.deleteBanner(id);

        revalidatePath("/");
        revalidatePath("/admin/banners");

        return { success: true };
    } catch (error: any) {
        console.error("Error deleting banner:", error);
        return { success: false, error: error.message || "Error al eliminar el banner." };
    }
}
