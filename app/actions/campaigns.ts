"use server";

import { db } from "@/lib/db";
import { sendEmail } from "@/lib/email";

export type CampaignAudience = "ALL" | "APPROVED" | "PENDING";

export async function sendMassEmailCampaignAction(
    audience: CampaignAudience,
    subject: string,
    message: string
) {
    try {
        const cleanSubject = subject?.trim();
        const cleanMessage = message?.trim();

        if (!cleanSubject || !cleanMessage) {
            return { success: false, error: "El asunto y el mensaje son obligatorios." };
        }

        const users = await db.getUsers();

        // Filtrar según audiencia
        let targets = users.filter(u => Boolean(u.email && u.email.includes("@")));

        if (audience === "APPROVED") {
            targets = targets.filter(u => u.approved);
        } else if (audience === "PENDING") {
            targets = targets.filter(u => !u.approved || u.role === "PENDING");
        }

        if (targets.length === 0) {
            return { success: false, error: "No hay usuarios registrados en el grupo seleccionado." };
        }

        // Formatear mensaje multilínea en párrafos HTML
        const formattedHtml = cleanMessage
            .split("\n")
            .filter(line => line.trim().length > 0)
            .map(line => `<p style="font-size: 15px; line-height: 1.6; margin-bottom: 12px;">${line}</p>`)
            .join("");

        let sentCount = 0;
        let errors = 0;
        let lastError = "";

        for (const target of targets) {
            const personalHtml = `
                <h2>Hola ${target.name || "Cliente"},</h2>
                ${formattedHtml}
                <div style="margin-top: 30px;">
                    <a href="https://libreriarexy.vercel.app/catalog" class="button">
                        Ver Catálogo Online
                    </a>
                </div>
            `;

            try {
                const res = await sendEmail(target.email, cleanSubject, personalHtml);
                if (res.success) {
                    sentCount++;
                } else {
                    errors++;
                    lastError = typeof res.error === "string" ? res.error : (res.error as any)?.message || "Error al conectar con el servidor de correo.";
                }
            } catch (e: any) {
                errors++;
                lastError = e?.message || "Error de conexión SMTP.";
            }
        }

        if (sentCount === 0) {
            return {
                success: false,
                error: lastError || "No se pudo enviar ningún correo. Verificá tus credenciales de Gmail."
            };
        }

        return {
            success: true,
            total: targets.length,
            sent: sentCount,
            failed: errors
        };
    } catch (error: any) {
        console.error("Error sending campaign:", error);
        return { success: false, error: error.message || "Error al procesar la campaña." };
    }
}
