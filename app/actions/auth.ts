"use server";

import { db } from "@/lib/db";
import { User } from "@/types";
import { randomUUID } from "crypto";
import { revalidatePath } from "next/cache";
import { sendEmail } from "@/lib/email";

export async function registerUser(formData: FormData) {
    const name = formData.get("name") as string;
    const email = formData.get("email") as string;
    const password = formData.get("password") as string;
    const address = formData.get("address") as string;
    const phone = formData.get("phone") as string;

    if (!name || !email || !password || !address || !phone) {
        return { success: false, error: "Todos los campos son obligatorios." };
    }

    const existing = await db.getUserByEmail(email);
    if (existing) {
        return { success: false, error: "El email ya está registrado." };
    }

    const newUser: User = {
        id: crypto.randomUUID(),
        email,
        name,
        role: "PENDING",
        approved: false,
        balance: 0,
        createdAt: new Date().toISOString(),
        address,
        phone,
        password, // Guardamos la contraseña (demo)
    };

    await db.createUser(newUser);

    // Send Welcome Email to Customer
    const subject = "Registro Recibido - Librería Rexy";
    const html = `
        <h2>Hola ${name},</h2>
        <p>Te has registrado con éxito en la plataforma de <strong>Librería Rexy</strong>.</p>
        <p>Tu cuenta se encuentra en revisión. En breve el administrador la habilitará para que puedas ver los precios mayoristas y realizar pedidos.</p>
        <p>Te notificaremos por correo en cuanto esté aprobada.</p>
    `;
    await sendEmail(email, subject, html);

    // Send Notification Email to Admin
    const adminEmail = process.env.EMAIL_USER;
    if (adminEmail) {
        const adminSubject = `🔔 Nuevo Usuario Registrado: ${name} (Aguardando Alta)`;
        const adminHtml = `
            <h2>¡Nuevo usuario registrado en la web!</h2>
            <p>Un nuevo cliente completó el formulario de registro y está <strong>aguardando tu aprobación</strong> para poder operar.</p>
            <div class="card">
                <p><strong>Nombre:</strong> ${name}</p>
                <p><strong>Email:</strong> ${email}</p>
                <p><strong>Teléfono:</strong> ${phone}</p>
                <p><strong>Dirección:</strong> ${address}</p>
                <p><strong>Fecha:</strong> ${new Date().toLocaleString("es-AR")}</p>
            </div>
            <a href="https://libreriarexy.vercel.app/admin/users" class="button">
                Ir a Habilitar Usuario
            </a>
        `;
        await sendEmail(adminEmail, adminSubject, adminHtml);
    }

    return { success: true };
}

export async function updateProfile(userId: string, formData: FormData) {
    const name = formData.get("name") as string;
    const address = formData.get("address") as string;
    const phone = formData.get("phone") as string;
    const password = formData.get("password") as string;

    if (!name || !address || !phone || !password) {
        return { success: false, error: "Todos los campos son obligatorios." };
    }

    // Get current user to preserve other fields
    const users = await db.getUsers();
    const currentUser = users.find(u => u.id === userId);

    if (!currentUser) {
        return { success: false, error: "Usuario no encontrado." };
    }

    const updatedUser: User = {
        ...currentUser,
        name,
        address,
        phone,
        password,
    };

    await db.updateUser(updatedUser);

    // Revalidar para que se vean los cambios
    revalidatePath("/profile");

    return { success: true };
}
