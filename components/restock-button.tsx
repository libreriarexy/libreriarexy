"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { Button } from "@/components/ui/button";
import { Bell, Check, Loader2 } from "lucide-react";
import { subscribeToRestock, unsubscribeFromRestock } from "@/app/actions/restock";
import { toast } from "@/components/ui/use-toast-simplified";
import { cn } from "@/lib/utils";

interface RestockButtonProps {
    productId: string;
    productName: string;
    className?: string;
    compact?: boolean;
}

export function RestockButton({ productId, productName, className, compact = false }: RestockButtonProps) {
    const { data: session } = useSession();
    const [isSubscribed, setIsSubscribed] = useState(false);
    const [loading, setLoading] = useState(false);
    const [mounted, setMounted] = useState(false);

    const storageKey = session?.user?.email 
        ? `rexy_restock_${session.user.email.toLowerCase().trim()}_${productId}`
        : null;

    useEffect(() => {
        setMounted(true);
        if (storageKey) {
            const saved = localStorage.getItem(storageKey);
            if (saved === "true") {
                setIsSubscribed(true);
            }
        }
    }, [storageKey]);

    const handleToggle = async (e: React.MouseEvent) => {
        e.stopPropagation();

        if (!session?.user) {
            toast({
                title: "Iniciá sesión",
                description: "Iniciá sesión con tu cuenta para que podamos avisarte por mail cuando este producto vuelva a ingresar 🔔",
            });
            return;
        }

        setLoading(true);
        try {
            if (isSubscribed) {
                const res = await unsubscribeFromRestock(productId);
                if (res.success) {
                    setIsSubscribed(false);
                    if (storageKey) localStorage.removeItem(storageKey);
                    toast({
                        title: "Alerta cancelada",
                        description: `Ya no recibirás avisos sobre ${productName}.`,
                    });
                }
            } else {
                const res = await subscribeToRestock(productId, productName);
                if (res.success) {
                    setIsSubscribed(true);
                    if (storageKey) localStorage.setItem(storageKey, "true");
                    toast({
                        title: "¡Aviso programado! 🔔",
                        description: res.message || `Te avisaremos apenas ${productName} vuelva a estar disponible.`,
                    });
                } else {
                    toast({
                        title: "Error",
                        description: res.error || "No se pudo activar el aviso.",
                    });
                }
            }
        } catch (err) {
            console.error("Error toggling restock alert", err);
            toast({
                title: "Error",
                description: "Ocurrió un error. Intenta nuevamente.",
            });
        } finally {
            setLoading(false);
        }
    };

    if (!mounted) {
        return (
            <Button
                variant="outline"
                size={compact ? "sm" : "default"}
                className={cn("w-full opacity-50", className)}
                disabled
            >
                <Bell className="h-4 w-4 mr-2" />
                Avisarme cuando haya stock
            </Button>
        );
    }

    return (
        <Button
            type="button"
            variant="outline"
            size={compact ? "sm" : "default"}
            disabled={loading}
            onClick={handleToggle}
            className={cn(
                "transition-all duration-300 font-bold border-2",
                isSubscribed 
                    ? "bg-emerald-50 border-emerald-500 text-emerald-700 hover:bg-emerald-100 hover:text-emerald-800" 
                    : "bg-amber-50 border-amber-300 text-amber-900 hover:bg-amber-100 hover:border-amber-400 shadow-xs",
                className
            )}
            title={isSubscribed ? "Hacé clic para cancelar el aviso" : "Hacé clic para que te avisemos cuando haya stock"}
        >
            {loading ? (
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            ) : isSubscribed ? (
                <Check className="h-4 w-4 mr-2 text-emerald-600" />
            ) : (
                <Bell className="h-4 w-4 mr-2 text-amber-600 animate-bounce" />
            )}
            {isSubscribed ? "✓ Te avisaremos cuando ingrese" : "Avisarme cuando haya stock"}
        </Button>
    );
}
