"use server";

import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import fs from "fs";
import path from "path";
import { revalidatePath } from "next/cache";

export interface StockAlert {
    id: string;
    userId: string;
    userEmail: string;
    userName: string;
    productId: string;
    productName: string;
    createdAt: string;
    notified: boolean;
}

const DATA_DIR = path.join(process.cwd(), "data");
const ALERTS_FILE = path.join(DATA_DIR, "stock-alerts.json");

function getAlertsFromFile(): StockAlert[] {
    try {
        if (!fs.existsSync(DATA_DIR)) {
            fs.mkdirSync(DATA_DIR, { recursive: true });
        }
        if (!fs.existsSync(ALERTS_FILE)) {
            fs.writeFileSync(ALERTS_FILE, "[]", "utf-8");
            return [];
        }
        const data = fs.readFileSync(ALERTS_FILE, "utf-8");
        return JSON.parse(data || "[]");
    } catch (err) {
        console.error("Error reading stock alerts file:", err);
        return [];
    }
}

function saveAlertsToFile(alerts: StockAlert[]): void {
    try {
        if (!fs.existsSync(DATA_DIR)) {
            fs.mkdirSync(DATA_DIR, { recursive: true });
        }
        fs.writeFileSync(ALERTS_FILE, JSON.stringify(alerts, null, 2), "utf-8");
    } catch (err) {
        console.error("Error saving stock alerts file:", err);
    }
}

export async function subscribeToRestock(productId: string, productName: string) {
    try {
        const session = await getServerSession(authOptions);
        if (!session?.user?.email) {
            return { success: false, error: "Debes iniciar sesión para recibir avisos de stock." };
        }

        const email = session.user.email.toLowerCase().trim();
        const userId = session.user.id || email;
        const userName = session.user.name || email;

        const alerts = getAlertsFromFile();

        // Check if already subscribed
        const existing = alerts.find(
            (a) => a.productId === productId && a.userEmail.toLowerCase() === email && !a.notified
        );

        if (existing) {
            return { success: true, alreadySubscribed: true, message: "Ya estás suscripto a esta alerta." };
        }

        const newAlert: StockAlert = {
            id: crypto.randomUUID(),
            userId,
            userEmail: email,
            userName,
            productId,
            productName,
            createdAt: new Date().toISOString(),
            notified: false,
        };

        alerts.push(newAlert);
        saveAlertsToFile(alerts);

        revalidatePath("/catalog");
        revalidatePath("/");

        return { 
            success: true, 
            message: `¡Listo! Te avisaremos al mail (${email}) apenas tengamos stock.` 
        };
    } catch (error: any) {
        console.error("Error subscribing to restock:", error);
        return { success: false, error: "No se pudo registrar la alerta. Intenta nuevamente." };
    }
}

export async function unsubscribeFromRestock(productId: string) {
    try {
        const session = await getServerSession(authOptions);
        if (!session?.user?.email) {
            return { success: false, error: "Debes iniciar sesión." };
        }

        const email = session.user.email.toLowerCase().trim();
        const alerts = getAlertsFromFile();
        const filtered = alerts.filter(
            (a) => !(a.productId === productId && a.userEmail.toLowerCase() === email)
        );

        saveAlertsToFile(filtered);
        revalidatePath("/catalog");

        return { success: true, message: "Alerta cancelada." };
    } catch (error: any) {
        console.error("Error unsubscribing from restock:", error);
        return { success: false, error: "Error al cancelar la alerta." };
    }
}

export async function getUserRestockAlerts(): Promise<string[]> {
    try {
        const session = await getServerSession(authOptions);
        if (!session?.user?.email) return [];

        const email = session.user.email.toLowerCase().trim();
        const alerts = getAlertsFromFile();
        return alerts
            .filter((a) => a.userEmail.toLowerCase() === email && !a.notified)
            .map((a) => a.productId);
    } catch (err) {
        console.error("Error getting user alerts:", err);
        return [];
    }
}

export async function getRestockAlertCounts(): Promise<Record<string, number>> {
    try {
        const alerts = getAlertsFromFile();
        const counts: Record<string, number> = {};
        for (const a of alerts) {
            if (!a.notified) {
                counts[a.productId] = (counts[a.productId] || 0) + 1;
            }
        }
        return counts;
    } catch (err) {
        console.error("Error getting alert counts:", err);
        return {};
    }
}
