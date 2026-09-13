import { db } from "@/lib/db";
import { BannerManager } from "@/components/admin/banner-manager";

export const dynamic = 'force-dynamic';

export default async function AdminBannersPage() {
    const banners = await db.getBanners();

    return (
        <div className="space-y-6">
            <div>
                <h2 className="text-3xl font-black text-[#122241] uppercase tracking-tighter">
                    Gestión de Banners
                </h2>
                <p className="text-sm text-zinc-500 mt-1">
                    Administrá, editá o agregá nuevos banners publicitarios para la portada del sitio.
                </p>
            </div>

            <BannerManager initialBanners={banners} />
        </div>
    );
}
