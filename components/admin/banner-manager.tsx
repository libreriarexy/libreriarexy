"use client";

import { useState } from "react";
import { Banner } from "@/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { createBanner, updateBanner, toggleBannerStatus, deleteBannerAction } from "@/app/actions/banners";
import { toast } from "@/components/ui/use-toast-simplified";
import {
    Plus,
    Trash2,
    Edit,
    ExternalLink,
    Image as ImageIcon,
    CheckCircle2,
    EyeOff,
    Loader2,
    Sparkles,
    X
} from "lucide-react";

interface BannerManagerProps {
    initialBanners: Banner[];
}

export function BannerManager({ initialBanners }: BannerManagerProps) {
    const [banners, setBanners] = useState<Banner[]>(initialBanners);
    const [loading, setLoading] = useState(false);
    const [editingBanner, setEditingBanner] = useState<Banner | null>(null);

    // Formulario de creación
    const [imageUrl, setImageUrl] = useState("");
    const [link, setLink] = useState("");
    const [title, setTitle] = useState("");
    const [description, setDescription] = useState("");

    // Formulario de edición
    const [editImageUrl, setEditImageUrl] = useState("");
    const [editLink, setEditLink] = useState("");
    const [editTitle, setEditTitle] = useState("");
    const [editDescription, setEditDescription] = useState("");
    const [editActive, setEditActive] = useState(true);

    const handleCreate = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!imageUrl.trim()) {
            toast({ title: "Error", description: "La URL de la imagen es obligatoria." });
            return;
        }

        setLoading(true);
        const formData = new FormData();
        formData.append("imageUrl", imageUrl);
        formData.append("link", link);
        formData.append("title", title);
        formData.append("description", description);

        const res = await createBanner(formData);
        setLoading(false);

        if (res.success) {
            toast({ title: "Banner Creado", description: "El banner fue agregado con éxito." });
            // Actualizar estado local
            const newB: Banner = {
                id: crypto.randomUUID(),
                imageUrl,
                link,
                title,
                description,
                active: true,
                order: banners.length + 1
            };
            setBanners(prev => [...prev, newB]);
            // Limpiar inputs
            setImageUrl("");
            setLink("");
            setTitle("");
            setDescription("");
        } else {
            toast({ title: "Error", description: res.error || "No se pudo crear el banner." });
        }
    };

    const handleToggle = async (banner: Banner) => {
        const nextState = !banner.active;
        setBanners(prev => prev.map(b => b.id === banner.id ? { ...b, active: nextState } : b));
        const res = await toggleBannerStatus(banner.id, nextState);
        if (!res.success) {
            // Revertir
            setBanners(prev => prev.map(b => b.id === banner.id ? { ...b, active: banner.active } : b));
            toast({ title: "Error", description: res.error || "No se pudo actualizar." });
        } else {
            toast({
                title: nextState ? "Banner Activado" : "Banner Oculto",
                description: nextState ? "Ahora es visible en la portada." : "Ya no se mostrará en la portada."
            });
        }
    };

    const handleDelete = async (id: string) => {
        if (!confirm("¿Estás seguro de que querés eliminar este banner?")) return;

        setBanners(prev => prev.filter(b => b.id !== id));
        const res = await deleteBannerAction(id);
        if (res.success) {
            toast({ title: "Banner eliminado", description: "El banner fue removido." });
        } else {
            toast({ title: "Error", description: res.error || "No se pudo eliminar." });
        }
    };

    const openEdit = (b: Banner) => {
        setEditingBanner(b);
        setEditImageUrl(b.imageUrl);
        setEditLink(b.link || "");
        setEditTitle(b.title || "");
        setEditDescription(b.description || "");
        setEditActive(b.active);
    };

    const handleUpdate = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!editingBanner) return;

        setLoading(true);
        const formData = new FormData();
        formData.append("imageUrl", editImageUrl);
        formData.append("link", editLink);
        formData.append("title", editTitle);
        formData.append("description", editDescription);
        formData.append("active", editActive ? "true" : "false");

        const res = await updateBanner(editingBanner.id, formData);
        setLoading(false);

        if (res.success) {
            setBanners(prev => prev.map(b => b.id === editingBanner.id ? {
                ...b,
                imageUrl: editImageUrl,
                link: editLink,
                title: editTitle,
                description: editDescription,
                active: editActive
            } : b));
            setEditingBanner(null);
            toast({ title: "Banner actualizado", description: "Los cambios fueron guardados." });
        } else {
            toast({ title: "Error", description: res.error || "No se pudo actualizar." });
        }
    };

    return (
        <div className="space-y-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                {/* Columna Izquierda: Formulario Crear */}
                <Card className="lg:col-span-5 rounded-3xl border-zinc-200 shadow-xl bg-white overflow-hidden">
                    <CardHeader className="bg-zinc-50/50 border-b border-zinc-100 p-6">
                        <div className="flex items-center gap-3">
                            <div className="h-10 w-10 rounded-2xl bg-[#facc15] flex items-center justify-center text-[#122241] shadow-md">
                                <Plus className="h-5 w-5 font-black" />
                            </div>
                            <div>
                                <CardTitle className="text-lg font-black text-[#122241] uppercase tracking-tight">
                                    Agregar Nuevo Banner
                                </CardTitle>
                                <CardDescription className="text-xs text-zinc-500 mt-0.5">
                                    Configurá banners rotativos para la página de inicio.
                                </CardDescription>
                            </div>
                        </div>
                    </CardHeader>
                    <CardContent className="p-6">
                        <div className="mb-6 p-4 rounded-2xl bg-amber-50 border border-amber-200/60 text-xs text-amber-900 leading-relaxed space-y-1">
                            <p className="font-bold flex items-center gap-1.5 text-amber-950">
                                <Sparkles className="h-3.5 w-3.5 text-amber-600" />
                                Formato y ubicación de imágenes:
                            </p>
                            <p>
                                Podés usar imágenes subidas a <strong>Imgur</strong>, enlaces web públicos, o imágenes guardadas en tu carpeta local <code>public/images/banners/</code> (ej: <code>/images/banners/banner_redes.png</code>).
                            </p>
                        </div>

                        <form onSubmit={handleCreate} className="space-y-4">
                            <div className="space-y-1.5">
                                <label className="text-xs font-black text-[#122241] uppercase tracking-wider">
                                    URL de la Imagen <span className="text-red-500">*</span>
                                </label>
                                <Input
                                    placeholder="Ej: https://i.imgur.com/... o /images/banners/promo.png"
                                    value={imageUrl}
                                    onChange={(e) => setImageUrl(e.target.value)}
                                    required
                                    className="h-11 rounded-xl bg-zinc-50 border-zinc-200 focus-visible:ring-[#facc15]"
                                />
                            </div>

                            {/* Preview miniatura si hay URL */}
                            {imageUrl && (
                                <div className="p-2 border rounded-xl bg-zinc-50">
                                    <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider mb-1">Vista previa:</p>
                                    <div className="relative h-28 w-full rounded-lg overflow-hidden bg-zinc-200">
                                        <img
                                            src={imageUrl}
                                            alt="Preview"
                                            className="w-full h-full object-cover"
                                            onError={(e) => (e.currentTarget.src = "https://placehold.co/800x300?text=URL+Inv%C3%A1lida")}
                                        />
                                    </div>
                                </div>
                            )}

                            <div className="space-y-1.5">
                                <label className="text-xs font-black text-[#122241] uppercase tracking-wider">
                                    Link de Destino <span className="text-zinc-400 font-normal lowercase">(opcional)</span>
                                </label>
                                <Input
                                    placeholder="Ej: /catalog o https://instagram.com/..."
                                    value={link}
                                    onChange={(e) => setLink(e.target.value)}
                                    className="h-11 rounded-xl bg-zinc-50 border-zinc-200 focus-visible:ring-[#facc15]"
                                />
                            </div>

                            <div className="space-y-1.5">
                                <label className="text-xs font-black text-[#122241] uppercase tracking-wider">
                                    Título <span className="text-zinc-400 font-normal lowercase">(opcional)</span>
                                </label>
                                <Input
                                    placeholder="Ej: Ofertas Escolares 2026"
                                    value={title}
                                    onChange={(e) => setTitle(e.target.value)}
                                    className="h-11 rounded-xl bg-zinc-50 border-zinc-200 focus-visible:ring-[#facc15]"
                                />
                            </div>

                            <div className="space-y-1.5">
                                <label className="text-xs font-black text-[#122241] uppercase tracking-wider">
                                    Descripción <span className="text-zinc-400 font-normal lowercase">(opcional)</span>
                                </label>
                                <Input
                                    placeholder="Texto breve sobre el banner..."
                                    value={description}
                                    onChange={(e) => setDescription(e.target.value)}
                                    className="h-11 rounded-xl bg-zinc-50 border-zinc-200 focus-visible:ring-[#facc15]"
                                />
                            </div>

                            <Button
                                type="submit"
                                disabled={loading}
                                className="w-full h-12 bg-[#122241] hover:bg-[#122241]/90 text-white font-black uppercase tracking-wider rounded-xl shadow-lg mt-2 transition-all hover:scale-[1.01]"
                            >
                                {loading ? (
                                    <>
                                        <Loader2 className="mr-2 h-4 w-4 animate-spin text-[#facc15]" />
                                        Guardando...
                                    </>
                                ) : (
                                    <>
                                        <Plus className="mr-2 h-4 w-4 text-[#facc15]" />
                                        Crear Banner
                                    </>
                                )}
                            </Button>
                        </form>
                    </CardContent>
                </Card>

                {/* Columna Derecha: Banners Actuales */}
                <Card className="lg:col-span-7 rounded-3xl border-zinc-200 shadow-xl bg-white overflow-hidden">
                    <CardHeader className="bg-zinc-50/50 border-b border-zinc-100 p-6 flex flex-row items-center justify-between">
                        <div className="flex items-center gap-3">
                            <div className="h-10 w-10 rounded-2xl bg-[#122241] flex items-center justify-center text-[#facc15] shadow-md">
                                <ImageIcon className="h-5 w-5 font-black" />
                            </div>
                            <div>
                                <CardTitle className="text-lg font-black text-[#122241] uppercase tracking-tight">
                                    Banners Actuales
                                </CardTitle>
                                <CardDescription className="text-xs text-zinc-500 mt-0.5">
                                    {banners.length} banner(s) registrados
                                </CardDescription>
                            </div>
                        </div>
                    </CardHeader>
                    <CardContent className="p-6 space-y-4">
                        {banners.length === 0 ? (
                            <div className="py-16 text-center border-2 border-dashed border-zinc-200 rounded-2xl text-zinc-400">
                                <ImageIcon className="h-12 w-12 mx-auto mb-2 opacity-30" />
                                <p className="font-bold text-sm">No hay banners cargados todavía.</p>
                                <p className="text-xs text-zinc-400">Completá el formulario a la izquierda para agregar el primero.</p>
                            </div>
                        ) : (
                            <div className="space-y-3">
                                {banners.map((banner) => (
                                    <div
                                        key={banner.id}
                                        className={`p-4 rounded-2xl border transition-all flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 ${
                                            banner.active ? 'bg-white border-zinc-200 hover:border-zinc-300' : 'bg-zinc-50/60 border-zinc-200 opacity-60'
                                        }`}
                                    >
                                        <div className="flex items-center gap-4 w-full sm:w-auto">
                                            {/* Miniatura */}
                                            <div className="relative h-16 w-28 rounded-xl overflow-hidden bg-zinc-100 flex-shrink-0 border border-zinc-200 shadow-sm">
                                                <img
                                                    src={banner.imageUrl}
                                                    alt={banner.title || "Banner"}
                                                    className="w-full h-full object-cover"
                                                    onError={(e) => (e.currentTarget.src = "https://placehold.co/200x100?text=Error+Img")}
                                                />
                                            </div>

                                            {/* Info */}
                                            <div className="min-w-0 flex-1">
                                                <h4 className="font-black text-sm text-[#122241] truncate">
                                                    {banner.title || <span className="italic text-zinc-400 font-normal">Sin título</span>}
                                                </h4>
                                                {banner.description && (
                                                    <p className="text-xs text-zinc-500 truncate max-w-xs">{banner.description}</p>
                                                )}
                                                {banner.link ? (
                                                    <a
                                                        href={banner.link}
                                                        target="_blank"
                                                        rel="noreferrer"
                                                        className="text-[11px] font-bold text-blue-600 hover:underline flex items-center gap-1 mt-1 truncate max-w-xs"
                                                    >
                                                        <ExternalLink className="h-3 w-3 inline flex-shrink-0" />
                                                        <span className="truncate">{banner.link}</span>
                                                    </a>
                                                ) : (
                                                    <span className="text-[11px] text-zinc-400 italic">Sin enlace de destino</span>
                                                )}
                                            </div>
                                        </div>

                                        {/* Acciones */}
                                        <div className="flex items-center gap-2 self-end sm:self-center">
                                            {/* Botón Activo/Oculto */}
                                            <Button
                                                variant="outline"
                                                size="sm"
                                                onClick={() => handleToggle(banner)}
                                                className={`rounded-xl font-bold text-xs h-9 px-3 ${
                                                    banner.active
                                                        ? 'border-green-200 bg-green-50 text-green-700 hover:bg-green-100'
                                                        : 'border-zinc-200 bg-zinc-100 text-zinc-600 hover:bg-zinc-200'
                                                }`}
                                            >
                                                {banner.active ? (
                                                    <>
                                                        <CheckCircle2 className="h-3.5 w-3.5 mr-1 text-green-600" />
                                                        Activo
                                                    </>
                                                ) : (
                                                    <>
                                                        <EyeOff className="h-3.5 w-3.5 mr-1 text-zinc-400" />
                                                        Oculto
                                                    </>
                                                )}
                                            </Button>

                                            {/* Botón Editar */}
                                            <Button
                                                variant="outline"
                                                size="icon"
                                                onClick={() => openEdit(banner)}
                                                className="h-9 w-9 rounded-xl border-zinc-200 text-zinc-700 hover:bg-zinc-100"
                                                title="Editar Banner"
                                            >
                                                <Edit className="h-4 w-4" />
                                            </Button>

                                            {/* Botón Eliminar */}
                                            <Button
                                                variant="outline"
                                                size="icon"
                                                onClick={() => handleDelete(banner.id)}
                                                className="h-9 w-9 rounded-xl border-red-200 text-red-600 hover:bg-red-50 hover:text-red-700"
                                                title="Eliminar Banner"
                                            >
                                                <Trash2 className="h-4 w-4" />
                                            </Button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </CardContent>
                </Card>
            </div>

            {/* Modal de Edición */}
            {editingBanner && (
                <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                    <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-lg w-full shadow-2xl space-y-6 relative border border-zinc-200 animate-in fade-in zoom-in-95 duration-200">
                        <div className="flex items-center justify-between border-b pb-4">
                            <h3 className="text-xl font-black text-[#122241] uppercase tracking-tight flex items-center gap-2">
                                <Edit className="h-5 w-5 text-[#facc15]" />
                                Editar Banner
                            </h3>
                            <button
                                onClick={() => setEditingBanner(null)}
                                className="h-8 w-8 rounded-full bg-zinc-100 hover:bg-zinc-200 flex items-center justify-center text-zinc-500"
                            >
                                <X className="h-4 w-4" />
                            </button>
                        </div>

                        <form onSubmit={handleUpdate} className="space-y-4">
                            <div className="space-y-1.5">
                                <label className="text-xs font-black text-[#122241] uppercase tracking-wider">
                                    URL de la Imagen <span className="text-red-500">*</span>
                                </label>
                                <Input
                                    value={editImageUrl}
                                    onChange={(e) => setEditImageUrl(e.target.value)}
                                    required
                                    className="h-11 rounded-xl bg-zinc-50"
                                />
                            </div>

                            <div className="space-y-1.5">
                                <label className="text-xs font-black text-[#122241] uppercase tracking-wider">
                                    Link de Destino
                                </label>
                                <Input
                                    value={editLink}
                                    onChange={(e) => setEditLink(e.target.value)}
                                    placeholder="/catalog o https://..."
                                    className="h-11 rounded-xl bg-zinc-50"
                                />
                            </div>

                            <div className="space-y-1.5">
                                <label className="text-xs font-black text-[#122241] uppercase tracking-wider">
                                    Título
                                </label>
                                <Input
                                    value={editTitle}
                                    onChange={(e) => setEditTitle(e.target.value)}
                                    className="h-11 rounded-xl bg-zinc-50"
                                />
                            </div>

                            <div className="space-y-1.5">
                                <label className="text-xs font-black text-[#122241] uppercase tracking-wider">
                                    Descripción
                                </label>
                                <Input
                                    value={editDescription}
                                    onChange={(e) => setEditDescription(e.target.value)}
                                    className="h-11 rounded-xl bg-zinc-50"
                                />
                            </div>

                            <div className="flex items-center gap-2 pt-2">
                                <input
                                    type="checkbox"
                                    id="editActive"
                                    checked={editActive}
                                    onChange={(e) => setEditActive(e.target.checked)}
                                    className="h-4 w-4 rounded text-[#122241] focus:ring-[#facc15]"
                                />
                                <label htmlFor="editActive" className="text-xs font-bold text-[#122241] select-none cursor-pointer">
                                    Banner Activo (Visible en portada)
                                </label>
                            </div>

                            <div className="flex gap-3 pt-4 border-t">
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={() => setEditingBanner(null)}
                                    className="flex-1 rounded-xl h-11"
                                >
                                    Cancelar
                                </Button>
                                <Button
                                    type="submit"
                                    disabled={loading}
                                    className="flex-1 bg-[#122241] hover:bg-[#122241]/90 text-white font-black rounded-xl h-11"
                                >
                                    {loading ? <Loader2 className="h-4 w-4 animate-spin text-[#facc15]" /> : "Guardar Cambios"}
                                </Button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
