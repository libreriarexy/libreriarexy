"use client";

import { useState, useMemo, useEffect } from "react";
import { Product, OrderItem, User as DBUser, PrintSupply, PrintRate, PaymentMethod } from "@/types";
import { calculatePrintRateCost, calculateTierPrice, getTierForQuantity } from "@/lib/printing";
import { createOrder } from "@/app/actions/orders";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
    Search,
    Trash2,
    Plus,
    Printer,
    Calculator,
    CheckCircle,
    Package,
    Store,
    User as UserIcon,
    Calendar,
    Loader2,
    FileText,
    ChevronDown,
    X,
    Percent,
    TrendingUp,
    Banknote,
    Smartphone
} from "lucide-react";
import { toast } from "@/components/ui/use-toast-simplified";

interface POSItem extends OrderItem {
    stock: number;
    cost: number;
    isPrint?: boolean;
    printRate?: PrintRate;
    customPriceOverride?: boolean;
}

type DocumentType = "REMITO" | "NOTA_CREDITO" | "PRESUPUESTO";

export function POSSystem({
    products,
    users,
    printSupplies = [],
    printRates = []
}: {
    products: Product[],
    users: DBUser[],
    printSupplies?: PrintSupply[],
    printRates?: PrintRate[]
}) {
    const [search, setSearch] = useState("");
    const [catalogTab, setCatalogTab] = useState<"PRODUCTS" | "PRINTING">("PRODUCTS");
    const [cart, setCart] = useState<POSItem[]>([]);
    const [loading, setLoading] = useState(false);
    const [docType, setDocType] = useState<DocumentType>("REMITO");
    const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("CASH");
    const [paidCashInput, setPaidCashInput] = useState<string>("");
    const [paidDigitalInput, setPaidDigitalInput] = useState<string>("");
    const [userSearch, setUserSearch] = useState("");
    const [selectedUser, setSelectedUser] = useState<DBUser | null>(null);
    const [isPrinting, setIsPrinting] = useState(false);
    const [showUserDropdown, setShowUserDropdown] = useState(false);
    const [discount, setDiscount] = useState<number>(0);
    const [controlNumber, setControlNumber] = useState<string>("----");
    const [currentDate, setCurrentDate] = useState<string>("");

    useEffect(() => {
        setControlNumber(String(Math.floor(1000 + Math.random() * 9000)));
        setCurrentDate(
            new Date().toLocaleDateString('es-AR', {
                day: '2-digit',
                month: '2-digit',
                year: 'numeric',
                hour: '2-digit',
                minute: '2-digit'
            })
        );
    }, []);

    // Filter products for search (mostrar todos los resultados reales)
    const filteredProducts = useMemo(() => {
        const q = search.trim().toLowerCase();
        if (!q) return [];
        return products.filter(p =>
            p.name.toLowerCase().includes(q) ||
            p.id.toLowerCase().includes(q)
        );
    }, [search, products]);

    // Filter print rates
    const filteredPrintRates = useMemo(() => {
        const active = printRates.filter(r => r.active);
        const q = search.trim().toLowerCase();
        if (!q) return active;
        return active.filter(r =>
            r.name.toLowerCase().includes(q) ||
            r.group.toLowerCase().includes(q)
        );
    }, [search, printRates]);

    // Filter users for search
    const filteredUsers = useMemo(() => {
        if (!userSearch.trim()) return [];
        return users.filter(u =>
            u.name.toLowerCase().includes(userSearch.toLowerCase()) ||
            u.email.toLowerCase().includes(userSearch.toLowerCase())
        ).slice(0, 5);
    }, [userSearch, users]);

    const addToCart = (product: Product) => {
        const existing = cart.find(item => item.productId === product.id);
        if (existing) {
            setCart(cart.map(item =>
                item.productId === product.id
                    ? { ...item, quantity: item.quantity + 1 }
                    : item
            ));
        } else {
            setCart([...cart, {
                productId: product.id,
                productName: product.name,
                quantity: 1,
                priceAtPurchase: product.price,
                costAtPurchase: product.cost, // snapshot for OrderItem
                cost: product.cost, // for local calc
                stock: product.stock
            }]);
        }
        setSearch("");
    };

    const addPrintRateToCart = (rate: PrintRate) => {
        const printProductId = `PRINT:${rate.id}`;
        const { totalCost } = calculatePrintRateCost(rate, printSupplies);
        const existing = cart.find(item => item.productId === printProductId);

        if (existing) {
            const nextQty = existing.quantity + 1;
            const tier = getTierForQuantity(rate, totalCost, nextQty);
            setCart(cart.map(item =>
                item.productId === printProductId
                    ? {
                        ...item,
                        quantity: nextQty,
                        priceAtPurchase: item.customPriceOverride ? item.priceAtPurchase : tier.price
                    }
                    : item
            ));
        } else {
            const tier = getTierForQuantity(rate, totalCost, 1);
            setCart([...cart, {
                productId: printProductId,
                productName: rate.name,
                quantity: 1,
                priceAtPurchase: tier.price,
                costAtPurchase: Number(totalCost.toFixed(2)),
                cost: totalCost,
                stock: 0,
                isPrint: true,
                printRate: rate,
                customPriceOverride: false
            }]);
        }
    };

    const updateQuantity = (id: string, qty: number) => {
        const newQty = Math.max(0, qty);

        if (newQty === 0) {
            setCart(cart.filter(item => item.productId !== id));
        } else {
            setCart(cart.map(item => {
                if (item.productId !== id) return item;
                if (item.isPrint && item.printRate && !item.customPriceOverride) {
                    const { totalCost } = calculatePrintRateCost(item.printRate, printSupplies);
                    const tier = getTierForQuantity(item.printRate, totalCost, newQty);
                    return { ...item, quantity: newQty, priceAtPurchase: tier.price };
                }
                return { ...item, quantity: newQty };
            }));
        }
    };

    const updateItemName = (id: string, productName: string) => {
        setCart(cart.map(item => item.productId === id ? { ...item, productName } : item));
    };

    const updateItemPrice = (id: string, price: number) => {
        const validPrice = isNaN(price) ? 0 : Math.max(0, price);
        setCart(cart.map(item =>
            item.productId === id
                ? { ...item, priceAtPurchase: validPrice, customPriceOverride: true }
                : item
        ));
    };

    const subtotal = cart.reduce((acc, item) => acc + (item.priceAtPurchase * item.quantity), 0);
    const discountAmount = (subtotal * discount) / 100;
    const total = subtotal - discountAmount;

    const totalCost = cart.reduce((acc, item) => acc + (item.cost * item.quantity), 0);
    const estimatedProfit = total - totalCost;
    const estimatedProfitNoDiscount = subtotal - totalCost;

    const effectivePaidCash =
        paymentMethod === "COMBINED"
            ? Math.max(0, parseFloat(paidCashInput) || 0)
            : paymentMethod === "CASH"
            ? total
            : 0;
    const effectivePaidDigital =
        paymentMethod === "COMBINED"
            ? Math.max(0, parseFloat(paidDigitalInput) || 0)
            : paymentMethod === "DIGITAL"
            ? total
            : 0;
    const effectiveTotalPaid = effectivePaidCash + effectivePaidDigital;
    const pendingBalance = Math.max(0, total - effectiveTotalPaid);

    const handleProcess = async () => {
        if (cart.length === 0) return;
        setLoading(true);

        const userId = selectedUser?.id || "CONSUMIDOR_FINAL_LOCAL";
        const userEmail = selectedUser?.email || "anonimo@webrexy.com";
        const customerName = selectedUser?.name || userSearch.trim() || "CONSUMIDOR FINAL";

        // If it's a Budget (Presupuesto), we don't deduct stock.
        // For Note of Credit (Nota de Crédito), stock goes UP.
        const itemsToProcess = cart.map(item => ({
            ...item,
            quantity: docType === "NOTA_CREDITO" ? -item.quantity : item.quantity
        }));

        const result = await createOrder(
            itemsToProcess.map(({ stock, cost, isPrint, printRate, customPriceOverride, ...rest }) => rest),
            total,
            userId,
            userEmail,
            {
                skipStockCheck: true,
                skipStockDeduction: docType === "PRESUPUESTO",
                paymentMethod,
                customerName,
                paidCash: docType === "PRESUPUESTO" ? 0 : effectivePaidCash,
                paidDigital: docType === "PRESUPUESTO" ? 0 : effectivePaidDigital
            }
        );

        if (result.success) {
            toast({
                title: `${docType} registrado`,
                description:
                    pendingBalance > 0 && docType !== "PRESUPUESTO"
                        ? `Orden #${result.orderId?.slice(0, 8)} guardada (${customerName}). Saldo pendiente: $${Math.round(pendingBalance).toLocaleString("es-AR")}.`
                        : `Orden #${result.orderId?.slice(0, 8)} creada exitosamente.`
            });
            setCart([]);
            setSelectedUser(null);
            setUserSearch("");
            setPaidCashInput("");
            setPaidDigitalInput("");
            setPaymentMethod("CASH");
        } else {
            toast({ title: "Error", description: result.error || "No se pudo procesar la operación." });
        }
        setLoading(false);
    };

    const handlePrint = () => {
        window.print();
    };

    return (
        <div className="grid gap-6 lg:grid-cols-3">
            {/* Main Invoice Section */}
            <div className={`lg:col-span-2 space-y-6 ${isPrinting ? 'col-span-3' : ''}`}>
                <div className="bg-white rounded-[2.5rem] shadow-2xl border border-zinc-100 overflow-hidden print:shadow-none print:border-none print-section relative">

                    {/* Header: Document Type and Basic Info */}
                    <div className="bg-[#122241] p-8 print:p-4 text-white relative">
                        {/* Watermark/Background Decoration */}
                        <div className="absolute top-0 right-0 w-64 h-64 bg-[#facc15]/5 rounded-full blur-3xl -mr-32 -mt-32 print:hidden"></div>

                        <div className="flex flex-col md:flex-row print:flex-row justify-between items-start print:items-center gap-6 print:gap-4 relative z-10">
                            <div className="space-y-4 w-full md:w-auto">
                                <div className="flex items-center gap-3">
                                    <div className="h-10 w-10 rounded-xl bg-[#facc15] flex items-center justify-center text-[#122241] shadow-lg">
                                        <FileText className="h-5 w-5" />
                                    </div>
                                    <div className="flex flex-col">
                                        <span className="text-[10px] font-black uppercase tracking-[0.2em] text-[#facc15]">Tipo de Comprobante</span>
                                        <div className="flex items-center gap-2 group cursor-pointer print:hidden" onClick={() => setShowUserDropdown(!showUserDropdown)}>
                                            <select
                                                value={docType}
                                                onChange={(e) => setDocType(e.target.value as DocumentType)}
                                                className="bg-transparent border-none text-2xl font-black uppercase tracking-tight p-0 focus:ring-0 cursor-pointer appearance-none"
                                            >
                                                <option value="REMITO" className="text-[#122241]">REMITO</option>
                                                <option value="NOTA_CREDITO" className="text-[#122241]">NOTA DE CRÉDITO</option>
                                                <option value="PRESUPUESTO" className="text-[#122241]">PRESUPUESTO</option>
                                            </select>
                                            <ChevronDown className="h-5 w-5 text-[#facc15] print:hidden" />
                                        </div>
                                        <div className="hidden print:block text-2xl font-black uppercase tracking-tight">
                                            {docType.replace("_", " ")}
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <div className="text-right space-y-1 w-full md:w-auto flex flex-col items-end">
                                <img
                                    src="/logo-rexy.png"
                                    alt="Librería Rexy"
                                    className="h-12 md:h-14 w-auto object-contain mb-1"
                                />
                                <h3 className="text-[#facc15] font-black text-xl uppercase tracking-tighter">Librería Rexy</h3>
                                <p className="text-zinc-400 text-xs font-bold uppercase tracking-widest">Nro de Control: #881-{controlNumber}</p>
                                <div className="flex items-center justify-end gap-2 text-zinc-300 text-xs mt-2 bg-white/5 py-1 px-3 rounded-full inline-flex">
                                    <Calendar className="h-3 w-3 text-[#facc15]" />
                                    {currentDate}
                                </div>
                            </div>
                        </div>

                        {/* Selection Row: Client info */}
                        <div className="mt-10 print:mt-4 grid grid-cols-1 md:grid-cols-2 print:grid-cols-2 gap-8 print:gap-4 border-t border-white/10 pt-8 print:pt-3">
                            <div className="space-y-2">
                                <p className="text-[10px] font-black text-[#facc15] uppercase tracking-[0.2em]">Condición de Venta / Medio de Pago</p>
                                <div className="flex flex-wrap gap-2 print:hidden">
                                    <button
                                        type="button"
                                        onClick={() => setPaymentMethod("CASH")}
                                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[10px] font-black uppercase transition-all cursor-pointer ${
                                            paymentMethod === "CASH"
                                                ? "bg-[#facc15] text-[#122241] shadow-md"
                                                : "bg-white/10 text-white hover:bg-white/20"
                                        }`}
                                    >
                                        <Banknote className="h-3.5 w-3.5" />
                                        Efectivo
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setPaymentMethod("DIGITAL")}
                                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[10px] font-black uppercase transition-all cursor-pointer ${
                                            paymentMethod === "DIGITAL"
                                                ? "bg-sky-400 text-[#122241] shadow-md"
                                                : "bg-white/10 text-white hover:bg-white/20"
                                        }`}
                                    >
                                        <Smartphone className="h-3.5 w-3.5" />
                                        Digital / MP
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setPaymentMethod("COMBINED")}
                                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[10px] font-black uppercase transition-all cursor-pointer ${
                                            paymentMethod === "COMBINED"
                                                ? "bg-emerald-400 text-[#122241] shadow-md"
                                                : "bg-white/10 text-white hover:bg-white/20"
                                        }`}
                                    >
                                        Combinado / Seña
                                    </button>
                                </div>
                                {paymentMethod === "COMBINED" && (
                                    <div className="mt-2 p-2.5 rounded-xl bg-white/10 border border-white/20 space-y-2 print:hidden">
                                        <div className="grid grid-cols-2 gap-2">
                                            <div>
                                                <label className="text-[9px] font-black uppercase text-zinc-300">Pagado Efectivo ($)</label>
                                                <Input
                                                    type="number"
                                                    step="any"
                                                    min="0"
                                                    value={paidCashInput}
                                                    onChange={(e) => setPaidCashInput(e.target.value)}
                                                    placeholder="0"
                                                    className="h-8 bg-white text-[#122241] font-black text-xs rounded-lg mt-0.5"
                                                />
                                            </div>
                                            <div>
                                                <label className="text-[9px] font-black uppercase text-sky-200">Pagado Digital / MP ($)</label>
                                                <Input
                                                    type="number"
                                                    step="any"
                                                    min="0"
                                                    value={paidDigitalInput}
                                                    onChange={(e) => setPaidDigitalInput(e.target.value)}
                                                    placeholder="0"
                                                    className="h-8 bg-white text-[#122241] font-black text-xs rounded-lg mt-0.5"
                                                />
                                            </div>
                                        </div>
                                        <div className="flex justify-between text-[10px] font-black">
                                            <span className="text-emerald-300">Pagado: ${Math.round(effectiveTotalPaid).toLocaleString("es-AR")}</span>
                                            <span className={pendingBalance > 0 ? "text-[#facc15]" : "text-emerald-300"}>
                                                {pendingBalance > 0
                                                    ? `Debe: $${Math.round(pendingBalance).toLocaleString("es-AR")}`
                                                    : "✓ Pago Completo"}
                                            </span>
                                        </div>
                                    </div>
                                )}
                                <div className="hidden print:flex gap-2">
                                    <span className="px-3 py-1 rounded-lg bg-[#facc15] text-[#122241] text-[10px] font-black uppercase">Consumidor Final</span>
                                    <span className="px-3 py-1 rounded-lg bg-white/10 text-white text-[10px] font-black uppercase">
                                        {paymentMethod === "DIGITAL"
                                            ? "Digital / MP"
                                            : paymentMethod === "COMBINED"
                                            ? `Pagado $${Math.round(effectiveTotalPaid).toLocaleString("es-AR")}${pendingBalance > 0 ? ` · Resta $${Math.round(pendingBalance).toLocaleString("es-AR")}` : ""}`
                                            : "Efectivo"}
                                    </span>
                                </div>
                            </div>

                            <div className="space-y-2 relative">
                                <p className="text-[10px] font-black text-[#facc15] uppercase tracking-[0.2em]">Cliente / Destinatario</p>

                                {selectedUser ? (
                                    <div className="flex items-center justify-between bg-white/10 p-2 rounded-xl border border-white/20">
                                        <div className="flex items-center gap-3">
                                            <div className="h-8 w-8 rounded-full bg-[#facc15] flex items-center justify-center text-[#122241] text-xs font-black">
                                                {selectedUser.name[0].toUpperCase()}
                                            </div>
                                            <div className="flex flex-col">
                                                <span className="text-sm font-bold uppercase tracking-tight">{selectedUser.name}</span>
                                                <span className="text-[9px] text-zinc-400 font-medium">{selectedUser.email}</span>
                                            </div>
                                        </div>
                                        <button
                                            onClick={() => { setSelectedUser(null); setUserSearch(""); }}
                                            className="p-1 hover:bg-white/10 rounded-full transition-colors print:hidden"
                                        >
                                            <X className="h-4 w-4" />
                                        </button>
                                    </div>
                                ) : (
                                    <div className="relative print:hidden">
                                        <div className="relative">
                                            <Input
                                                placeholder="Nombre o buscar registrado..."
                                                value={userSearch}
                                                onChange={(e) => {
                                                    setUserSearch(e.target.value);
                                                    setShowUserDropdown(true);
                                                }}
                                                className="bg-white/5 border-white/20 text-white focus:ring-[#facc15]/20 h-10 rounded-xl pr-10"
                                            />
                                            {userSearch && (
                                                <button
                                                    onClick={() => setUserSearch("")}
                                                    className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-white"
                                                >
                                                    <X className="h-3 w-3" />
                                                </button>
                                            )}
                                        </div>

                                        {showUserDropdown && userSearch.length > 0 && (
                                            <div className="absolute top-full left-0 w-full mt-2 bg-white rounded-2xl shadow-2xl border border-zinc-100 overflow-hidden z-[100]">
                                                {/* Consumidor Final Option */}
                                                <button
                                                    onClick={() => {
                                                        setSelectedUser(null);
                                                        setUserSearch("");
                                                        setShowUserDropdown(false);
                                                    }}
                                                    className="w-full flex items-center gap-3 p-3 hover:bg-zinc-50 transition-colors border-b"
                                                >
                                                    <div className="h-8 w-8 rounded-full bg-zinc-100 flex items-center justify-center text-zinc-400 text-xs font-black">
                                                        CF
                                                    </div>
                                                    <div className="flex flex-col items-start">
                                                        <span className="text-sm font-bold text-[#122241] uppercase">Consumidor Final (Día)</span>
                                                        <span className="text-[10px] text-zinc-400 font-medium">Venta rápida sin registro</span>
                                                    </div>
                                                </button>

                                                {filteredUsers.map(u => (
                                                    <button
                                                        key={u.id}
                                                        onClick={() => {
                                                            setSelectedUser(u);
                                                            setUserSearch(u.name);
                                                            setShowUserDropdown(false);
                                                        }}
                                                        className="w-full flex items-center gap-3 p-3 hover:bg-zinc-50 transition-colors border-b last:border-0"
                                                    >
                                                        <div className="h-8 w-8 rounded-full bg-[#122241] flex items-center justify-center text-[#facc15] text-xs font-black">
                                                            {u.name[0].toUpperCase()}
                                                        </div>
                                                        <div className="flex flex-col items-start">
                                                            <span className="text-sm font-bold text-[#122241] uppercase">{u.name}</span>
                                                            <span className="text-[10px] text-zinc-400 font-medium truncate w-48">{u.email}</span>
                                                        </div>
                                                    </button>
                                                ))}
                                            </div>
                                        )}

                                        {!userSearch && !selectedUser && (
                                            <p className="mt-1 text-[10px] text-zinc-400 italic font-bold">Por defecto: CONSUMIDOR FINAL</p>
                                        )}
                                        {userSearch && !selectedUser && filteredUsers.length === 0 && (
                                            <p className="mt-1 text-[10px] text-[#facc15] italic font-bold">Usando nombre manual</p>
                                        )}
                                    </div>
                                )}
                                <div className="hidden print:block text-sm font-bold uppercase">
                                    {selectedUser ? selectedUser.name : (userSearch || "CONSUMIDOR FINAL")}
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Table Section */}
                    <div className="p-0 overflow-x-auto min-h-[300px] print:min-h-0">
                        <table className="w-full text-left border-collapse">
                            <thead className="bg-zinc-50 border-b border-zinc-100">
                                <tr>
                                    <th className="px-8 py-5 text-[10px] font-black uppercase tracking-[0.2em] text-[#122241]">Cant.</th>
                                    <th className="px-8 py-5 text-[10px] font-black uppercase tracking-[0.2em] text-[#122241]">Detalle del Artículo</th>
                                    <th className="px-8 py-5 text-[10px] font-black uppercase tracking-[0.2em] text-[#122241] text-right print:hidden">Costo</th>
                                    <th className="px-8 py-5 text-[10px] font-black uppercase tracking-[0.2em] text-[#122241] text-right">Precio Unit.</th>
                                    <th className="px-8 py-5 text-[10px] font-black uppercase tracking-[0.2em] text-[#122241] text-right print:hidden">Margen</th>
                                    <th className="px-8 py-5 text-[10px] font-black uppercase tracking-[0.2em] text-[#122241] text-right">Subtotal</th>
                                    <th className="px-8 py-5 text-[10px] font-black uppercase tracking-[0.2em] text-[#122241] text-right print:hidden">Stock</th>
                                    <th className="px-8 py-5 text-center print:hidden"></th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-zinc-50">
                                {cart.length === 0 ? (
                                    <tr>
                                        <td colSpan={9} className="px-8 py-20 text-center">
                                            <div className="flex flex-col items-center gap-3 grayscale opacity-30">
                                                <Package className="h-12 w-12 text-zinc-300" />
                                                <p className="text-xs font-black uppercase tracking-widest text-zinc-400">
                                                    Lista de artículos vacía
                                                </p>
                                            </div>
                                        </td>
                                    </tr>
                                ) : (
                                    cart.map((item) => {
                                        const margin = item.priceAtPurchase - item.cost;
                                        const marginPercent = item.cost > 0 ? ((margin / item.priceAtPurchase) * 100) : 0;
                                        return (
                                            <tr key={item.productId} className="hover:bg-zinc-50/50 transition-colors">
                                                <td className="px-8 py-5 w-24">
                                                    <input
                                                        type="number"
                                                        value={item.quantity}
                                                        onChange={(e) => updateQuantity(item.productId, parseInt(e.target.value) || 0)}
                                                        className="w-full bg-transparent border-none font-black text-[#122241] focus:ring-0 p-0 text-sm"
                                                    />
                                                </td>
                                                <td className="px-8 py-5 font-bold text-[#122241] min-w-[300px] uppercase text-xs">
                                                    <input
                                                        type="text"
                                                        value={item.productName}
                                                        onChange={(e) => updateItemName(item.productId, e.target.value)}
                                                        className="w-full bg-transparent border border-transparent hover:border-zinc-200 focus:border-[#facc15] focus:bg-white rounded-lg px-2 py-1 -mx-2 font-bold text-[#122241] uppercase text-xs focus:outline-none transition-colors print:border-none print:p-0 print:m-0"
                                                        title="Hacé clic para editar el nombre/descripción en este comprobante"
                                                    />
                                                </td>
                                                <td className="px-8 py-5 text-right print:hidden">
                                                    <div className="text-xs font-bold text-zinc-500">
                                                        ${item.cost.toLocaleString("es-AR")}
                                                    </div>
                                                </td>
                                                <td className="px-8 py-5 text-zinc-500 font-bold text-sm text-right">
                                                    <div className="inline-flex items-center justify-end gap-0.5 print:hidden">
                                                        <span className="text-zinc-400 text-xs">$</span>
                                                        <input
                                                            type="number"
                                                            min="0"
                                                            step="any"
                                                            value={item.priceAtPurchase}
                                                            onChange={(e) => updateItemPrice(item.productId, parseFloat(e.target.value))}
                                                            className="w-24 bg-transparent border border-transparent hover:border-zinc-200 focus:border-[#facc15] focus:bg-white rounded-lg px-2 py-1 text-right font-bold text-[#122241] text-sm focus:outline-none transition-colors"
                                                            title="Hacé clic para editar el precio unitario en este comprobante"
                                                        />
                                                    </div>
                                                    <span className="hidden print:inline">
                                                        ${item.priceAtPurchase.toLocaleString("es-AR")}
                                                    </span>
                                                </td>
                                                <td className="px-8 py-5 text-right print:hidden">
                                                    <div className="space-y-0.5">
                                                        <div className={`text-xs font-black ${margin >= 0 ? 'text-green-600' : 'text-red-500'}`}>
                                                            ${margin.toLocaleString("es-AR")}
                                                        </div>
                                                        <div className="text-[9px] font-bold text-zinc-400">
                                                            ({marginPercent.toFixed(1)}%)
                                                        </div>
                                                    </div>
                                                </td>
                                                <td className="px-8 py-5 font-black text-[#122241] text-right text-sm">
                                                    ${(item.priceAtPurchase * item.quantity).toLocaleString("es-AR")}
                                                </td>
                                                <td className="px-8 py-5 text-right print:hidden">
                                                    {item.isPrint ? (
                                                        <span className="px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-tighter bg-sky-50 text-sky-700">
                                                            Impresión
                                                        </span>
                                                    ) : (
                                                        <span className={`px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-tighter ${item.stock <= 5 ? 'bg-red-50 text-red-500' : 'bg-green-50 text-green-500'}`}>
                                                            {item.stock} u.
                                                        </span>
                                                    )}
                                                </td>
                                                <td className="px-8 py-5 text-right print:hidden">
                                                    <button
                                                        onClick={() => updateQuantity(item.productId, 0)}
                                                        className="h-8 w-8 flex items-center justify-center rounded-xl bg-red-50 text-red-300 hover:text-red-500 hover:bg-red-100 transition-all ml-auto"
                                                    >
                                                        <Trash2 className="h-4 w-4" />
                                                    </button>
                                                </td>
                                            </tr>
                                        );
                                    })
                                )}
                            </tbody>
                        </table>
                    </div>

                    {/* Footer Totals */}
                    {/* Footer Totals */}
                    <div className="p-10 print:p-4 bg-zinc-50 border-t flex flex-col md:flex-row print:flex-row justify-between items-start gap-8 print:gap-4">
                        {/* Admin Margin Analysis */}
                        <div className="flex-1 space-y-3 print:hidden">
                            <div className="flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-[#122241]/40 mb-4">
                                <TrendingUp className="h-3 w-3" />
                                Monitor de Margen (Sólo Admin)
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div className="p-4 rounded-3xl bg-white border border-zinc-100 shadow-sm">
                                    <p className="text-[9px] font-bold text-zinc-400 uppercase tracking-tighter mb-1">Ganancia Bruta</p>
                                    <div className="text-sm font-black text-[#122241]">
                                        ${Math.round(estimatedProfitNoDiscount).toLocaleString("es-AR")}
                                    </div>
                                    <p className="text-[8px] font-black text-green-500 uppercase tracking-tighter mt-1">
                                        ({subtotal > 0 ? ((estimatedProfitNoDiscount / subtotal) * 100).toFixed(1) : 0}%)
                                    </p>
                                </div>
                                <div className="p-4 rounded-3xl bg-white border border-zinc-100 shadow-sm border-l-4 border-l-[#facc15]">
                                    <p className="text-[9px] font-bold text-zinc-400 uppercase tracking-tighter mb-1">Ganancia Neta (Final)</p>
                                    <div className={`text-sm font-black ${estimatedProfit < 0 ? 'text-red-500' : 'text-green-600'}`}>
                                        ${Math.round(estimatedProfit).toLocaleString("es-AR")}
                                    </div>
                                    <p className={`text-[8px] font-black uppercase tracking-tighter mt-1 ${estimatedProfit < 0 ? 'text-red-400' : 'text-green-500'}`}>
                                        ({total > 0 ? ((estimatedProfit / total) * 100).toFixed(1) : 0}%)
                                    </p>
                                </div>
                            </div>
                        </div>

                        <div className="w-full md:w-80 space-y-3">
                            <div className="flex justify-between text-sm font-bold">
                                <span className="text-zinc-400 uppercase tracking-[0.2em] text-[10px]">Subtotal Acumulado</span>
                                <span className="text-[#122241]">${Math.round(subtotal).toLocaleString("es-AR")}</span>
                            </div>

                            {/* Discount Input Section */}
                            <div className="flex items-center justify-between py-3 border-t border-dashed border-zinc-200 print:hidden">
                                <div className="flex items-center gap-2">
                                    <div className="h-6 w-6 rounded-lg bg-[#facc15]/10 flex items-center justify-center text-[#facc15]">
                                        <Percent className="h-3 w-3" />
                                    </div>
                                    <span className="text-[10px] font-black uppercase tracking-widest text-[#122241]">Descuento %</span>
                                </div>
                                <div className="flex items-center gap-2">
                                    <Input
                                        type="number"
                                        min="0"
                                        max="100"
                                        value={discount || ""}
                                        onChange={(e) => setDiscount(Math.min(100, Math.max(0, parseFloat(e.target.value) || 0)))}
                                        className="w-16 h-8 text-right font-black text-[#122241] rounded-xl border-2 border-[#facc15] bg-white focus:ring-[#facc15]/30 p-1"
                                    />
                                    <span className="text-xs font-bold text-zinc-400">%</span>
                                </div>
                            </div>

                            {discount > 0 && (
                                <div className="flex justify-between text-sm font-bold text-red-500">
                                    <span className="uppercase tracking-[0.2em] text-[10px]">Bonificación ({discount}%)</span>
                                    <span>- ${Math.round(discountAmount).toLocaleString("es-AR")}</span>
                                </div>
                            )}

                            <div className="flex justify-between py-4 border-t border-zinc-200">
                                <span className="text-[#122241] font-black uppercase tracking-[0.3em] text-[11px] self-center">Importe Total</span>
                                <span className="text-3xl font-black text-[#122241] drop-shadow-sm">${Math.round(total).toLocaleString("es-AR")}</span>
                            </div>
                            <div className="w-full text-center mt-6 border-t border-zinc-200 pt-6 hidden print:block">
                                <p className="text-[10px] text-zinc-400 font-black uppercase tracking-widest">Este documento no es válido como factura - Librería Rexy</p>
                            </div>
                        </div>
                    </div>
                </div>

                {/* POS Controls */}
                <div className="flex flex-wrap gap-4 print:hidden">
                    <Button
                        variant="outline"
                        size="lg"
                        className="h-14 border-zinc-200 bg-white text-[#122241] font-black px-8 rounded-2xl gap-3 shadow-lg hover:bg-zinc-50 transition-all hover:scale-105"
                        onClick={handlePrint}
                        disabled={cart.length === 0}
                    >
                        <Printer className="h-5 w-5 text-[#facc15]" />
                        Imprimir {docType.charAt(0) + docType.toLowerCase().slice(1).replace("_", " ")}
                    </Button>
                    <Button
                        size="lg"
                        className="flex-1 h-14 bg-[#122241] hover:bg-[#122241]/90 text-white font-black px-10 rounded-2xl gap-3 shadow-2xl shadow-[#122241]/20 transition-all hover:scale-105 active:scale-95"
                        onClick={handleProcess}
                        disabled={loading || cart.length === 0}
                    >
                        {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : <CheckCircle className="h-5 w-5 text-[#facc15]" />}
                        <span className="uppercase tracking-widest text-xs">Confirmar Operación</span>
                    </Button>
                </div>
            </div>

            {/* Sidebar Search */}
            <div className="space-y-6 print:hidden">
                <div className="bg-white p-8 rounded-[2.5rem] border border-zinc-100 shadow-2xl space-y-6">
                    <div className="flex items-center gap-3">
                        <div className="h-10 w-10 rounded-2xl bg-[#facc15] flex items-center justify-center text-[#122241] shadow-lg shadow-[#facc15]/20 rotate-3">
                            <Search className="h-5 w-5" />
                        </div>
                        <h3 className="font-black text-[#122241] uppercase tracking-tight text-lg">Catálogo de Artículos</h3>
                    </div>

                    {/* Toggle Productos / Impresiones */}
                    <div className="grid grid-cols-2 gap-1.5 bg-zinc-100 p-1 rounded-2xl">
                        <button
                            type="button"
                            onClick={() => setCatalogTab("PRODUCTS")}
                            className={`py-2.5 rounded-xl text-xs font-black uppercase tracking-wider transition-all cursor-pointer ${
                                catalogTab === "PRODUCTS"
                                    ? "bg-[#122241] text-[#facc15] shadow-sm"
                                    : "text-zinc-500 hover:text-[#122241]"
                            }`}
                        >
                            Productos
                        </button>
                        <button
                            type="button"
                            onClick={() => setCatalogTab("PRINTING")}
                            className={`py-2.5 rounded-xl text-xs font-black uppercase tracking-wider transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                                catalogTab === "PRINTING"
                                    ? "bg-[#122241] text-[#facc15] shadow-sm"
                                    : "text-zinc-500 hover:text-[#122241]"
                            }`}
                        >
                            <Printer className="h-3.5 w-3.5" />
                            Impresiones
                        </button>
                    </div>

                    <div className="relative">
                        <Input
                            placeholder={catalogTab === "PRODUCTS" ? "Buscar producto por nombre o ID..." : "Filtrar impresiones (A4, A3, Glossy...)"}
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            className="pl-12 h-14 border-zinc-100 rounded-2xl bg-zinc-50 focus-visible:ring-[#facc15]/30 text-sm font-medium text-[#122241]"
                        />
                        <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-zinc-300" />
                    </div>

                    <div className="space-y-2 divide-y divide-zinc-50 pt-2 h-[450px] overflow-y-auto pr-2 custom-scrollbar">
                        {catalogTab === "PRINTING" ? (
                            filteredPrintRates.length > 0 ? (
                                filteredPrintRates.map((rate) => {
                                    const { totalCost } = calculatePrintRateCost(rate, printSupplies);
                                    const p1 = calculateTierPrice(totalCost, rate.marginX1);
                                    const p10 = calculateTierPrice(totalCost, rate.marginX10);
                                    const p50 = calculateTierPrice(totalCost, rate.marginX50);
                                    const p130 = calculateTierPrice(totalCost, rate.marginX130);
                                    return (
                                        <button
                                            key={rate.id}
                                            onClick={() => addPrintRateToCart(rate)}
                                            className="w-full flex items-center justify-between p-4 hover:bg-zinc-50 active:bg-zinc-100 rounded-2xl transition-all text-left group border border-transparent hover:border-zinc-100 cursor-pointer"
                                        >
                                            <div className="space-y-1 pr-3 min-w-0">
                                                <p className="text-xs font-black text-[#122241] uppercase tracking-tight leading-tight group-hover:text-sky-700 transition-colors">
                                                    {rate.name}
                                                </p>
                                                <div className="flex flex-wrap items-center gap-1.5">
                                                    <span className="text-[9px] font-black text-[#facc15] bg-[#122241] px-2 py-0.5 rounded uppercase">
                                                        {rate.group}
                                                    </span>
                                                    <span className="text-[9px] font-bold text-zinc-400">
                                                        {p10 ? `x10: $${p10}` : ""} {p50 ? `· x50: $${p50}` : ""} {p130 ? `· x130: $${p130}` : ""}
                                                    </span>
                                                </div>
                                            </div>
                                            <div className="flex items-center gap-2 text-[#122241] font-black shrink-0">
                                                <span className="text-sm">${(p1 ?? Math.round(totalCost)).toLocaleString("es-AR")}</span>
                                                <div className="h-8 w-8 rounded-xl bg-sky-50 flex items-center justify-center group-hover:bg-[#facc15] transition-all">
                                                    <Plus className="h-4 w-4 text-sky-600 group-hover:text-[#122241] transition-colors" />
                                                </div>
                                            </div>
                                        </button>
                                    );
                                })
                            ) : (
                                <div className="flex flex-col items-center justify-center h-full py-10 opacity-40">
                                    <Printer className="h-10 w-10 text-zinc-300 mb-2" />
                                    <p className="text-[10px] font-black text-zinc-400 uppercase tracking-widest">Sin tarifas</p>
                                </div>
                            )
                        ) : filteredProducts.length > 0 ? (
                            filteredProducts.map(product => (
                                <button
                                    key={product.id}
                                    onClick={() => addToCart(product)}
                                    className="w-full flex items-center justify-between p-4 hover:bg-zinc-50 active:bg-zinc-100 rounded-2xl transition-all text-left group border border-transparent hover:border-zinc-100"
                                >
                                    <div className="space-y-1 pr-4">
                                        <p className="text-xs font-black text-[#122241] uppercase tracking-tight leading-tight group-hover:text-[#facc15] transition-colors">{product.name}</p>
                                        <div className="flex items-center gap-2">
                                            <span className="text-[9px] font-black text-white bg-[#122241] px-2 py-0.5 rounded uppercase tracking-tighter">
                                                ID: {product.id.slice(0, 6)}
                                            </span>
                                            <span className={`text-[9px] font-black uppercase ${product.stock <= 5 ? 'text-red-500' : 'text-zinc-400'}`}>
                                                Disp: {product.stock}
                                            </span>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-3 text-[#122241] font-black shrink-0">
                                        <span className="text-sm">${product.price.toLocaleString("es-AR")}</span>
                                        <div className="h-8 w-8 rounded-xl bg-zinc-50 flex items-center justify-center group-hover:bg-[#facc15] transition-all">
                                            <Plus className="h-4 w-4 text-zinc-300 group-hover:text-[#122241] transition-colors" />
                                        </div>
                                    </div>
                                </button>
                            ))
                        ) : search.length > 2 ? (
                            <div className="flex flex-col items-center justify-center h-full py-10 opacity-40">
                                <Package className="h-10 w-10 text-zinc-300 mb-2" />
                                <p className="text-[10px] font-black text-zinc-400 uppercase tracking-widest">Sin resultados</p>
                            </div>
                        ) : (
                            <div className="flex flex-col items-center justify-center h-full py-10 opacity-20">
                                <Calculator className="h-12 w-12 text-zinc-300 mb-2" />
                                <p className="text-[10px] font-black text-zinc-400 uppercase tracking-widest text-center">Iniciá una búsqueda para agregar artículos</p>
                            </div>
                        )}
                    </div>
                </div>

                {/* Quick Info */}
                <div className="bg-[#122241] p-8 rounded-[2.5rem] shadow-2xl relative overflow-hidden group">
                    <div className="absolute top-0 right-0 w-32 h-32 bg-[#facc15]/10 rounded-full blur-3xl -mr-16 -mt-16 group-hover:scale-150 transition-transform duration-1000"></div>
                    <h4 className="font-black text-[#facc15] uppercase tracking-widest text-xs mb-4 flex items-center gap-2">
                        <Store className="h-4 w-4" />
                        Protocolo POS
                    </h4>
                    <ul className="text-[10px] text-zinc-300 space-y-3 font-bold uppercase tracking-wider leading-relaxed">
                        <li className="flex gap-2">
                            <span className="text-[#facc15]">•</span>
                            <span>Podés emitir Remitos, Notas de Crédito o Presupuestos.</span>
                        </li>
                        <li className="flex gap-2">
                            <span className="text-[#facc15]">•</span>
                            <span>Elegí un cliente registrado para asignar la venta a su cuenta.</span>
                        </li>
                        <li className="flex gap-2">
                            <span className="text-[#facc15]">•</span>
                            <span>En Remito se descuenta del stock (permite quedar en negativo). En Presupuesto NO se descuenta stock.</span>
                        </li>
                    </ul>
                </div>
            </div>

            {/* Print Styles */}
            <style jsx global>{`
                @media print {
                    body * {
                        visibility: hidden;
                    }
                    .print-section, .print-section * {
                        visibility: visible;
                    }
                    .print-section {
                        position: absolute;
                        left: 0;
                        top: 0;
                        width: 100%;
                    }
                    nav, footer, button, .print\\:hidden, div[role="dropdown"] {
                        display: none !important;
                    }
                }
                .custom-scrollbar::-webkit-scrollbar {
                    width: 4px;
                }
                .custom-scrollbar::-webkit-scrollbar-track {
                    background: transparent;
                }
                .custom-scrollbar::-webkit-scrollbar-thumb {
                    background: #f1f1f1;
                    border-radius: 10px;
                }
                .custom-scrollbar::-webkit-scrollbar-thumb:hover {
                    background: #ddd;
                }
            `}</style>
        </div>
    );
}
