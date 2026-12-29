"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Order } from "@/types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { OrderStatusSelector } from "@/components/admin/order-status-selector";
import { addOrderPaymentAction, updateOrderPaymentDirectAction, convertCreditNoteToRemitoAction } from "@/app/actions/orders";
import { toast } from "@/components/ui/use-toast-simplified";
import {
    Search,
    Printer,
    Banknote,
    Smartphone,
    AlertCircle,
    CheckCircle2,
    PlusCircle,
    X,
    Loader2,
    Lock,
    Unlock,
    Edit,
} from "lucide-react";

function getOrderPaymentInfo(order: Order) {
    const hasSplit = order.paidCash !== undefined || order.paidDigital !== undefined;
    const paidCash = hasSplit
        ? Number(order.paidCash) || 0
        : order.paymentMethod === "DIGITAL"
        ? 0
        : Number(order.total) || 0;
    const paidDigital = hasSplit
        ? Number(order.paidDigital) || 0
        : order.paymentMethod === "DIGITAL"
        ? Number(order.total) || 0
        : 0;
    const totalPaid = paidCash + paidDigital;
    const balance = Math.max(0, (Number(order.total) || 0) - totalPaid);
    return { paidCash, paidDigital, totalPaid, balance };
}

export function OrdersManager({
    initialOrders,
    initialSearch = "",
}: {
    initialOrders: Order[];
    initialSearch?: string;
}) {
    const [orders, setOrders] = useState<Order[]>(initialOrders);
    const [search, setSearch] = useState(initialSearch);
    const [filterMode, setFilterMode] = useState<"ALL" | "OWING" | "PENDING">("ALL");

    // Payment modal state (ADD = sumar seña/saldo, EDIT = reemplazar Ef/Dig)
    const [payingOrder, setPayingOrder] = useState<Order | null>(null);
    const [paymentModalMode, setPaymentModalMode] = useState<"ADD" | "EDIT">("ADD");
    const [addCash, setAddCash] = useState("");
    const [addDigital, setAddDigital] = useState("");
    const [savingPay, setSavingPay] = useState(false);

    // Candado para pedidos ENTREGADOS (bloqueados por defecto)
    const [unlockedIds, setUnlockedIds] = useState<Set<string>>(new Set());

    const toggleLock = (orderId: string) => {
        setUnlockedIds((prev) => {
            const next = new Set(prev);
            if (next.has(orderId)) {
                next.delete(orderId);
            } else {
                next.add(orderId);
            }
            return next;
        });
    };

    const owingCount = useMemo(
        () => orders.filter((o) => o.status !== "CANCELLED" && getOrderPaymentInfo(o).balance > 0).length,
        [orders]
    );
    const pendingCount = useMemo(
        () => orders.filter((o) => o.status === "PENDING").length,
        [orders]
    );

    const filteredOrders = useMemo(() => {
        const q = search.trim().toLowerCase();
        return orders.filter((o) => {
            if (filterMode === "OWING") {
                if (o.status === "CANCELLED" || getOrderPaymentInfo(o).balance <= 0) return false;
            }
            if (filterMode === "PENDING" && o.status !== "PENDING") {
                return false;
            }
            if (!q) return true;
            return (
                (o.customerName || "").toLowerCase().includes(q) ||
                (o.userEmail || "").toLowerCase().includes(q) ||
                o.id.toLowerCase().includes(q) ||
                o.items.some((i) => i.productName.toLowerCase().includes(q))
            );
        });
    }, [orders, search, filterMode]);

    const handleConfirmPayment = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!payingOrder) return;

        const cashVal = Math.max(0, parseFloat(addCash) || 0);
        const digVal = Math.max(0, parseFloat(addDigital) || 0);
        if (paymentModalMode === "ADD" && cashVal <= 0 && digVal <= 0) {
            toast({ title: "Monto requerido", description: "Ingresá cuánto abona en Efectivo y/o Digital." });
            return;
        }

        setSavingPay(true);
        const res =
            paymentModalMode === "EDIT"
                ? await updateOrderPaymentDirectAction(payingOrder.id, cashVal, digVal)
                : await addOrderPaymentAction(payingOrder.id, cashVal, digVal);
        setSavingPay(false);

        if (res.success) {
            setOrders((prev) =>
                prev.map((o) =>
                    o.id === payingOrder.id
                        ? {
                              ...o,
                              paidCash: res.paidCash,
                              paidDigital: res.paidDigital,
                              paymentMethod: res.paymentMethod,
                          }
                        : o
                )
            );
            toast({
                title: paymentModalMode === "EDIT" ? "¡Pago corregido!" : "¡Pago registrado!",
                description:
                    paymentModalMode === "EDIT"
                        ? "Se movió el dinero a la caja correcta (Efectivo / Digital)."
                        : "Se actualizó el saldo del pedido y tu Caja Diaria.",
            });
            setPayingOrder(null);
            setAddCash("");
            setAddDigital("");
        } else {
            toast({ title: "Error", description: res.error || "No se pudo registrar el pago." });
        }
    };

    return (
        <div className="space-y-6">
            {/* Search & Filters */}
            <div className="flex flex-col md:flex-row gap-3 justify-between items-stretch md:items-center bg-white p-4 rounded-3xl shadow-md border border-zinc-100">
                <div className="relative flex-1 max-w-md">
                    <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400" />
                    <Input
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Buscar por nombre (ej: Juan Perez), email, producto o #ID..."
                        className="pl-10 h-11 rounded-2xl bg-zinc-50 border-zinc-200 text-xs font-medium"
                    />
                </div>
                <div className="flex flex-wrap bg-zinc-100 p-1 rounded-2xl text-xs font-black gap-1">
                    <button
                        type="button"
                        onClick={() => setFilterMode("ALL")}
                        className={`px-3 py-1.5 rounded-xl cursor-pointer transition-all ${
                            filterMode === "ALL" ? "bg-white text-[#122241] shadow-sm" : "text-zinc-500"
                        }`}
                    >
                        Todos ({orders.length})
                    </button>
                    <button
                        type="button"
                        onClick={() => setFilterMode("OWING")}
                        className={`px-3 py-1.5 rounded-xl cursor-pointer transition-all ${
                            filterMode === "OWING" ? "bg-amber-500 text-white shadow-sm" : "text-amber-700"
                        }`}
                    >
                        Con Saldo ({owingCount})
                    </button>
                    <button
                        type="button"
                        onClick={() => setFilterMode("PENDING")}
                        className={`px-3 py-1.5 rounded-xl cursor-pointer transition-all ${
                            filterMode === "PENDING" ? "bg-[#122241] text-[#facc15] shadow-sm" : "text-zinc-600"
                        }`}
                    >
                        Pendientes ({pendingCount})
                    </button>
                </div>
            </div>

            {/* Orders List */}
            {filteredOrders.length === 0 ? (
                <div className="bg-white rounded-3xl p-12 text-center border border-dashed border-zinc-200 text-sm text-zinc-400 font-bold">
                    No se encontraron pedidos con ese filtro o búsqueda.
                </div>
            ) : (
                <div className="grid gap-4">
                    {filteredOrders.map((order) => {
                        const { paidCash, paidDigital, totalPaid, balance } = getOrderPaymentInfo(order);
                        const isOwing = balance > 0 && order.status !== "CANCELLED";
                        const isDelivered = order.status === "DELIVERED";
                        const isUnlocked = !isDelivered || unlockedIds.has(order.id);
                        const isCreditNote = order.items.some((i) => i.quantity < 0);
                        const displayName =
                            order.customerName && order.customerName.trim() !== ""
                                ? order.customerName
                                : order.userEmail;

                        return (
                            <Card
                                key={order.id}
                                className={`rounded-3xl overflow-hidden shadow-md border ${
                                    isOwing ? "border-amber-300" : "border-zinc-100"
                                }`}
                            >
                                <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 bg-zinc-50/70 border-b border-zinc-100">
                                    <div>
                                        <div className="flex flex-wrap items-center gap-2">
                                            <CardTitle className="text-base font-black text-[#122241]">
                                                {displayName}
                                            </CardTitle>
                                            <span className="text-[10px] font-mono font-bold text-zinc-500 bg-zinc-200/70 px-2 py-0.5 rounded-full">
                                                #{order.id.slice(0, 8)}
                                            </span>
                                            {isCreditNote && (
                                                <span className="text-[10px] font-black uppercase bg-red-100 text-red-700 border border-red-200 px-2 py-0.5 rounded-full">
                                                    Nota de Crédito
                                                </span>
                                            )}
                                            {isOwing ? (
                                                <span className="inline-flex items-center gap-1 text-[10px] font-black uppercase bg-amber-100 text-amber-800 border border-amber-300 px-2.5 py-0.5 rounded-full">
                                                    <AlertCircle className="h-3 w-3" />
                                                    Debe ${Math.round(balance).toLocaleString("es-AR")}
                                                </span>
                                            ) : order.status !== "CANCELLED" ? (
                                                <span className="inline-flex items-center gap-1 text-[10px] font-black uppercase bg-green-100 text-green-700 border border-green-200 px-2.5 py-0.5 rounded-full">
                                                    <CheckCircle2 className="h-3 w-3" />
                                                    Pago completo
                                                </span>
                                            ) : null}
                                        </div>
                                        <p className="text-xs text-zinc-500 mt-0.5">
                                            {order.userEmail} · {new Date(order.createdAt).toLocaleString("es-AR")}
                                        </p>
                                    </div>
                                    <div className="flex flex-wrap items-center gap-2">
                                        {isDelivered && (
                                            <button
                                                type="button"
                                                onClick={() => toggleLock(order.id)}
                                                className={`h-9 px-3 rounded-xl border text-xs font-black inline-flex items-center gap-1.5 cursor-pointer transition-all ${
                                                    isUnlocked
                                                        ? "bg-amber-100 text-amber-900 border-amber-300 hover:bg-amber-200"
                                                        : "bg-zinc-200 text-zinc-700 border-zinc-300 hover:bg-zinc-300"
                                                }`}
                                                title={
                                                    isUnlocked
                                                        ? "Hacé clic para volver a cerrar el candado"
                                                        : "Abrir candado para editar el pago o estado de este pedido entregado"
                                                }
                                            >
                                                {isUnlocked ? (
                                                    <>
                                                        <Unlock className="h-3.5 w-3.5" />
                                                        Abierto
                                                    </>
                                                ) : (
                                                    <Lock className="h-3.5 w-3.5" />
                                                )}
                                            </button>
                                        )}
                                        {isUnlocked && isCreditNote && (
                                            <Button
                                                size="sm"
                                                onClick={async () => {
                                                    if (!confirm("¿Convertir esta Nota de Crédito a Remito (venta)? Esto corregirá la ganancia y ajustará el stock.")) return;
                                                    const res = await convertCreditNoteToRemitoAction(order.id);
                                                    if (res.success && res.items) {
                                                        setOrders((prev) =>
                                                            prev.map((o) =>
                                                                o.id === order.id
                                                                    ? { ...o, items: res.items!, profit: res.profit! }
                                                                    : o
                                                            )
                                                        );
                                                        toast({
                                                            title: "¡Convertido a Remito!",
                                                            description: "Se corrigieron las cantidades, la ganancia y el stock."
                                                        });
                                                    } else {
                                                        toast({
                                                            title: "Error",
                                                            description: res.error || "No se pudo convertir."
                                                        });
                                                    }
                                                }}
                                                className="rounded-xl gap-1.5 cursor-pointer bg-emerald-600 hover:bg-emerald-700 text-white font-black"
                                            >
                                                Convertir a Remito
                                            </Button>
                                        )}
                                        {isUnlocked && (
                                            <Button
                                                size="sm"
                                                variant="outline"
                                                onClick={() => {
                                                    setPayingOrder(order);
                                                    setPaymentModalMode("EDIT");
                                                    setAddCash(String(Math.round(paidCash)));
                                                    setAddDigital(String(Math.round(paidDigital)));
                                                }}
                                                className="rounded-xl gap-1.5 cursor-pointer bg-white text-[#122241] border-zinc-300 hover:bg-zinc-100 font-bold"
                                                title="Corregir cuánto entró en Efectivo vs Digital"
                                            >
                                                <Edit className="h-3.5 w-3.5" />
                                                Editar Pago
                                            </Button>
                                        )}
                                        {isOwing && isUnlocked && (
                                            <Button
                                                size="sm"
                                                onClick={() => {
                                                    setPayingOrder(order);
                                                    setPaymentModalMode("ADD");
                                                    setAddCash(String(Math.round(balance)));
                                                    setAddDigital("");
                                                }}
                                                className="bg-[#facc15] hover:bg-[#eab308] text-[#122241] font-black rounded-xl gap-1.5 cursor-pointer"
                                            >
                                                <PlusCircle className="h-4 w-4" />
                                                Registrar Pago
                                            </Button>
                                        )}
                                        <Link href={`/orders/${order.id}/print`}>
                                            <Button variant="outline" size="sm" className="rounded-xl gap-1.5 cursor-pointer">
                                                <Printer className="h-3.5 w-3.5" />
                                                Imprimir Remito
                                            </Button>
                                        </Link>
                                        <div className="w-40">
                                            <OrderStatusSelector
                                                order={order}
                                                disabled={!isUnlocked}
                                                onStatusChange={(newStatus) => {
                                                    setOrders((prev) =>
                                                        prev.map((o) =>
                                                            o.id === order.id ? { ...o, status: newStatus } : o
                                                        )
                                                    );
                                                    if (newStatus === "DELIVERED") {
                                                        setUnlockedIds((prev) => {
                                                            const next = new Set(prev);
                                                            next.delete(order.id);
                                                            return next;
                                                        });
                                                    }
                                                }}
                                            />
                                        </div>
                                    </div>
                                </CardHeader>

                                <CardContent className="pt-4 space-y-3 text-white">
                                    <ul className="text-sm space-y-1.5">
                                        {order.items.map((item, idx) => (
                                            <li key={idx} className="flex justify-between gap-4">
                                                <span className="font-semibold text-white">
                                                    {item.quantity} x {item.productName}
                                                </span>
                                                <span className="text-zinc-200 font-bold whitespace-nowrap">
                                                    ${Math.round(item.priceAtPurchase * item.quantity).toLocaleString("es-AR")}
                                                </span>
                                            </li>
                                        ))}
                                    </ul>

                                    <div className="mt-3 flex flex-wrap justify-between items-center gap-3 border-t border-white/15 pt-3">
                                        <div className="flex flex-wrap items-center gap-2 text-[11px] font-black">
                                            <span className="bg-emerald-500/20 text-emerald-300 px-2.5 py-1 rounded-lg border border-emerald-400/30 uppercase">
                                                Ganancia: ${Math.round(order.profit || 0).toLocaleString("es-AR")} (
                                                {order.total > 0 ? (((order.profit || 0) / order.total) * 100).toFixed(1) : 0}%)
                                            </span>
                                            {paidCash > 0 && (
                                                <span className="inline-flex items-center gap-1 bg-zinc-100 text-[#122241] px-2.5 py-1 rounded-lg">
                                                    <Banknote className="h-3 w-3 text-green-600" />
                                                    Ef: ${Math.round(paidCash).toLocaleString("es-AR")}
                                                </span>
                                            )}
                                            {paidDigital > 0 && (
                                                <span className="inline-flex items-center gap-1 bg-sky-100 text-sky-900 px-2.5 py-1 rounded-lg">
                                                    <Smartphone className="h-3 w-3 text-sky-600" />
                                                    Dig: ${Math.round(paidDigital).toLocaleString("es-AR")}
                                                </span>
                                            )}
                                            {totalPaid === 0 && (
                                                <span className="text-zinc-300">Sin pagos registrados</span>
                                            )}
                                        </div>

                                        <div className="text-right">
                                            <div className="font-black text-lg text-white">
                                                Total: ${Math.round(order.total).toLocaleString("es-AR")}
                                            </div>
                                            {isOwing && (
                                                <div className="text-xs font-black text-amber-300">
                                                    Pagado: ${Math.round(totalPaid).toLocaleString("es-AR")} · Falta: ${Math.round(balance).toLocaleString("es-AR")}
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </CardContent>
                            </Card>
                        );
                    })}
                </div>
            )}

            {/* Modal: Registrar o Editar Pago */}
            {payingOrder && (() => {
                const { totalPaid, balance } = getOrderPaymentInfo(payingOrder);
                const cashVal = Math.max(0, parseFloat(addCash) || 0);
                const digVal = Math.max(0, parseFloat(addDigital) || 0);
                const remaining =
                    paymentModalMode === "EDIT"
                        ? Math.max(0, payingOrder.total - (cashVal + digVal))
                        : Math.max(0, balance - (cashVal + digVal));

                return (
                    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                        <div className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl space-y-4 border border-zinc-200">
                            <div className="flex items-center justify-between border-b pb-3">
                                <h3 className="text-lg font-black text-[#122241] uppercase">
                                    {paymentModalMode === "EDIT" ? "Editar Medio / Monto de Pago" : "Registrar Pago"}
                                </h3>
                                <button
                                    onClick={() => setPayingOrder(null)}
                                    className="h-8 w-8 rounded-full bg-zinc-100 hover:bg-zinc-200 flex items-center justify-center text-zinc-500"
                                >
                                    <X className="h-4 w-4" />
                                </button>
                            </div>

                            <div className="bg-zinc-50 rounded-2xl p-3 text-xs space-y-1 border border-zinc-100">
                                <p className="font-black text-[#122241] text-sm">
                                    {payingOrder.customerName || payingOrder.userEmail}
                                </p>
                                <p className="text-zinc-500">Pedido #{payingOrder.id.slice(0, 8)}</p>
                                <div className="flex justify-between pt-2 border-t font-bold text-[#122241]">
                                    <span>Total: ${Math.round(payingOrder.total).toLocaleString("es-AR")}</span>
                                    <span>Pagado: ${Math.round(totalPaid).toLocaleString("es-AR")}</span>
                                    <span className="text-amber-700 font-black">Debe: ${Math.round(balance).toLocaleString("es-AR")}</span>
                                </div>
                            </div>

                            <form onSubmit={handleConfirmPayment} className="space-y-4">
                                <div className="grid grid-cols-2 gap-3">
                                    <div className="space-y-1">
                                        <label className="text-[11px] font-black uppercase text-[#122241]">Efectivo ($)</label>
                                        <Input
                                            type="number"
                                            step="any"
                                            min="0"
                                            value={addCash}
                                            onChange={(e) => setAddCash(e.target.value)}
                                            placeholder="0"
                                            className="h-11 rounded-xl font-black bg-white text-[#122241] border-zinc-300"
                                        />
                                    </div>
                                    <div className="space-y-1">
                                        <label className="text-[11px] font-black uppercase text-sky-900">Digital / MP ($)</label>
                                        <Input
                                            type="number"
                                            step="any"
                                            min="0"
                                            value={addDigital}
                                            onChange={(e) => setAddDigital(e.target.value)}
                                            placeholder="0"
                                            className="h-11 rounded-xl font-black bg-white text-[#122241] border-zinc-300"
                                        />
                                    </div>
                                </div>

                                <div className="flex justify-between items-center p-3 rounded-2xl bg-amber-50 border border-amber-200 text-xs font-black">
                                    <span className="text-[#122241]">Nuevo saldo restante:</span>
                                    <span className={remaining > 0 ? "text-amber-700" : "text-green-700"}>
                                        {remaining > 0
                                            ? `$${Math.round(remaining).toLocaleString("es-AR")}`
                                            : "✓ Saldo en $0 (Pago Completo)"}
                                    </span>
                                </div>

                                <div className="flex gap-2">
                                    <Button
                                        type="button"
                                        variant="outline"
                                        onClick={() => setPayingOrder(null)}
                                        className="flex-1 rounded-xl h-11 bg-zinc-100 text-[#122241] hover:bg-zinc-200 border-zinc-200 font-bold"
                                    >
                                        Cancelar
                                    </Button>
                                    <Button
                                        type="submit"
                                        disabled={savingPay}
                                        className="flex-1 bg-[#122241] hover:bg-[#122241]/90 text-[#facc15] font-black rounded-xl h-11 cursor-pointer"
                                    >
                                        {savingPay ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : null}
                                        Confirmar Pago
                                    </Button>
                                </div>
                            </form>
                        </div>
                    </div>
                );
            })()}
        </div>
    );
}
