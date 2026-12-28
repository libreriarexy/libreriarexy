import { db } from "@/lib/db";
import { CashManager } from "@/components/admin/cash-manager";
import { Wallet } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function AdminCashPage() {
    const [orders, movements] = await Promise.all([
        db.getOrders(),
        db.getCashMovements(),
    ]);

    return (
        <div className="space-y-6">
            <div className="flex items-center gap-4">
                <div className="h-12 w-12 rounded-2xl bg-[#122241] flex items-center justify-center text-[#facc15] shadow-lg">
                    <Wallet className="h-6 w-6" />
                </div>
                <div>
                    <h1 className="text-3xl font-black text-[#122241] uppercase tracking-tighter">
                        Caja Diaria (Efectivo y Digital)
                    </h1>
                    <p className="text-sm text-zinc-500">
                        Controlá tu plata real en físico y en Mercado Pago, pagos a proveedores, gastos personales y rendimientos diarios.
                    </p>
                </div>
            </div>

            <CashManager initialOrders={orders} initialMovements={movements} />
        </div>
    );
}
