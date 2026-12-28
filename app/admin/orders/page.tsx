import { db } from "@/lib/db";
import { OrdersManager } from "@/components/admin/orders-manager";

export const dynamic = "force-dynamic";

export default async function AdminOrdersPage({
    searchParams,
}: {
    searchParams: Promise<{ search?: string }>;
}) {
    const params = await searchParams;
    const initialSearch = (params?.search || "").trim();
    const orders = await db.getOrders();

    // Sort by date desc
    const sortedOrders = [...orders].sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );

    return (
        <div className="space-y-6">
            <div>
                <h2 className="text-3xl font-black text-[#122241] uppercase tracking-tighter">
                    Gestión de Pedidos
                </h2>
                <p className="text-sm text-zinc-500 mt-1">
                    Buscá pedidos por nombre del cliente, revisá si falta abonar alguna seña/saldo y registrá pagos combinados.
                </p>
            </div>

            <OrdersManager initialOrders={sortedOrders} initialSearch={initialSearch} />
        </div>
    );
}
