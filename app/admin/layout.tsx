import Link from "next/link";
import { Button } from "@/components/ui/button";
import { LayoutDashboard, Users, ShoppingCart, LogOut, Receipt, Image as ImageIcon, Package, Megaphone, BarChart3, Printer, Wallet } from "lucide-react";
import { db } from "@/lib/db";

export default async function AdminLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    let pendingUsersCount = 0;
    let pendingOrdersCount = 0;

    try {
        const [users, orders] = await Promise.all([
            db.getUsers(),
            db.getOrders()
        ]);
        pendingUsersCount = users.filter(u => !u.approved || u.role === 'PENDING').length;
        pendingOrdersCount = orders.filter(o => o.status === 'PENDING').length;
    } catch (e) {
        console.error("Error loading admin layout stats:", e);
    }

    return (
        <div className="flex h-screen w-full flex-col md:flex-row">
            {/* Sidebar */}
            <aside className="w-full md:w-64 bg-zinc-900 text-white p-4 flex flex-col shadow-2xl">
                <div className="mb-8 p-2 flex items-center gap-3">
                    <div className="h-8 w-8 rounded-lg bg-[#facc15] flex items-center justify-center font-black text-[#122241]">
                        R
                    </div>
                    <div>
                        <h1 className="text-base font-black tracking-wider text-white">WEBREXY ADMIN</h1>
                        <p className="text-[10px] text-zinc-400 font-bold uppercase tracking-widest">Panel de Control</p>
                    </div>
                </div>

                <nav className="flex-1 space-y-1.5">
                    <Link href="/admin">
                        <Button variant="ghost" className="w-full justify-start text-zinc-300 hover:text-white hover:bg-zinc-800 rounded-xl">
                            <LayoutDashboard className="mr-2 h-4 w-4" />
                            Dashboard
                        </Button>
                    </Link>

                    <Link href="/admin/caja">
                        <Button variant="ghost" className="w-full justify-start text-zinc-300 hover:text-white hover:bg-zinc-800 rounded-xl">
                            <Wallet className="mr-2 h-4 w-4 text-emerald-400" />
                            Caja Diaria
                        </Button>
                    </Link>

                    <Link href="/admin/productos">
                        <Button variant="ghost" className="w-full justify-start text-zinc-300 hover:text-white hover:bg-zinc-800 rounded-xl">
                            <Package className="mr-2 h-4 w-4 text-[#facc15]" />
                            Productos y Stock
                        </Button>
                    </Link>

                    <Link href="/admin/impresiones">
                        <Button variant="ghost" className="w-full justify-start text-zinc-300 hover:text-white hover:bg-zinc-800 rounded-xl">
                            <Printer className="mr-2 h-4 w-4 text-sky-400" />
                            Tintas e Impresiones
                        </Button>
                    </Link>

                    <Link href="/admin/facturero">
                        <Button variant="ghost" className="w-full justify-start text-[#facc15] hover:text-white hover:bg-zinc-800 font-bold rounded-xl">
                            <Receipt className="mr-2 h-4 w-4" />
                            Facturero
                        </Button>
                    </Link>

                    <Link href="/admin/reportes">
                        <Button variant="ghost" className="w-full justify-start text-zinc-300 hover:text-white hover:bg-zinc-800 rounded-xl">
                            <BarChart3 className="mr-2 h-4 w-4 text-green-400" />
                            Reportes
                        </Button>
                    </Link>

                    <Link href="/admin/orders">
                        <Button variant="ghost" className="w-full justify-start text-zinc-300 hover:text-white hover:bg-zinc-800 rounded-xl relative">
                            <ShoppingCart className="mr-2 h-4 w-4" />
                            <span>Pedidos</span>
                            {pendingOrdersCount > 0 && (
                                <span className="ml-auto bg-[#facc15] text-[#122241] text-[11px] font-black px-2 py-0.5 rounded-full shadow-sm" title="Pedidos pendientes de atención">
                                    {pendingOrdersCount}
                                </span>
                            )}
                        </Button>
                    </Link>

                    <Link href="/admin/users">
                        <Button variant="ghost" className="w-full justify-start text-zinc-300 hover:text-white hover:bg-zinc-800 rounded-xl relative">
                            <Users className="mr-2 h-4 w-4" />
                            <span>Usuarios</span>
                            {pendingUsersCount > 0 && (
                                <span className="ml-auto bg-red-500 text-white text-[11px] font-black px-2 py-0.5 rounded-full shadow-sm animate-pulse" title="Usuarios esperando aprobación">
                                    {pendingUsersCount}
                                </span>
                            )}
                        </Button>
                    </Link>

                    <Link href="/admin/campanas">
                        <Button variant="ghost" className="w-full justify-start text-zinc-300 hover:text-white hover:bg-zinc-800 rounded-xl">
                            <Megaphone className="mr-2 h-4 w-4 text-green-400" />
                            Campañas
                        </Button>
                    </Link>

                    <Link href="/admin/banners">
                        <Button variant="ghost" className="w-full justify-start text-zinc-300 hover:text-white hover:bg-zinc-800 rounded-xl">
                            <ImageIcon className="mr-2 h-4 w-4 text-[#facc15]" />
                            Banners
                        </Button>
                    </Link>
                </nav>

                <div className="mt-auto pt-4 border-t border-zinc-800">
                    <Link href="/">
                        <Button variant="outline" className="w-full text-zinc-900 bg-zinc-100 hover:bg-zinc-200 border-none font-bold rounded-xl">
                            <LogOut className="mr-2 h-4 w-4" />
                            Volver a Tienda
                        </Button>
                    </Link>
                </div>
            </aside>

            {/* Main Content */}
            <main className="flex-1 overflow-y-auto bg-zinc-50 dark:bg-zinc-950 p-6 md:p-8">
                {children}
            </main>
        </div>
    );
}
