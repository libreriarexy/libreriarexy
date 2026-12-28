import { db } from "@/lib/db";
import { ProductManager } from "@/components/admin/product-manager";
import { getRestockAlertCounts } from "@/app/actions/restock";
import { getManagedProductIds } from "@/lib/printing";

export const dynamic = 'force-dynamic';

export default async function AdminProductsPage() {
    const [products, alertCounts, printSupplies] = await Promise.all([
        db.getProducts(),
        getRestockAlertCounts(),
        db.getPrintSupplies()
    ]);

    const managedProductIds = Array.from(getManagedProductIds(printSupplies));

    return (
        <div className="space-y-6">
            <div>
                <h2 className="text-3xl font-black text-[#122241] uppercase tracking-tighter">
                    Gestión de Productos y Stock
                </h2>
                <p className="text-sm text-zinc-500 mt-1">
                    Controlá el stock, modificá precios y costos, o agregá artículos nuevos directamente a tu catálogo.
                </p>
            </div>

            <ProductManager
                initialProducts={products}
                alertCounts={alertCounts}
                managedProductIds={managedProductIds}
            />
        </div>
    );
}
