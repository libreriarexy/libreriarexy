"use server";

import { sendEmail } from "@/lib/email";

export async function sendTestEmailAction(): Promise<{ success: boolean; error?: string }> {
    const adminEmail = process.env.EMAIL_USER || "libreriarexy@gmail.com";
    const hasCredentials = Boolean(process.env.EMAIL_USER && process.env.EMAIL_PASSWORD);

    if (!hasCredentials) {
        return {
            success: false,
            error: "Faltan configurar las variables EMAIL_USER y EMAIL_PASSWORD en .env.local o Vercel."
        };
    }

    const subject = "🧪 Prueba de Correo SMTP - Librería Rexy";
    const html = `
        <div style="font-family: sans-serif; color: #122241;">
            <h2 style="color: #122241; border-bottom: 2px solid #facc15; padding-bottom: 10px;">¡El sistema de correo está funcionando correctamente! 🚀</h2>
            <p>Este es un correo de prueba enviado automáticamente desde tu plataforma <strong>Librería Rexy</strong>.</p>
            <div style="background-color: #f8fafc; padding: 15px; border-radius: 12px; margin: 20px 0; border-left: 4px solid #facc15;">
                <p style="margin: 0; font-size: 14px;"><strong>Remitente configurado:</strong> ${process.env.EMAIL_USER}</p>
                <p style="margin: 5px 0 0; font-size: 14px;"><strong>Fecha y hora:</strong> ${new Date().toLocaleString("es-AR")}</p>
            </div>
            <p>A partir de ahora recibirás avisos inmediatos cada vez que un cliente se registre o realice un nuevo pedido.</p>
        </div>
    `;

    const result = await sendEmail(adminEmail, subject, html);
    if (!result.success) {
        const errMsg = typeof result.error === "string"
            ? result.error
            : (result.error as any)?.message || "Error al enviar correo.";
        return {
            success: false,
            error: String(errMsg)
        };
    }

    return { success: true };
}
