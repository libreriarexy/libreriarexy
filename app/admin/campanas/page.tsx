import { db } from "@/lib/db";
import { CampaignManager } from "@/components/admin/campaign-manager";

export const dynamic = 'force-dynamic';

export default async function AdminCampaignsPage() {
    const users = await db.getUsers();

    return (
        <div className="space-y-6">
            <div>
                <h2 className="text-3xl font-black text-[#122241] uppercase tracking-tighter">
                    Campañas de Difusión
                </h2>
                <p className="text-sm text-zinc-500 mt-1">
                    Enviá correos masivos a tus clientes o utilizá el asistente de WhatsApp para mensajes personalizados.
                </p>
            </div>

            <CampaignManager users={users} />
        </div>
    );
}
