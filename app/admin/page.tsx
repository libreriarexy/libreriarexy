import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Users, ShoppingBag, AlertCircle, ShoppingCart, ArrowUpRight, TrendingUp, Clock, Banknote, Smartphone, Wallet } from "lucide-react";
import { db } from "@/lib/db";
import { computeCashBalances } from "@/lib/cash";
import Link from "next/link";
import { EmailTestButton } from "@/components/admin/email-test-button";

export const dynamic = 'force-dynamic';

export default async function AdminDashboard() {
    const [users, orders, products, cashMovements] = await Promise.all([
        db.getUsers(),
        db.getOrders(),
        db.getProducts(),
        db.getCashMovements()
    ]);

    const balances = computeCashBalances(orders, cashMovements);

    const validOrders = orders.filter(o => o.status !== 'CANCELLED');

    // Fecha actual en hora Argentina para resetear caja diaria y mensual correctamente
    const toArgentinaKey = (iso: string) => {
        const date = new Date(iso);
        if (isNaN(date.getTime())) return { dayKey: "", monthKey: "" };
        const parts = new Intl.DateTimeFormat("en-CA", {
            timeZone: "America/Argentina/Buenos_Aires",
            year: "numeric",
            month: "2-digit",
            day: "2-digit"
        }).formatToParts(date);
        const y = parts.find(p => p.type === "year")?.value || "";
        const m = parts.find(p => p.type === "month")?.value || "";
        const d = parts.find(p => p.type === "day")?.value || "";
        return { dayKey: `${y}-${m}-${d}`, monthKey: `${y}-${m}` };
    };

    const nowKey = toArgentinaKey(new Date().toISOString());
    const currentMonthLabel = new Intl.DateTimeFormat("es-AR", {
        timeZone: "America/Argentina/Buenos_Aires",
        month: "long",
        year: "numeric"
    }).format(new Date());

    const dailyOrders = validOrders.filter(o => toArgentinaKey(o.createdAt).dayKey === nowKey.dayKey);
    const dailyTotal = dailyOrders.reduce((acc, o) => acc + (o.total || 0), 0);
    const dailyProfit = dailyOrders.reduce((acc, o) => acc + (o.profit || 0), 0);

    const monthlyOrders = validOrders.filter(o => toArgentinaKey(o.createdAt).monthKey === nowKey.monthKey);
    const monthlyTotal = monthlyOrders.reduce((acc, o) => acc + (o.total || 0), 0);
    const monthlyProfit = monthlyOrders.reduce((acc, o) => acc + (o.profit || 0), 0);

    const pendingOrders = orders.filter(o => o.status === 'PENDING').length;
    const outOfStock = products.filter(p => (p.stock || 0) <= 0).length;
    const totalProfit = validOrders.reduce((acc, current) => acc + (current.profit || 0), 0);

    const pendingUsers = users.filter(u => !u.approved || u.role === 'PENDING').length;

    // Últimos 5 pedidos
    const recentOrders = [...orders]
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
        .slice(0, 5);

    return (
        <div className="space-y-8">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h2 className="text-3xl font-black text-[#122241] uppercase tracking-tighter">Panel de Control</h2>
                    <p className="text-xs text-zinc-500 mt-0.5">Métricas en tiempo real sincronizadas con Google Sheets.</p>
                </div>
                <div className="flex items-center gap-3">
                    <EmailTestButton />
                </div>
            </div>

            {/* Caja Diaria y Caja Mensual */}
            <div className="grid gap-6 md:grid-cols-2">
                {/* Caja del Día */}
                <Card className="rounded-[2.5rem] border-none shadow-xl bg-[#122241] text-white overflow-hidden relative">
                    <div className="absolute top-0 right-0 w-40 h-40 bg-[#facc15]/10 rounded-full blur-3xl -mr-16 -mt-16"></div>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 relative z-10">
                        <CardTitle className="text-[11px] font-black uppercase tracking-[0.2em] text-[#facc15]">
                            Caja del Día (Hoy)
                        </CardTitle>
                        <span className="text-[10px] font-black uppercase tracking-wider bg-white/10 px-2.5 py-1 rounded-full text-zinc-200">
                            {dailyOrders.length} {dailyOrders.length === 1 ? "venta" : "ventas"}
                        </span>
                    </CardHeader>
                    <CardContent className="relative z-10 space-y-3">
                        <div>
                            <p className="text-[10px] font-bold uppercase tracking-widest text-zinc-400">Total ingresado hoy</p>
                            <div className="text-4xl font-black text-white">
                                ${Math.round(dailyTotal).toLocaleString("es-AR")}
                            </div>
                        </div>
                        <div className="pt-3 border-t border-white/10 flex items-center justify-between">
                            <span className="text-[10px] font-black uppercase tracking-widest text-zinc-300">Ganancia limpia hoy</span>
                            <span className="text-xl font-black text-green-400">
                                ${Math.round(dailyProfit).toLocaleString("es-AR")}
                            </span>
                        </div>
                    </CardContent>
                </Card>

                {/* Caja del Mes */}
                <Link href="/admin/reportes" className="block group">
                    <Card className="rounded-[2.5rem] border-none shadow-xl bg-white overflow-hidden relative transition-all duration-300 group-hover:-translate-y-1 group-hover:shadow-2xl cursor-pointer h-full">
                        <div className="absolute top-0 right-0 w-40 h-40 bg-green-500/5 rounded-full blur-3xl -mr-16 -mt-16"></div>
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 relative z-10">
                            <CardTitle className="text-[11px] font-black uppercase tracking-[0.2em] text-[#122241] flex items-center gap-1.5">
                                Caja del Mes ({currentMonthLabel})
                                <ArrowUpRight className="h-3.5 w-3.5 opacity-0 group-hover:opacity-100 transition-opacity text-green-600" />
                            </CardTitle>
                            <span className="text-[10px] font-black uppercase tracking-wider bg-zinc-100 px-2.5 py-1 rounded-full text-[#122241]">
                                {monthlyOrders.length} {monthlyOrders.length === 1 ? "venta" : "ventas"}
                            </span>
                        </CardHeader>
                        <CardContent className="relative z-10 space-y-3">
                            <div>
                                <p className="text-[10px] font-bold uppercase tracking-widest text-zinc-400">Total ingresado en el mes</p>
                                <div className="text-4xl font-black text-[#122241]">
                                    ${Math.round(monthlyTotal).toLocaleString("es-AR")}
                                </div>
                            </div>
                            <div className="pt-3 border-t border-zinc-100 flex items-center justify-between">
                                <span className="text-[10px] font-black uppercase tracking-widest text-zinc-500">Ganancia limpia del mes</span>
                                <span className="text-xl font-black text-green-600">
                                    ${Math.round(monthlyProfit).toLocaleString("es-AR")}
                                </span>
                            </div>
                        </CardContent>
                    </Card>
                </Link>
            </div>

            {/* Saldo Real en Caja (Efectivo vs Digital / MP) */}
            <Link href="/admin/caja" className="block group">
                <div className="grid gap-4 md:grid-cols-3 bg-white p-5 rounded-[2rem] shadow-lg border border-zinc-100 group-hover:border-[#facc15] transition-all">
                    <div className="flex items-center gap-3">
                        <div className="h-11 w-11 rounded-2xl bg-green-100 text-green-700 flex items-center justify-center shrink-0">
                            <Banknote className="h-5 w-5" />
                        </div>
                        <div>
                            <p className="text-[10px] font-black uppercase tracking-widest text-zinc-400">Caja Física (Efectivo)</p>
                            <p className="text-xl font-black text-[#122241]">${Math.round(balances.cashBalance).toLocaleString("es-AR")}</p>
                        </div>
                    </div>
                    <div className="flex items-center gap-3 md:border-x md:border-zinc-100 md:px-5">
                        <div className="h-11 w-11 rounded-2xl bg-sky-100 text-sky-700 flex items-center justify-center shrink-0">
                            <Smartphone className="h-5 w-5" />
                        </div>
                        <div>
                            <p className="text-[10px] font-black uppercase tracking-widest text-zinc-400">Caja Virtual (MP / Digital)</p>
                            <p className="text-xl font-black text-sky-900">${Math.round(balances.digitalBalance).toLocaleString("es-AR")}</p>
                        </div>
                    </div>
                    <div className="flex items-center justify-between gap-3 md:pl-2">
                        <div className="flex items-center gap-3">
                            <div className="h-11 w-11 rounded-2xl bg-[#122241] text-[#facc15] flex items-center justify-center shrink-0">
                                <Wallet className="h-5 w-5" />
                            </div>
                            <div>
                                <p className="text-[10px] font-black uppercase tracking-widest text-zinc-400">Total Real en Caja</p>
                                <p className="text-xl font-black text-[#122241]">${Math.round(balances.totalBalance).toLocaleString("es-AR")}</p>
                            </div>
                        </div>
                        <span className="text-xs font-black text-[#122241] group-hover:underline flex items-center gap-0.5 shrink-0">
                            Gestionar <ArrowUpRight className="h-3.5 w-3.5" />
                        </span>
                    </div>
                </div>
            </Link>

            {/* Tarjetas de Métricas Clickables */}
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
                {/* 1. Pedidos Pendientes */}
                <Link href="/admin/orders" className="block group">
                    <Card className="rounded-[2.5rem] border-none shadow-xl bg-white overflow-hidden relative transition-all duration-300 group-hover:-translate-y-1.5 group-hover:shadow-2xl cursor-pointer">
                        <div className="absolute top-0 right-0 w-24 h-24 bg-red-500/5 rounded-full blur-2xl -mr-12 -mt-12 group-hover:bg-red-500/15 transition-colors"></div>
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-[10px] font-black uppercase tracking-[0.2em] text-[#122241] flex items-center gap-1.5">
                                Pedidos Pendientes
                                <ArrowUpRight className="h-3 w-3 opacity-0 group-hover:opacity-100 transition-opacity text-red-500" />
                            </CardTitle>
                            <AlertCircle className="h-4 w-4 text-red-500" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-4xl font-black text-[#122241]">{pendingOrders}</div>
                            <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest mt-1 group-hover:text-red-600 transition-colors">
                                {pendingOrders === 1 ? "1 pedido aguardando gestión" : `${pendingOrders} aguardando gestión`} →
                            </p>
                        </CardContent>
                    </Card>
                </Link>

                {/* 2. Ganancia Estimada */}
                <Link href="/admin/orders" className="block group">
                    <Card className="rounded-[2.5rem] border-none shadow-xl bg-white overflow-hidden relative transition-all duration-300 group-hover:-translate-y-1.5 group-hover:shadow-2xl cursor-pointer">
                        <div className="absolute top-0 right-0 w-24 h-24 bg-[#facc15]/5 rounded-full blur-2xl -mr-12 -mt-12 group-hover:bg-[#facc15]/15 transition-colors"></div>
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-[10px] font-black uppercase tracking-[0.2em] text-[#122241] flex items-center gap-1.5">
                                Ganancia Estimada
                                <ArrowUpRight className="h-3 w-3 opacity-0 group-hover:opacity-100 transition-opacity text-green-600" />
                            </CardTitle>
                            <div className="h-8 w-8 rounded-full bg-green-500/10 flex items-center justify-center text-green-600 font-bold text-xs">$</div>
                        </CardHeader>
                        <CardContent>
                            <div className="text-3xl font-black text-green-600">${Math.round(totalProfit).toLocaleString("es-AR")}</div>
                            <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest mt-1">
                                Margen neto acumulado
                            </p>
                        </CardContent>
                    </Card>
                </Link>

                {/* 3. Usuarios Registrados */}
                <Link href="/admin/users" className="block group">
                    <Card className="rounded-[2.5rem] border-none shadow-xl bg-white overflow-hidden relative transition-all duration-300 group-hover:-translate-y-1.5 group-hover:shadow-2xl cursor-pointer">
                        <div className="absolute top-0 right-0 w-24 h-24 bg-zinc-500/5 rounded-full blur-2xl -mr-12 -mt-12 group-hover:bg-zinc-500/15 transition-colors"></div>
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-[10px] font-black uppercase tracking-[0.2em] text-[#122241] flex items-center gap-1.5">
                                Usuarios Registrados
                                <ArrowUpRight className="h-3 w-3 opacity-0 group-hover:opacity-100 transition-opacity text-[#122241]" />
                            </CardTitle>
                            <Users className="h-4 w-4 text-[#122241]" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-4xl font-black text-[#122241]">{users.length}</div>
                            <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest mt-1 flex items-center gap-1">
                                {pendingUsers > 0 ? (
                                    <span className="text-red-500 font-black">({pendingUsers} pendientes de alta) →</span>
                                ) : (
                                    "Clientes en plataforma →"
                                )}
                            </p>
                        </CardContent>
                    </Card>
                </Link>

                {/* 4. Sin Stock */}
                <Link href="/catalog" className="block group">
                    <Card className="rounded-[2.5rem] border-none shadow-xl bg-white overflow-hidden relative transition-all duration-300 group-hover:-translate-y-1.5 group-hover:shadow-2xl cursor-pointer">
                        <div className="absolute top-0 right-0 w-24 h-24 bg-orange-500/5 rounded-full blur-2xl -mr-12 -mt-12 group-hover:bg-orange-500/15 transition-colors"></div>
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-[10px] font-black uppercase tracking-[0.2em] text-[#122241] flex items-center gap-1.5">
                                Sin Stock
                                <ArrowUpRight className="h-3 w-3 opacity-0 group-hover:opacity-100 transition-opacity text-orange-500" />
                            </CardTitle>
                            <ShoppingBag className="h-4 w-4 text-orange-500" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-4xl font-black text-[#122241]">{outOfStock}</div>
                            <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest mt-1 group-hover:text-orange-600 transition-colors">
                                Reposición urgente →
                            </p>
                        </CardContent>
                    </Card>
                </Link>
            </div>

            {/* Actividad Reciente: Últimos Pedidos */}
            <Card className="rounded-3xl border-zinc-200 shadow-xl bg-white overflow-hidden">
                <CardHeader className="bg-zinc-50/50 border-b border-zinc-100 p-6 flex flex-row items-center justify-between">
                    <div>
                        <CardTitle className="text-lg font-black text-[#122241] uppercase tracking-tight flex items-center gap-2">
                            <Clock className="h-5 w-5 text-[#facc15]" />
                            Actividad Reciente: Últimos Pedidos
                        </CardTitle>
                    </div>
                    <Link href="/admin/orders">
                        <span className="text-xs font-bold text-[#122241] hover:underline flex items-center gap-1">
                            Ver todos los pedidos <ArrowUpRight className="h-3.5 w-3.5" />
                        </span>
                    </Link>
                </CardHeader>
                <CardContent className="p-6">
                    {recentOrders.length === 0 ? (
                        <p className="text-sm text-zinc-400 text-center py-6">No hay pedidos recientes.</p>
                    ) : (
                        <div className="divide-y divide-zinc-100">
                            {recentOrders.map((order) => (
                                <div key={order.id} className="py-3 flex items-center justify-between gap-4">
                                    <div>
                                        <p className="font-bold text-sm text-[#122241]">Pedido #{order.id.slice(0, 8)}</p>
                                        <p className="text-xs text-zinc-500">{order.userEmail} · {new Date(order.createdAt).toLocaleDateString("es-AR")}</p>
                                    </div>
                                    <div className="flex items-center gap-3">
                                        <span className={`px-2.5 py-1 rounded-full text-xs font-black uppercase tracking-wider ${
                                            order.status === 'PENDING' ? 'bg-yellow-100 text-yellow-800' :
                                            order.status === 'PREPARED' ? 'bg-blue-100 text-blue-800' :
                                            order.status === 'DELIVERED' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                                        }`}>
                                            {order.status}
                                        </span>
                                        <span className="font-black text-sm text-[#122241]">
                                            ${Math.round(order.total).toLocaleString("es-AR")}
                                        </span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </CardContent>
            </Card>
        </div>
    );
}
