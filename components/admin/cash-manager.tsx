"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { CashMovement, CashMovementType, Order, PaymentMethod } from "@/types";
import {
    computeCashBalances,
    getMovementSignedAmount,
    isExpenseType,
    toArgentinaDayKey,
} from "@/lib/cash";
import {
    addCashMovementAction,
    deleteCashMovementAction,
    syncMpBalanceAction,
} from "@/app/actions/cash";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "@/components/ui/use-toast-simplified";
import {
    Banknote,
    Smartphone,
    Wallet,
    TrendingUp,
    Plus,
    Trash2,
    Loader2,
    FileText,
    ExternalLink,
    RefreshCw,
} from "lucide-react";

const TYPE_LABELS: Record<CashMovementType, { label: string; badge: string }> = {
    SUPPLIER_PAYMENT: { label: "Pago a Proveedor", badge: "bg-orange-100 text-orange-800 border-orange-200" },
    PERSONAL_EXPENSE: { label: "Gasto Personal", badge: "bg-rose-100 text-rose-800 border-rose-200" },
    OTHER_EXPENSE: { label: "Otro Gasto", badge: "bg-amber-100 text-amber-800 border-amber-200" },
    MP_YIELD: { label: "Rendimiento MP", badge: "bg-sky-100 text-sky-800 border-sky-200" },
    ADJUSTMENT: { label: "Ajuste / Saldo", badge: "bg-zinc-100 text-zinc-700 border-zinc-200" },
};

export function CashManager({
    initialOrders,
    initialMovements,
}: {
    initialOrders: Order[];
    initialMovements: CashMovement[];
}) {
    const [movements, setMovements] = useState<CashMovement[]>(initialMovements);
    const [viewScope, setViewScope] = useState<"TODAY" | "ALL">("TODAY");
    const [submitting, setSubmitting] = useState(false);

    // Form state
    const [type, setType] = useState<CashMovementType>("SUPPLIER_PAYMENT");
    const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("CASH");
    const [amount, setAmount] = useState("");
    const [amountCash, setAmountCash] = useState("");
    const [amountDigital, setAmountDigital] = useState("");
    const [description, setDescription] = useState("");
    const [supplier, setSupplier] = useState("");
    const [invoiceNumber, setInvoiceNumber] = useState("");
    const [invoiceUrl, setInvoiceUrl] = useState("");

    // Quick MP yield / balance sync
    const [mpYieldAmount, setMpYieldAmount] = useState("");
    const [realMpBalance, setRealMpBalance] = useState("");
    const [syncingMp, setSyncingMp] = useState(false);

    const balances = useMemo(
        () => computeCashBalances(initialOrders, movements),
        [initialOrders, movements]
    );

    const visibleEntries = useMemo(() => {
        type FeedEntry =
            | {
                  kind: "MOVEMENT";
                  key: string;
                  date: string;
                  movement: CashMovement;
                  paymentMethod: PaymentMethod;
                  signedAmount: number;
              }
            | {
                  kind: "SALE";
                  key: string;
                  date: string;
                  order: Order;
                  paymentMethod: "CASH" | "DIGITAL";
                  signedAmount: number;
              };

        const entries: FeedEntry[] = [];

        for (const m of movements) {
            entries.push({
                kind: "MOVEMENT",
                key: `m-${m.id}`,
                date: m.date,
                movement: m,
                paymentMethod: m.paymentMethod,
                signedAmount: getMovementSignedAmount(m),
            });
        }

        const validOrders = initialOrders.filter((o) => o.status !== "CANCELLED");
        for (const o of validOrders) {
            const hasSplit = o.paidCash !== undefined || o.paidDigital !== undefined;
            const cashAmt = hasSplit
                ? Number(o.paidCash) || 0
                : o.paymentMethod === "DIGITAL"
                ? 0
                : Number(o.total) || 0;
            const digitalAmt = hasSplit
                ? Number(o.paidDigital) || 0
                : o.paymentMethod === "DIGITAL"
                ? Number(o.total) || 0
                : 0;

            if (cashAmt > 0) {
                entries.push({
                    kind: "SALE",
                    key: `s-${o.id}-cash`,
                    date: o.createdAt,
                    order: o,
                    paymentMethod: "CASH",
                    signedAmount: cashAmt,
                });
            }
            if (digitalAmt > 0) {
                entries.push({
                    kind: "SALE",
                    key: `s-${o.id}-dig`,
                    date: o.createdAt,
                    order: o,
                    paymentMethod: "DIGITAL",
                    signedAmount: digitalAmt,
                });
            }
        }

        entries.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

        if (viewScope === "TODAY") {
            return entries.filter((e) => toArgentinaDayKey(e.date) === balances.todayKey);
        }
        return entries;
    }, [movements, initialOrders, viewScope, balances.todayKey]);

    const handleAddMovement = async (e: React.FormEvent) => {
        e.preventDefault();
        setSubmitting(true);

        const fd = new FormData();
        fd.set("type", type);
        fd.set("paymentMethod", type === "MP_YIELD" ? "DIGITAL" : paymentMethod);
        fd.set("amount", amount);
        fd.set("amountCash", amountCash);
        fd.set("amountDigital", amountDigital);
        fd.set("description", description);
        fd.set("supplier", supplier);
        fd.set("invoiceNumber", invoiceNumber);
        fd.set("invoiceUrl", invoiceUrl);

        const res = await addCashMovementAction(fd);
        setSubmitting(false);

        if (res.success) {
            const added = res.movements ?? [];
            setMovements((prev) => [...added, ...prev]);
            setAmount("");
            setAmountCash("");
            setAmountDigital("");
            setDescription("");
            setSupplier("");
            setInvoiceNumber("");
            setInvoiceUrl("");
            toast({
                title: added.length > 1 ? "Pago combinado registrado" : "Movimiento registrado",
                description:
                    added.length > 1
                        ? "Se descontaron ambas partes de Efectivo y Digital correctamente."
                        : "Se actualizó tu saldo de caja real.",
            });
        } else {
            toast({
                title: "Error",
                description: res.error || "No se pudo guardar el movimiento.",
            });
        }
    };

    const handleQuickMpYield = async (e: React.FormEvent) => {
        e.preventDefault();
        const val = parseFloat(mpYieldAmount);
        if (isNaN(val) || val <= 0) return;

        setSyncingMp(true);
        const fd = new FormData();
        fd.set("type", "MP_YIELD");
        fd.set("paymentMethod", "DIGITAL");
        fd.set("amount", String(val));
        fd.set("description", "Rendimiento diario Mercado Pago");
        const res = await addCashMovementAction(fd);
        setSyncingMp(false);

        if (res.success && res.movement) {
            setMovements((prev) => [res.movement!, ...prev]);
            setMpYieldAmount("");
            toast({
                title: "Rendimiento MP cargado",
                description: `Se sumaron $${Math.round(val).toLocaleString("es-AR")} a tu caja digital.`,
            });
        } else {
            toast({ title: "Error", description: res.error || "No se pudo cargar el rendimiento." });
        }
    };

    const handleSyncMpBalance = async (e: React.FormEvent) => {
        e.preventDefault();
        const val = parseFloat(realMpBalance);
        if (isNaN(val)) return;

        setSyncingMp(true);
        const res = await syncMpBalanceAction(val);
        setSyncingMp(false);

        if (res.success) {
            if (res.noChange) {
                toast({ title: "Caja alineada", description: res.message });
            } else if (res.movement) {
                setMovements((prev) => [res.movement!, ...prev]);
                setRealMpBalance("");
                const diffText =
                    (res.diff || 0) >= 0
                        ? `+$${Math.round(res.diff || 0).toLocaleString("es-AR")}`
                        : `-$${Math.round(Math.abs(res.diff || 0)).toLocaleString("es-AR")}`;
                toast({
                    title: "Mercado Pago actualizado",
                    description: `Se registró un ajuste de ${diffText} para igualar tu saldo real.`,
                });
            }
        } else {
            toast({ title: "Error", description: res.error || "No se pudo sincronizar el saldo." });
        }
    };

    const handleDelete = async (id: string) => {
        if (!confirm("¿Eliminar este movimiento de caja?")) return;
        const prev = movements;
        setMovements((curr) => curr.filter((m) => m.id !== id));
        const res = await deleteCashMovementAction(id);
        if (!res.success) {
            setMovements(prev);
            toast({ title: "Error", description: res.error || "No se pudo eliminar." });
        } else {
            toast({ title: "Movimiento eliminado", description: "El saldo se recalculó automáticamente." });
        }
    };

    return (
        <div className="space-y-6">
            {/* Balance Real Cards */}
            <div className="grid gap-6 md:grid-cols-3">
                {/* Física / Efectivo */}
                <Card className="rounded-[2rem] border-none shadow-xl bg-white overflow-hidden">
                    <CardHeader className="flex flex-row items-center justify-between pb-2">
                        <CardTitle className="text-[11px] font-black uppercase tracking-[0.2em] text-[#122241]">
                            Caja Física (Efectivo)
                        </CardTitle>
                        <div className="h-9 w-9 rounded-xl bg-green-100 text-green-700 flex items-center justify-center">
                            <Banknote className="h-5 w-5" />
                        </div>
                    </CardHeader>
                    <CardContent className="space-y-2">
                        <div className={`text-3xl font-black ${balances.cashBalance >= 0 ? "text-[#122241]" : "text-red-600"}`}>
                            ${Math.round(balances.cashBalance).toLocaleString("es-AR")}
                        </div>
                        <div className="text-[11px] font-bold text-zinc-500 flex justify-between border-t pt-2">
                            <span>Hoy ventas: <strong className="text-green-600">+${Math.round(balances.todayCashSales).toLocaleString("es-AR")}</strong></span>
                            <span>Gastos: <strong className="text-red-500">-${Math.round(balances.todayCashExpenses).toLocaleString("es-AR")}</strong></span>
                        </div>
                    </CardContent>
                </Card>

                {/* Virtual / Mercado Pago */}
                <Card className="rounded-[2rem] border-none shadow-xl bg-sky-50 border border-sky-100 overflow-hidden">
                    <CardHeader className="flex flex-row items-center justify-between pb-2">
                        <CardTitle className="text-[11px] font-black uppercase tracking-[0.2em] text-sky-900">
                            Caja Virtual (Digital / MP)
                        </CardTitle>
                        <div className="h-9 w-9 rounded-xl bg-sky-200 text-sky-800 flex items-center justify-center">
                            <Smartphone className="h-5 w-5" />
                        </div>
                    </CardHeader>
                    <CardContent className="space-y-2">
                        <div className={`text-3xl font-black ${balances.digitalBalance >= 0 ? "text-sky-950" : "text-red-600"}`}>
                            ${Math.round(balances.digitalBalance).toLocaleString("es-AR")}
                        </div>
                        <div className="text-[11px] font-bold text-sky-900/70 flex flex-wrap justify-between gap-1 border-t border-sky-200/60 pt-2">
                            <span>Hoy: <strong className="text-green-700">+${Math.round(balances.todayDigitalSales).toLocaleString("es-AR")}</strong></span>
                            <span>Rend: <strong className="text-sky-700">+${Math.round(balances.todayMpYield).toLocaleString("es-AR")}</strong></span>
                            <span>Gastos: <strong className="text-red-500">-${Math.round(balances.todayDigitalExpenses).toLocaleString("es-AR")}</strong></span>
                        </div>
                    </CardContent>
                </Card>

                {/* Total Real */}
                <Card className="rounded-[2rem] border-none shadow-xl bg-[#122241] text-white overflow-hidden relative">
                    <div className="absolute top-0 right-0 w-32 h-32 bg-[#facc15]/10 rounded-full blur-3xl -mr-12 -mt-12"></div>
                    <CardHeader className="flex flex-row items-center justify-between pb-2 relative z-10">
                        <CardTitle className="text-[11px] font-black uppercase tracking-[0.2em] text-[#facc15]">
                            Total Real en Caja
                        </CardTitle>
                        <div className="h-9 w-9 rounded-xl bg-white/10 text-[#facc15] flex items-center justify-center">
                            <Wallet className="h-5 w-5" />
                        </div>
                    </CardHeader>
                    <CardContent className="space-y-2 relative z-10">
                        <div className="text-3xl font-black text-white">
                            ${Math.round(balances.totalBalance).toLocaleString("es-AR")}
                        </div>
                        <p className="text-[11px] text-zinc-300 font-bold border-t border-white/10 pt-2">
                            Efectivo + Digital actual (no afecta Reportes mensuales de ingresos).
                        </p>
                    </CardContent>
                </Card>
            </div>

            {/* Mercado Pago Quick Daily Yield Card */}
            <Card className="rounded-3xl border-sky-200 shadow-lg bg-white overflow-hidden">
                <CardHeader className="bg-sky-600 text-white py-3.5 px-6">
                    <CardTitle className="text-sm font-black uppercase tracking-wider flex items-center gap-2">
                        <TrendingUp className="h-4 w-4 text-[#facc15]" />
                        Actualizar Rendimiento Diario de Mercado Pago
                    </CardTitle>
                </CardHeader>
                <CardContent className="p-5 grid gap-4 md:grid-cols-2">
                    <form onSubmit={handleQuickMpYield} className="flex flex-col gap-2 bg-sky-50/70 p-4 rounded-2xl border border-sky-100">
                        <label className="text-xs font-black text-[#122241]">
                            Opción A: Sumar rendimiento que te dio hoy ($)
                        </label>
                        <div className="flex gap-2">
                            <Input
                                type="number"
                                step="any"
                                min="0"
                                placeholder="Ej: 450"
                                value={mpYieldAmount}
                                onChange={(e) => setMpYieldAmount(e.target.value)}
                                className="h-10 bg-white rounded-xl font-bold"
                            />
                            <Button
                                type="submit"
                                disabled={syncingMp || !mpYieldAmount}
                                className="bg-sky-600 hover:bg-sky-700 text-white font-black rounded-xl h-10 px-4 cursor-pointer shrink-0"
                            >
                                {syncingMp ? <Loader2 className="h-4 w-4 animate-spin" /> : "Sumar"}
                            </Button>
                        </div>
                    </form>

                    <form onSubmit={handleSyncMpBalance} className="flex flex-col gap-2 bg-zinc-50 p-4 rounded-2xl border border-zinc-200">
                        <label className="text-xs font-black text-[#122241]">
                            Opción B: Escribir tu saldo real actual en MP ($)
                        </label>
                        <div className="flex gap-2">
                            <Input
                                type="number"
                                step="any"
                                placeholder="Ej: 158420"
                                value={realMpBalance}
                                onChange={(e) => setRealMpBalance(e.target.value)}
                                className="h-10 bg-white rounded-xl font-bold"
                            />
                            <Button
                                type="submit"
                                disabled={syncingMp || !realMpBalance}
                                className="bg-[#122241] hover:bg-[#122241]/90 text-[#facc15] font-black rounded-xl h-10 px-4 cursor-pointer shrink-0 gap-1.5"
                            >
                                <RefreshCw className="h-3.5 w-3.5" />
                                Igualar
                            </Button>
                        </div>
                    </form>
                </CardContent>
            </Card>

            <div className="grid gap-6 lg:grid-cols-5">
                {/* Form: Registrar Pago / Gasto / Ajuste */}
                <Card className="lg:col-span-2 rounded-3xl border-zinc-200 shadow-xl bg-white h-fit">
                    <CardHeader className="bg-[#122241] text-white py-4 px-6 rounded-t-3xl">
                        <CardTitle className="text-sm font-black uppercase tracking-wider flex items-center gap-2">
                            <Plus className="h-4 w-4 text-[#facc15]" />
                            Registrar Movimiento
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="p-5">
                        <form onSubmit={handleAddMovement} className="space-y-4">
                            <div className="space-y-1">
                                <label className="text-[11px] font-black uppercase text-[#122241]">Tipo de movimiento</label>
                                <select
                                    value={type}
                                    onChange={(e) => setType(e.target.value as CashMovementType)}
                                    className="w-full h-11 rounded-xl border border-zinc-200 bg-zinc-50 px-3 text-xs font-bold text-[#122241]"
                                >
                                    <option value="SUPPLIER_PAYMENT">Pago a Proveedor</option>
                                    <option value="PERSONAL_EXPENSE">Gasto Personal</option>
                                    <option value="OTHER_EXPENSE">Otro Gasto del Local</option>
                                    <option value="ADJUSTMENT">Ajuste / Saldo Inicial (+ o -)</option>
                                    <option value="MP_YIELD">Rendimiento Mercado Pago (+)</option>
                                </select>
                            </div>

                            {type !== "MP_YIELD" && (
                                <div className="space-y-1">
                                    <label className="text-[11px] font-black uppercase text-[#122241]">¿De qué caja salió / entra?</label>
                                    <div className="grid grid-cols-3 gap-1.5">
                                        <button
                                            type="button"
                                            onClick={() => setPaymentMethod("CASH")}
                                            className={`h-10 rounded-xl border text-[11px] font-black flex items-center justify-center gap-1 cursor-pointer transition-all ${
                                                paymentMethod === "CASH"
                                                    ? "bg-[#122241] text-[#facc15] border-[#122241]"
                                                    : "bg-zinc-50 text-zinc-600 border-zinc-200"
                                            }`}
                                        >
                                            <Banknote className="h-3.5 w-3.5" />
                                            Efectivo
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => setPaymentMethod("DIGITAL")}
                                            className={`h-10 rounded-xl border text-[11px] font-black flex items-center justify-center gap-1 cursor-pointer transition-all ${
                                                paymentMethod === "DIGITAL"
                                                    ? "bg-sky-600 text-white border-sky-600"
                                                    : "bg-zinc-50 text-zinc-600 border-zinc-200"
                                            }`}
                                        >
                                            <Smartphone className="h-3.5 w-3.5" />
                                            Digital
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => setPaymentMethod("COMBINED")}
                                            className={`h-10 rounded-xl border text-[11px] font-black flex items-center justify-center gap-1 cursor-pointer transition-all ${
                                                paymentMethod === "COMBINED"
                                                    ? "bg-[#facc15] text-[#122241] border-[#eab308]"
                                                    : "bg-zinc-50 text-zinc-600 border-zinc-200"
                                            }`}
                                        >
                                            Combinado
                                        </button>
                                    </div>
                                </div>
                            )}

                            {paymentMethod === "COMBINED" && type !== "MP_YIELD" ? (
                                <div className="space-y-2 bg-amber-50/70 p-3 rounded-2xl border border-amber-200">
                                    <div className="grid grid-cols-2 gap-2">
                                        <div className="space-y-1">
                                            <label className="text-[10px] font-black uppercase text-[#122241]">En Efectivo ($)</label>
                                            <Input
                                                type="number"
                                                step="any"
                                                min="0"
                                                value={amountCash}
                                                onChange={(e) => setAmountCash(e.target.value)}
                                                placeholder="Ej: 10000"
                                                className="h-10 rounded-xl bg-white font-black text-sm"
                                            />
                                        </div>
                                        <div className="space-y-1">
                                            <label className="text-[10px] font-black uppercase text-sky-900">En Digital / MP ($)</label>
                                            <Input
                                                type="number"
                                                step="any"
                                                min="0"
                                                value={amountDigital}
                                                onChange={(e) => setAmountDigital(e.target.value)}
                                                placeholder="Ej: 5000"
                                                className="h-10 rounded-xl bg-white font-black text-sm"
                                            />
                                        </div>
                                    </div>
                                    <p className="text-[11px] font-black text-[#122241] text-right">
                                        Total combinado: ${Math.round((parseFloat(amountCash) || 0) + (parseFloat(amountDigital) || 0)).toLocaleString("es-AR")}
                                    </p>
                                </div>
                            ) : (
                                <div className="space-y-1">
                                    <label className="text-[11px] font-black uppercase text-[#122241]">
                                        Monto ($) {type === "ADJUSTMENT" && "(negativo para restar)"}
                                    </label>
                                    <Input
                                        type="number"
                                        step="any"
                                        required
                                        value={amount}
                                        onChange={(e) => setAmount(e.target.value)}
                                        placeholder={type === "ADJUSTMENT" ? "Ej: 50000 o -1200" : "Ej: 15000"}
                                        className="h-11 rounded-xl bg-amber-50 border-amber-200 font-black text-base"
                                    />
                                </div>
                            )}

                            {type === "SUPPLIER_PAYMENT" && (
                                <>
                                    <div className="space-y-1">
                                        <label className="text-[11px] font-black uppercase text-[#122241]">Proveedor</label>
                                        <Input
                                            value={supplier}
                                            onChange={(e) => setSupplier(e.target.value)}
                                            placeholder="Ej: Distribuidora Norte"
                                            className="h-10 rounded-xl bg-zinc-50 text-xs"
                                        />
                                    </div>
                                    <div className="grid grid-cols-2 gap-2">
                                        <div className="space-y-1">
                                            <label className="text-[10px] font-black uppercase text-[#122241]">Nro. Factura (Opc.)</label>
                                            <Input
                                                value={invoiceNumber}
                                                onChange={(e) => setInvoiceNumber(e.target.value)}
                                                placeholder="Ej: 0001-00012345"
                                                className="h-10 rounded-xl bg-zinc-50 text-xs"
                                            />
                                        </div>
                                        <div className="space-y-1">
                                            <label className="text-[10px] font-black uppercase text-[#122241]">Link Factura (Opc.)</label>
                                            <Input
                                                value={invoiceUrl}
                                                onChange={(e) => setInvoiceUrl(e.target.value)}
                                                placeholder="https://drive..."
                                                className="h-10 rounded-xl bg-zinc-50 text-xs"
                                            />
                                        </div>
                                    </div>
                                </>
                            )}

                            <div className="space-y-1">
                                <label className="text-[11px] font-black uppercase text-[#122241]">Detalle / Motivo</label>
                                <Input
                                    value={description}
                                    onChange={(e) => setDescription(e.target.value)}
                                    placeholder={
                                        type === "SUPPLIER_PAYMENT"
                                            ? "Ej: Compra de resmas y lapiceras"
                                            : type === "PERSONAL_EXPENSE"
                                            ? "Ej: Café / retiro personal"
                                            : "Descripción breve..."
                                    }
                                    className="h-10 rounded-xl bg-zinc-50 text-xs"
                                />
                            </div>

                            <Button
                                type="submit"
                                disabled={submitting}
                                className="w-full h-11 bg-[#facc15] hover:bg-[#eab308] text-[#122241] font-black rounded-xl shadow-md cursor-pointer"
                            >
                                {submitting ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Plus className="h-4 w-4 mr-1.5" />}
                                Guardar en Caja
                            </Button>
                        </form>
                    </CardContent>
                </Card>

                {/* Movements List */}
                <Card className="lg:col-span-3 rounded-3xl border-zinc-200 shadow-xl bg-white overflow-hidden">
                    <CardHeader className="bg-zinc-50/70 border-b border-zinc-100 py-4 px-6 flex flex-row items-center justify-between gap-2">
                        <CardTitle className="text-sm font-black uppercase tracking-wider text-[#122241] flex items-center gap-2">
                            <FileText className="h-4 w-4 text-[#facc15]" />
                            Movimientos Registrados ({visibleEntries.length})
                        </CardTitle>
                        <div className="flex bg-zinc-200/70 p-1 rounded-xl text-[11px] font-black">
                            <button
                                type="button"
                                onClick={() => setViewScope("TODAY")}
                                className={`px-3 py-1 rounded-lg cursor-pointer ${
                                    viewScope === "TODAY" ? "bg-white text-[#122241] shadow-xs" : "text-zinc-500"
                                }`}
                            >
                                Hoy
                            </button>
                            <button
                                type="button"
                                onClick={() => setViewScope("ALL")}
                                className={`px-3 py-1 rounded-lg cursor-pointer ${
                                    viewScope === "ALL" ? "bg-white text-[#122241] shadow-xs" : "text-zinc-500"
                                }`}
                            >
                                Todos
                            </button>
                        </div>
                    </CardHeader>
                    <CardContent className="p-0 overflow-x-auto">
                        {visibleEntries.length === 0 ? (
                            <div className="py-16 text-center text-zinc-400 text-xs font-bold">
                                {viewScope === "TODAY"
                                    ? "Todavía no hay ingresos ni gastos registrados hoy."
                                    : "No hay movimientos registrados."}
                            </div>
                        ) : (
                            <table className="w-full text-left border-collapse text-xs">
                                <thead className="bg-zinc-50 border-b border-zinc-100 text-[10px] font-black uppercase tracking-wider text-zinc-500">
                                    <tr>
                                        <th className="py-3 px-4">Fecha / Tipo</th>
                                        <th className="py-3 px-4">Detalle</th>
                                        <th className="py-3 px-3 text-center">Caja</th>
                                        <th className="py-3 px-4 text-right">Monto</th>
                                        <th className="py-3 px-3"></th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-zinc-100">
                                    {visibleEntries.map((entry) => {
                                        if (entry.kind === "SALE") {
                                            const o = entry.order;
                                            const shortId = o.id.slice(0, 8);
                                            const displayName =
                                                o.customerName && o.customerName.trim() !== ""
                                                    ? o.customerName
                                                    : o.userEmail;
                                            return (
                                                <tr key={entry.key} className="hover:bg-green-50/50 transition-colors">
                                                    <td className="py-3 px-4 whitespace-nowrap">
                                                        <div className="font-bold text-zinc-500 text-[10px]">
                                                            {new Date(entry.date).toLocaleDateString("es-AR")}{" "}
                                                            {new Date(entry.date).toLocaleTimeString("es-AR", {
                                                                hour: "2-digit",
                                                                minute: "2-digit",
                                                            })}
                                                        </div>
                                                        <span className="inline-block mt-0.5 text-[9px] font-black uppercase px-2 py-0.5 rounded-full border bg-emerald-100 text-emerald-800 border-emerald-200">
                                                            Ingreso Venta
                                                        </span>
                                                    </td>
                                                    <td className="py-3 px-4">
                                                        <Link
                                                            href={`/admin/orders?search=${encodeURIComponent(shortId)}`}
                                                            className="group inline-flex flex-col"
                                                            title="Hacé clic para ver este pedido en la pestaña Pedidos"
                                                        >
                                                            <span className="font-black text-[#122241] group-hover:text-emerald-700 group-hover:underline flex items-center gap-1">
                                                                Venta #{shortId} — {displayName}
                                                                <ExternalLink className="h-3 w-3 opacity-50 group-hover:opacity-100" />
                                                            </span>
                                                            <span className="text-[10px] text-zinc-400 font-bold">
                                                                Click para ver detalle y saldo en Pedidos
                                                            </span>
                                                        </Link>
                                                    </td>
                                                    <td className="py-3 px-3 text-center">
                                                        <span className={`text-[9px] font-black uppercase px-2 py-0.5 rounded-full ${
                                                            entry.paymentMethod === "DIGITAL"
                                                                ? "bg-sky-100 text-sky-800"
                                                                : "bg-green-100 text-green-800"
                                                        }`}>
                                                            {entry.paymentMethod === "DIGITAL" ? "Digital" : "Efectivo"}
                                                        </span>
                                                    </td>
                                                    <td className="py-3 px-4 text-right font-black whitespace-nowrap text-green-600">
                                                        +${Math.round(entry.signedAmount).toLocaleString("es-AR")}
                                                    </td>
                                                    <td className="py-3 px-3 text-right">
                                                        <Link
                                                            href={`/admin/orders?search=${encodeURIComponent(shortId)}`}
                                                            className="h-7 w-7 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 inline-flex items-center justify-center"
                                                            title="Ver en Pedidos"
                                                        >
                                                            <ExternalLink className="h-3.5 w-3.5" />
                                                        </Link>
                                                    </td>
                                                </tr>
                                            );
                                        }

                                        const m = entry.movement;
                                        const meta = TYPE_LABELS[m.type] || TYPE_LABELS.OTHER_EXPENSE;
                                        const signed = entry.signedAmount;
                                        const isNeg = signed < 0;
                                        return (
                                            <tr key={entry.key} className="hover:bg-zinc-50">
                                                <td className="py-3 px-4 whitespace-nowrap">
                                                    <div className="font-bold text-zinc-500 text-[10px]">
                                                        {new Date(m.date).toLocaleDateString("es-AR")}{" "}
                                                        {new Date(m.date).toLocaleTimeString("es-AR", {
                                                            hour: "2-digit",
                                                            minute: "2-digit",
                                                        })}
                                                    </div>
                                                    <span className={`inline-block mt-0.5 text-[9px] font-black uppercase px-2 py-0.5 rounded-full border ${meta.badge}`}>
                                                        {meta.label}
                                                    </span>
                                                </td>
                                                <td className="py-3 px-4">
                                                    <p className="font-bold text-[#122241]">{m.description}</p>
                                                    {(m.supplier || m.invoiceNumber || m.invoiceUrl) && (
                                                        <div className="flex flex-wrap items-center gap-2 mt-0.5 text-[10px] text-zinc-500">
                                                            {m.supplier && <span>Prov: <strong>{m.supplier}</strong></span>}
                                                            {m.invoiceNumber && <span>Fact: <strong>{m.invoiceNumber}</strong></span>}
                                                            {m.invoiceUrl && (
                                                                <a
                                                                    href={m.invoiceUrl}
                                                                    target="_blank"
                                                                    rel="noopener noreferrer"
                                                                    className="inline-flex items-center gap-0.5 text-blue-600 font-bold hover:underline"
                                                                >
                                                                    Ver factura <ExternalLink className="h-3 w-3" />
                                                                </a>
                                                            )}
                                                        </div>
                                                    )}
                                                </td>
                                                <td className="py-3 px-3 text-center">
                                                    <span className={`text-[9px] font-black uppercase px-2 py-0.5 rounded-full ${
                                                        m.paymentMethod === "DIGITAL"
                                                            ? "bg-sky-100 text-sky-800"
                                                            : "bg-green-100 text-green-800"
                                                    }`}>
                                                        {m.paymentMethod === "DIGITAL" ? "Digital" : "Efectivo"}
                                                    </span>
                                                </td>
                                                <td className={`py-3 px-4 text-right font-black whitespace-nowrap ${
                                                    isNeg ? "text-red-600" : "text-green-600"
                                                }`}>
                                                    {isNeg ? "-" : "+"}${Math.round(Math.abs(signed)).toLocaleString("es-AR")}
                                                </td>
                                                <td className="py-3 px-3 text-right">
                                                    <button
                                                        type="button"
                                                        onClick={() => handleDelete(m.id)}
                                                        className="h-7 w-7 rounded-lg bg-red-50 hover:bg-red-100 text-red-400 hover:text-red-600 inline-flex items-center justify-center cursor-pointer"
                                                        title="Eliminar movimiento"
                                                    >
                                                        <Trash2 className="h-3.5 w-3.5" />
                                                    </button>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        )}
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}
