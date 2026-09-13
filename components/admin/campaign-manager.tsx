"use client";

import { useState } from "react";
import { User } from "@/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { sendMassEmailCampaignAction, CampaignAudience } from "@/app/actions/campaigns";
import { toast } from "@/components/ui/use-toast-simplified";
import {
    Mail,
    Send,
    MessageSquare,
    Users,
    Sparkles,
    CheckCircle2,
    Loader2,
    ExternalLink,
    Smartphone
} from "lucide-react";

interface CampaignManagerProps {
    users: User[];
}

const WHATSAPP_TEMPLATES = [
    {
        id: "welcome",
        title: "Bienvenida",
        description: "Para clientes nuevos que acaben de registrarse",
        template: (name: string) =>
            `¡Hola ${name}! 👋 Te damos la bienvenida a Librería Rexy. Te confirmamos que tu cuenta ya está habilitada para ver nuestro catálogo mayorista y realizar pedidos online: https://libreriarexy.vercel.app/catalog. ¡Cualquier consulta estamos a tu disposición!`
    },
    {
        id: "reactivation",
        title: "Reactivación",
        description: "Para clientes que hace tiempo no compran",
        template: (name: string) =>
            `¡Hola ${name}! ¿Cómo estás? Te escribimos desde Librería Rexy para contarte que tenemos nuevos ingresos en papelería, útiles escolares e informática con precios especiales. Podés armar tu pedido acá: https://libreriarexy.vercel.app/catalog ¡Te esperamos!`
    },
    {
        id: "promo",
        title: "Oferta Especial",
        description: "Para comunicar nuevos productos o descuentos",
        template: (name: string) =>
            `¡Hola ${name}! 📢 En Librería Rexy tenemos descuentos especiales esta semana en insumos seleccionados. Aprovechá y hacé tu pedido online antes de que se agoten: https://libreriarexy.vercel.app/catalog ¡Saludos!`
    }
];

export function CampaignManager({ users }: CampaignManagerProps) {
    // --- Estado de Email Masivo ---
    const [audience, setAudience] = useState<CampaignAudience>("APPROVED");
    const [emailSubject, setEmailSubject] = useState("");
    const [emailMessage, setEmailMessage] = useState("");
    const [sendingEmail, setSendingEmail] = useState(false);

    // Contadores de audiencia
    const approvedUsers = users.filter(u => u.approved);
    const pendingUsers = users.filter(u => !u.approved || u.role === "PENDING");
    const allUsers = users.filter(u => Boolean(u.email));

    // --- Estado de WhatsApp ---
    const [selectedTemplateId, setSelectedTemplateId] = useState("welcome");
    const [selectedUserId, setSelectedUserId] = useState<string>("");
    const [customPhone, setCustomPhone] = useState("");
    const [customMessage, setCustomMessage] = useState("");

    // Manejar selección de plantilla de WhatsApp
    const applyTemplate = (templateId: string, user?: User) => {
        setSelectedTemplateId(templateId);
        const tmpl = WHATSAPP_TEMPLATES.find(t => t.id === templateId);
        if (tmpl) {
            const clientName = user ? user.name : "{nombre}";
            setCustomMessage(tmpl.template(clientName));
        }
    };

    // Manejar selección de cliente
    const handleSelectUser = (userId: string) => {
        setSelectedUserId(userId);
        const user = users.find(u => u.id === userId);
        if (user) {
            // Limpiar teléfono para wa.me (dejar solo números)
            const rawPhone = user.phone || "";
            let digits = rawPhone.replace(/\D/g, "");
            // Si es número argentino sin código de país (ej: 3424123456), agregar 549
            if (digits.length === 10) {
                digits = `549${digits}`;
            }
            setCustomPhone(digits);
            applyTemplate(selectedTemplateId, user);
        } else {
            setCustomPhone("");
            applyTemplate(selectedTemplateId);
        }
    };

    // Enviar Email Masivo
    const handleSendEmailCampaign = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!emailSubject.trim() || !emailMessage.trim()) {
            toast({ title: "Campos incompletos", description: "Completá el asunto y el mensaje." });
            return;
        }

        const count = audience === "APPROVED" ? approvedUsers.length :
            audience === "PENDING" ? pendingUsers.length : allUsers.length;

        if (!confirm(`¿Estás seguro de enviar este correo a ${count} destinatarios?`)) {
            return;
        }

        setSendingEmail(true);
        const res = await sendMassEmailCampaignAction(audience, emailSubject, emailMessage);
        setSendingEmail(false);

        if (res.success) {
            toast({
                title: "¡Campaña Enviada!",
                description: `Se entregaron ${res.sent} correos exitosamente.`
            });
            setEmailSubject("");
            setEmailMessage("");
        } else {
            toast({
                title: "Error al enviar campaña",
                description: res.error || "No se pudo procesar el envío masivo."
            });
        }
    };

    // Abrir WhatsApp Web
    const handleOpenWhatsApp = () => {
        if (!customPhone.trim()) {
            toast({ title: "Falta el teléfono", description: "Ingresá o seleccioná un cliente con número de teléfono." });
            return;
        }
        if (!customMessage.trim()) {
            toast({ title: "Mensaje vacío", description: "Escribí o seleccioná un mensaje para enviar." });
            return;
        }

        const cleanDigits = customPhone.replace(/\D/g, "");
        const url = `https://wa.me/${cleanDigits}?text=${encodeURIComponent(customMessage)}`;
        window.open(url, "_blank");
    };

    return (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Columna Izquierda: Envío de Email Masivo */}
            <Card className="lg:col-span-6 rounded-3xl border-zinc-200 shadow-xl bg-white overflow-hidden">
                <CardHeader className="bg-zinc-50/50 border-b border-zinc-100 p-6">
                    <div className="flex items-center gap-3">
                        <div className="h-10 w-10 rounded-2xl bg-[#122241] flex items-center justify-center text-[#facc15] shadow-md">
                            <Mail className="h-5 w-5 font-black" />
                        </div>
                        <div>
                            <CardTitle className="text-lg font-black text-[#122241] uppercase tracking-tight">
                                Envío de Email Masivo
                            </CardTitle>
                            <CardDescription className="text-xs text-zinc-500 mt-0.5">
                                Enviá un correo a tus clientes registrados con el diseño oficial de Librería Rexy.
                            </CardDescription>
                        </div>
                    </div>
                </CardHeader>

                <CardContent className="p-6">
                    <form onSubmit={handleSendEmailCampaign} className="space-y-5">
                        {/* Selector de Destinatarios */}
                        <div className="space-y-2">
                            <label className="text-xs font-black text-[#122241] uppercase tracking-wider flex items-center gap-1.5">
                                <Users className="h-3.5 w-3.5 text-zinc-400" />
                                Destinatarios
                            </label>
                            <div className="flex flex-wrap gap-2">
                                <button
                                    type="button"
                                    onClick={() => setAudience("APPROVED")}
                                    className={`px-3.5 py-2 rounded-xl text-xs font-black uppercase tracking-wider border transition-all flex items-center gap-1.5 ${
                                        audience === "APPROVED"
                                            ? "bg-green-600 border-green-600 text-white shadow-md"
                                            : "bg-zinc-50 border-zinc-200 text-zinc-600 hover:bg-zinc-100"
                                    }`}
                                >
                                    <CheckCircle2 className="h-3.5 w-3.5" />
                                    Habilitados ({approvedUsers.length})
                                </button>

                                <button
                                    type="button"
                                    onClick={() => setAudience("PENDING")}
                                    className={`px-3.5 py-2 rounded-xl text-xs font-black uppercase tracking-wider border transition-all flex items-center gap-1.5 ${
                                        audience === "PENDING"
                                            ? "bg-amber-500 border-amber-500 text-white shadow-md"
                                            : "bg-zinc-50 border-zinc-200 text-zinc-600 hover:bg-zinc-100"
                                    }`}
                                >
                                    ⏳ Pendientes ({pendingUsers.length})
                                </button>

                                <button
                                    type="button"
                                    onClick={() => setAudience("ALL")}
                                    className={`px-3.5 py-2 rounded-xl text-xs font-black uppercase tracking-wider border transition-all flex items-center gap-1.5 ${
                                        audience === "ALL"
                                            ? "bg-[#122241] border-[#122241] text-white shadow-md"
                                            : "bg-zinc-50 border-zinc-200 text-zinc-600 hover:bg-zinc-100"
                                    }`}
                                >
                                    👥 Todos ({allUsers.length})
                                </button>
                            </div>
                        </div>

                        {/* Asunto */}
                        <div className="space-y-1.5">
                            <label className="text-xs font-black text-[#122241] uppercase tracking-wider">
                                Asunto del Email <span className="text-red-500">*</span>
                            </label>
                            <Input
                                placeholder="Ej: ¡Nuevos ingresos y promociones en Librería Rexy!"
                                value={emailSubject}
                                onChange={(e) => setEmailSubject(e.target.value)}
                                required
                                className="h-11 rounded-xl bg-white text-[#122241] font-medium border-zinc-200 focus-visible:ring-[#facc15]"
                            />
                        </div>

                        {/* Mensaje */}
                        <div className="space-y-1.5">
                            <label className="text-xs font-black text-[#122241] uppercase tracking-wider">
                                Mensaje <span className="text-red-500">*</span>
                            </label>
                            <textarea
                                rows={6}
                                placeholder="Escribí el contenido del mensaje. Podés usar varias líneas..."
                                value={emailMessage}
                                onChange={(e) => setEmailMessage(e.target.value)}
                                required
                                className="w-full p-3 text-sm rounded-xl bg-white text-[#122241] font-medium border border-zinc-200 focus:outline-none focus:ring-2 focus:ring-[#facc15] resize-none"
                            />
                        </div>

                        <Button
                            type="submit"
                            disabled={sendingEmail}
                            className="w-full h-12 bg-[#122241] hover:bg-[#122241]/90 text-white font-black uppercase tracking-wider rounded-xl shadow-lg transition-all hover:scale-[1.01]"
                        >
                            {sendingEmail ? (
                                <>
                                    <Loader2 className="mr-2 h-4 w-4 animate-spin text-[#facc15]" />
                                    Enviando correos...
                                </>
                            ) : (
                                <>
                                    <Send className="mr-2 h-4 w-4 text-[#facc15]" />
                                    Enviar Campaña por Email
                                </>
                            )}
                        </Button>
                    </form>
                </CardContent>
            </Card>

            {/* Columna Derecha: Asistente de WhatsApp */}
            <Card className="lg:col-span-6 rounded-3xl border-zinc-200 shadow-xl bg-white overflow-hidden">
                <CardHeader className="bg-zinc-50/50 border-b border-zinc-100 p-6">
                    <div className="flex items-center gap-3">
                        <div className="h-10 w-10 rounded-2xl bg-green-500 flex items-center justify-center text-white shadow-md">
                            <MessageSquare className="h-5 w-5 font-black" />
                        </div>
                        <div>
                            <CardTitle className="text-lg font-black text-[#122241] uppercase tracking-tight">
                                Asistente de WhatsApp
                            </CardTitle>
                            <CardDescription className="text-xs text-zinc-500 mt-0.5">
                                Generá mensajes personalizados listos para enviar por WhatsApp con un solo clic.
                            </CardDescription>
                        </div>
                    </div>
                </CardHeader>

                <CardContent className="p-6 space-y-5">
                    {/* Plantillas de Mensaje */}
                    <div className="space-y-2">
                        <label className="text-xs font-black text-[#122241] uppercase tracking-wider flex items-center gap-1.5">
                            <Sparkles className="h-3.5 w-3.5 text-zinc-400" />
                            Plantilla de Mensaje
                        </label>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                            {WHATSAPP_TEMPLATES.map((tmpl) => {
                                const isSelected = selectedTemplateId === tmpl.id;
                                return (
                                    <button
                                        key={tmpl.id}
                                        type="button"
                                        onClick={() => {
                                            const user = users.find(u => u.id === selectedUserId);
                                            applyTemplate(tmpl.id, user);
                                        }}
                                        className={`p-3 rounded-2xl border text-left transition-all ${
                                            isSelected
                                                ? "border-green-500 bg-green-50/70 shadow-sm ring-1 ring-green-500"
                                                : "border-zinc-200 bg-zinc-50/50 hover:bg-zinc-100/70"
                                        }`}
                                    >
                                        <p className="font-black text-xs text-[#122241] flex items-center justify-between">
                                            {tmpl.title}
                                            {isSelected && <CheckCircle2 className="h-3.5 w-3.5 text-green-600 inline" />}
                                        </p>
                                        <p className="text-[10px] text-zinc-500 mt-1 leading-tight">{tmpl.description}</p>
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    {/* Seleccionar un Cliente */}
                    <div className="space-y-1.5">
                        <label className="text-xs font-black text-[#122241] uppercase tracking-wider">
                            Seleccioná un Cliente
                        </label>
                        <select
                            value={selectedUserId}
                            onChange={(e) => handleSelectUser(e.target.value)}
                            className="w-full h-11 px-3.5 rounded-xl bg-white text-[#122241] border border-zinc-200 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-green-500"
                        >
                            <option value="">-- Elegir cliente registrado --</option>
                            {users.map((u) => (
                                <option key={u.id} value={u.id} className="text-[#122241]">
                                    {u.name} {u.phone ? `(${u.phone})` : "(Sin teléfono)"} {u.approved ? "✓" : "⏳"}
                                </option>
                            ))}
                        </select>
                    </div>

                    {/* Teléfono Destino */}
                    <div className="space-y-1.5">
                        <label className="text-xs font-black text-[#122241] uppercase tracking-wider flex items-center gap-1.5">
                            <Smartphone className="h-3.5 w-3.5 text-zinc-400" />
                            Teléfono de WhatsApp (con código de país, ej: 549342...)
                        </label>
                        <Input
                            placeholder="Ej: 5493424123456"
                            value={customPhone}
                            onChange={(e) => setCustomPhone(e.target.value)}
                            className="h-11 rounded-xl bg-white text-[#122241] font-bold border-zinc-200 font-mono text-xs focus-visible:ring-green-500"
                        />
                    </div>

                    {/* Mensaje Editable */}
                    <div className="space-y-1.5">
                        <label className="text-xs font-black text-[#122241] uppercase tracking-wider">
                            Mensaje para WhatsApp
                        </label>
                        <textarea
                            rows={5}
                            value={customMessage}
                            onChange={(e) => setCustomMessage(e.target.value)}
                            className="w-full p-3.5 text-sm font-medium leading-relaxed rounded-xl bg-white text-[#122241] border-2 border-zinc-200 focus:outline-none focus:border-green-500 focus:ring-2 focus:ring-green-400/20 resize-none font-sans shadow-inner"
                        />
                    </div>

                    <Button
                        type="button"
                        onClick={handleOpenWhatsApp}
                        className="w-full h-12 bg-green-600 hover:bg-green-700 text-white font-black uppercase tracking-wider rounded-xl shadow-lg flex items-center justify-center gap-2 transition-all hover:scale-[1.01]"
                    >
                        <ExternalLink className="h-4 w-4" />
                        Abrir WhatsApp Web
                    </Button>
                </CardContent>
            </Card>
        </div>
    );
}
