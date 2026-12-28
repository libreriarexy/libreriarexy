import { db } from "@/lib/db";
import { PrintingManager } from "@/components/admin/printing-manager";
import { Printer } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function AdminPrintingPage() {
    const [supplies, rates, products] = await Promise.all([
        db.getPrintSupplies(),
        db.getPrintRates(),
        db.getProducts(),
    ]);

    return (
        <div className="space-y-6">
            <div className="flex items-center gap-4">
                <div className="h-12 w-12 rounded-2xl bg-[#122241] flex items-center justify-center text-[#facc15] shadow-lg">
                    <Printer className="h-6 w-6" />
                </div>
                <div>
                    <h1 className="text-3xl font-black text-[#122241] uppercase tracking-tighter">
                        Tintas, Hojas e Impresiones
                    </h1>
                    <p className="text-sm text-zinc-500">
                        Actualizá costos de tintas y resmas acá. Se recalculan solas todas las impresiones y se sincronizan los productos vinculados.
                    </p>
                </div>
            </div>

            <PrintingManager
                initialSupplies={supplies}
                initialRates={rates}
                allProducts={products}
            />
        </div>
    );
}
