import { db } from "@/lib/db";
import { MonthlyReports } from "@/components/admin/monthly-reports";

export const dynamic = "force-dynamic";

export default async function AdminReportsPage() {
    const orders = await db.getOrders();

    return (
        <div className="space-y-6">
            <div>
                <h2 className="text-3xl font-black text-[#122241] uppercase tracking-tighter">
                    Reportes Mensuales y Anuales
                </h2>
                <p className="text-sm text-zinc-500 mt-1">
                    Consultá el total ingresado y la ganancia neta de cada mes, cambiando de año cuando quieras.
                </p>
            </div>

            <MonthlyReports orders={orders} />
        </div>
    );
}
