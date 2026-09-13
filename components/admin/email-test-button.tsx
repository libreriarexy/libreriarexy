"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Mail, Loader2, CheckCircle2, AlertTriangle } from "lucide-react";
import { sendTestEmailAction } from "@/app/actions/test-email";
import { toast } from "@/components/ui/use-toast-simplified";

export function EmailTestButton() {
    const [loading, setLoading] = useState(false);

    const handleTest = async () => {
        setLoading(true);
        try {
            const res = await sendTestEmailAction();
            if (res.success) {
                toast({
                    title: "¡Correo Enviado!",
                    description: "Revisá tu bandeja de entrada para confirmar la recepción."
                });
            } else {
                toast({
                    title: "Error al enviar correo",
                    description: String(res.error || "Verificá tus credenciales EMAIL_USER y EMAIL_PASSWORD.")
                });
            }
        } catch (e: any) {
            toast({
                title: "Error inesperado",
                description: e.message || "No se pudo conectar al servidor de correos."
            });
        } finally {
            setLoading(false);
        }
    };

    return (
        <Button
            onClick={handleTest}
            disabled={loading}
            variant="outline"
            size="sm"
            className="rounded-xl border-zinc-300 text-[#122241] hover:bg-[#facc15]/20 hover:border-[#facc15] font-bold text-xs h-9"
        >
            {loading ? (
                <>
                    <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin text-[#122241]" />
                    Enviando prueba...
                </>
            ) : (
                <>
                    <Mail className="h-3.5 w-3.5 mr-1.5 text-[#122241]" />
                    Probar Envío de Correo
                </>
            )}
        </Button>
    );
}
