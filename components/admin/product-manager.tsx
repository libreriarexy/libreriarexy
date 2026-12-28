"use client";

import { useState, useMemo } from "react";
import { Product } from "@/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import {
    createProductAction,
    updateProductAction,
    quickUpdateStockAction,
    toggleProductActiveAction,
    deleteProductAction
} from "@/app/actions/products";
import { toast } from "@/components/ui/use-toast-simplified";
import {
    Plus,
    Search,
    Edit,
    Trash2,
    Package,
    AlertCircle,
    CheckCircle2,
    Loader2,
    Minus,
    X,
    TrendingUp,
    Filter,
    Lock,
    Image as ImageIcon,
    Printer
} from "lucide-react";
import Link from "next/link";

interface ProductManagerProps {
    initialProducts: Product[];
    alertCounts?: Record<string, number>;
    managedProductIds?: string[];
}

export function ProductManager({ initialProducts, alertCounts = {}, managedProductIds = [] }: ProductManagerProps) {
    const managedSet = useMemo(() => new Set(managedProductIds), [managedProductIds]);
    const [products, setProducts] = useState<Product[]>(initialProducts);
    const [searchTerm, setSearchTerm] = useState("");
    const [stockFilter, setStockFilter] = useState<"ALL" | "IN_STOCK" | "OUT_OF_STOCK">("ALL");
    const [categoryFilter, setCategoryFilter] = useState("TODAS");

    const [isCreateOpen, setIsCreateOpen] = useState(false);
    const [editingProduct, setEditingProduct] = useState<Product | null>(null);
    const [loading, setLoading] = useState(false);

    // Obtener categorías únicas
    const categories = useMemo(() => {
        const set = new Set(products.map(p => p.category || "General"));
        return ["TODAS", ...Array.from(set)];
    }, [products]);

    // Filtrar productos
    const filteredProducts = useMemo(() => {
        return products.filter(p => {
            const matchesSearch = p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                (p.category && p.category.toLowerCase().includes(searchTerm.toLowerCase()));

            const matchesCategory = categoryFilter === "TODAS" || p.category === categoryFilter;

            const matchesStock =
                stockFilter === "ALL" ? true :
                stockFilter === "IN_STOCK" ? (p.stock || 0) > 0 :
                (p.stock || 0) <= 0;

            return matchesSearch && matchesCategory && matchesStock;
        });
    }, [products, searchTerm, categoryFilter, stockFilter]);

    // Quick stock change (+ / -)
    const handleStockDelta = async (productId: string, delta: number) => {
        setProducts(prev => prev.map(p => {
            if (p.id === productId) {
                return { ...p, stock: Math.max(0, (p.stock || 0) + delta) };
            }
            return p;
        }));

        const res = await quickUpdateStockAction(productId, delta);
        if (!res.success) {
            toast({ title: "Error", description: res.error || "No se pudo actualizar el stock." });
        }
    };

    // Toggle active
    const handleToggleActive = async (product: Product) => {
        const nextState = !product.active;
        setProducts(prev => prev.map(p => p.id === product.id ? { ...p, active: nextState } : b(p)));
        function b(p: Product) { return p; }

        const res = await toggleProductActiveAction(product.id, nextState);
        if (!res.success) {
            setProducts(prev => prev.map(p => p.id === product.id ? { ...p, active: product.active } : p));
            toast({ title: "Error", description: res.error || "No se pudo cambiar estado." });
        } else {
            toast({
                title: nextState ? "Producto Habilitado" : "Producto Oculto",
                description: nextState ? "Ahora es visible en el catálogo." : "Ya no aparecerá en el catálogo."
            });
        }
    };

    // Delete
    const handleDelete = async (id: string, name: string) => {
        if (!confirm(`¿Eliminar "${name}" del catálogo?`)) return;

        setProducts(prev => prev.filter(p => p.id !== id));
        const res = await deleteProductAction(id);
        if (res.success) {
            toast({ title: "Producto eliminado", description: "El producto fue removido." });
        } else {
            toast({ title: "Error", description: res.error || "No se pudo eliminar." });
        }
    };

    // Submit Crear Producto
    const handleCreateSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        setLoading(true);
        const form = e.currentTarget;
        const formData = new FormData(form);

        const res = await createProductAction(formData);
        setLoading(false);

        if (res.success) {
            const newP: Product = {
                id: crypto.randomUUID(),
                name: formData.get("name") as string,
                category: (formData.get("category") as string) || "General",
                price: parseFloat(formData.get("price") as string) || 0,
                cost: parseFloat(formData.get("cost") as string) || 0,
                stock: parseInt(formData.get("stock") as string) || 0,
                imageUrl: (formData.get("imageUrl") as string) || "",
                description: (formData.get("description") as string) || "",
                active: true,
                tag: (formData.get("tag") as string)?.trim() || ""
            };
            setProducts(prev => [newP, ...prev]);
            setIsCreateOpen(false);
            toast({ title: "Producto Creado", description: "Se agregó el producto exitosamente." });
        } else {
            toast({ title: "Error", description: res.error || "No se pudo crear el producto." });
        }
    };

    // Submit Editar Producto
    const handleEditSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        if (!editingProduct) return;

        setLoading(true);
        const form = e.currentTarget;
        const formData = new FormData(form);

        const res = await updateProductAction(editingProduct.id, formData);
        setLoading(false);

        if (res.success) {
            const isLocked = managedSet.has(editingProduct.id);
            const updated: Product = isLocked
                ? {
                    ...editingProduct,
                    imageUrl: (formData.get("imageUrl") as string) || "",
                }
                : {
                    ...editingProduct,
                    name: formData.get("name") as string,
                    category: (formData.get("category") as string) || "General",
                    price: parseFloat(formData.get("price") as string) || 0,
                    cost: parseFloat(formData.get("cost") as string) || 0,
                    stock: parseInt(formData.get("stock") as string) || 0,
                    imageUrl: (formData.get("imageUrl") as string) || "",
                    description: (formData.get("description") as string) || "",
                    active: formData.get("active") === "true",
                    tag: (formData.get("tag") as string)?.trim() || ""
                };
            setProducts(prev => prev.map(p => p.id === editingProduct.id ? updated : p));
            setEditingProduct(null);
            toast({
                title: isLocked ? "Imagen Actualizada" : "Producto Actualizado",
                description: isLocked ? "Se actualizó la imagen del insumo correctamente." : "Cambios guardados con éxito."
            });
        } else {
            toast({ title: "Error", description: res.error || "No se pudo actualizar." });
        }
    };

    return (
        <div className="space-y-6">
            {/* Barra superior de acciones y filtros */}
            <div className="flex flex-col md:flex-row gap-4 justify-between items-stretch md:items-center">
                <div className="flex flex-wrap gap-2 items-center flex-1">
                    {/* Buscador */}
                    <div className="relative flex-1 min-w-[200px] max-w-md">
                        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400" />
                        <Input
                            placeholder="Buscar por nombre o categoría..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="pl-10 h-11 rounded-2xl bg-white border-zinc-200"
                        />
                    </div>

                    {/* Filtro Categoría */}
                    <select
                        value={categoryFilter}
                        onChange={(e) => setCategoryFilter(e.target.value)}
                        className="h-11 px-3 rounded-2xl bg-white border border-zinc-200 text-xs font-bold text-[#122241] focus:outline-none focus:ring-2 focus:ring-[#facc15]"
                    >
                        {categories.map(c => (
                            <option key={c} value={c}>{c}</option>
                        ))}
                    </select>

                    {/* Filtro Stock */}
                    <div className="flex bg-zinc-200/70 p-1 rounded-2xl text-xs font-bold">
                        <button
                            onClick={() => setStockFilter("ALL")}
                            className={`px-3 py-1.5 rounded-xl transition-all ${
                                stockFilter === "ALL" ? "bg-white text-[#122241] shadow-sm font-black" : "text-zinc-600 hover:text-zinc-900"
                            }`}
                        >
                            Todos ({products.length})
                        </button>
                        <button
                            onClick={() => setStockFilter("IN_STOCK")}
                            className={`px-3 py-1.5 rounded-xl transition-all ${
                                stockFilter === "IN_STOCK" ? "bg-white text-green-700 shadow-sm font-black" : "text-zinc-600 hover:text-zinc-900"
                            }`}
                        >
                            Con Stock ({products.filter(p => (p.stock || 0) > 0).length})
                        </button>
                        <button
                            onClick={() => setStockFilter("OUT_OF_STOCK")}
                            className={`px-3 py-1.5 rounded-xl transition-all ${
                                stockFilter === "OUT_OF_STOCK" ? "bg-white text-red-600 shadow-sm font-black" : "text-zinc-600 hover:text-zinc-900"
                            }`}
                        >
                            Agotados ({products.filter(p => (p.stock || 0) <= 0).length})
                        </button>
                    </div>
                </div>

                {/* Botón Nuevo Producto */}
                <Button
                    onClick={() => setIsCreateOpen(true)}
                    className="h-11 px-5 bg-[#122241] hover:bg-[#122241]/90 text-white font-black rounded-2xl shadow-lg flex items-center gap-2 flex-shrink-0"
                >
                    <Plus className="h-4 w-4 text-[#facc15]" />
                    Nuevo Producto
                </Button>
            </div>

            {/* Tabla de Productos */}
            <Card className="rounded-3xl border-zinc-200 shadow-xl bg-white overflow-hidden">
                <CardHeader className="bg-zinc-50/50 border-b border-zinc-100 p-6 flex flex-row items-center justify-between">
                    <div>
                        <CardTitle className="text-lg font-black text-[#122241] uppercase tracking-tight flex items-center gap-2">
                            <Package className="h-5 w-5 text-[#facc15]" />
                            Artículos Registrados ({filteredProducts.length})
                        </CardTitle>
                        <CardDescription className="text-xs text-zinc-500 mt-0.5">
                            Podés ajustar el stock directamente con los botones + y -, o hacer clic en el lápiz para editar.
                        </CardDescription>
                    </div>
                </CardHeader>
                <CardContent className="p-0">
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm text-left">
                            <thead className="bg-zinc-50 border-b text-[10px] font-black uppercase tracking-wider text-zinc-500">
                                <tr>
                                    <th className="py-4 px-4 w-16">Foto</th>
                                    <th className="py-4 px-4">Producto / Categoría</th>
                                    <th className="py-4 px-4 text-right">Costo</th>
                                    <th className="py-4 px-4 text-right">Precio Venta</th>
                                    <th className="py-4 px-4 text-right">Margen</th>
                                    <th className="py-4 px-4 text-center">Stock</th>
                                    <th className="py-4 px-4 text-center">Estado</th>
                                    <th className="py-4 px-4 text-right">Acciones</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-zinc-100">
                                {filteredProducts.length === 0 ? (
                                    <tr>
                                        <td colSpan={8} className="py-12 text-center text-zinc-400">
                                            No se encontraron productos con los filtros seleccionados.
                                        </td>
                                    </tr>
                                ) : (
                                    filteredProducts.map((product) => {
                                        const profit = (product.price || 0) - (product.cost || 0);
                                        const marginPercent = product.price > 0 ? ((profit / product.price) * 100).toFixed(0) : 0;
                                        const hasStock = (product.stock || 0) > 0;

                                        return (
                                            <tr
                                                key={product.id}
                                                className={`transition-colors hover:bg-zinc-50/70 ${!product.active ? "opacity-50 bg-zinc-50/30" : ""}`}
                                            >
                                                {/* Foto */}
                                                <td className="py-3 px-4">
                                                    <div className="relative h-12 w-12 rounded-xl overflow-hidden bg-zinc-100 border border-zinc-200 flex-shrink-0">
                                                        <img
                                                            src={product.imageUrl || "/logo.jpg"}
                                                            alt={product.name}
                                                            className="w-full h-full object-contain p-1"
                                                            onError={(e) => (e.currentTarget.src = "https://placehold.co/100x100?text=Rexy")}
                                                        />
                                                    </div>
                                                </td>

                                                {/* Nombre y categoría */}
                                                <td className="py-3 px-4 max-w-xs">
                                                    <p className="font-black text-sm text-[#122241] truncate">{product.name}</p>
                                                    <div className="flex flex-wrap items-center gap-1.5 mt-0.5">
                                                        <span className="inline-block text-[10px] font-bold uppercase tracking-wider text-amber-900 bg-amber-100 px-2 py-0.5 rounded">
                                                            {product.category || "General"}
                                                        </span>
                                                        {managedSet.has(product.id) && (
                                                            <span
                                                                className="inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-wider text-[#122241] bg-blue-100 border border-blue-200 px-2 py-0.5 rounded-full"
                                                                title="Costos y precios gestionados desde la pestaña Impresiones (Tintas y Hojas). Acá solo podés cambiar la imagen."
                                                            >
                                                                <Lock className="h-2.5 w-2.5" />
                                                                Tintas y Hojas
                                                            </span>
                                                        )}
                                                        {product.tag && (
                                                            <span className="inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-wider text-red-700 bg-red-100 border border-red-200 px-2 py-0.5 rounded-full">
                                                                🏷️ {product.tag}
                                                            </span>
                                                        )}
                                                    </div>
                                                </td>

                                                {/* Costo */}
                                                <td className="py-3 px-4 text-right font-mono text-zinc-600 text-xs">
                                                    ${(product.cost || 0).toLocaleString("es-AR")}
                                                </td>

                                                {/* Precio Venta */}
                                                <td className="py-3 px-4 text-right font-mono font-black text-sm text-[#122241]">
                                                    ${(product.price || 0).toLocaleString("es-AR")}
                                                </td>

                                                {/* Margen */}
                                                <td className="py-3 px-4 text-right">
                                                    <span className={`inline-flex items-center text-xs font-black font-mono px-2 py-0.5 rounded-md ${
                                                        profit > 0 ? "bg-green-100 text-green-700" : "bg-zinc-100 text-zinc-500"
                                                    }`}>
                                                        +${profit.toLocaleString("es-AR")} ({marginPercent}%)
                                                    </span>
                                                </td>

                                                {/* Stock con botones rápidos */}
                                                <td className="py-3 px-4 text-center">
                                                    <div className="inline-flex flex-col items-center">
                                                        <div className="inline-flex items-center gap-1.5 bg-zinc-100 rounded-xl p-1 border border-zinc-200">
                                                            <button
                                                                onClick={() => handleStockDelta(product.id, -1)}
                                                                disabled={(product.stock || 0) <= 0}
                                                                className="h-6 w-6 rounded-lg bg-white hover:bg-zinc-200 flex items-center justify-center text-[#122241] font-bold shadow-xs disabled:opacity-30 cursor-pointer"
                                                                title="Restar 1"
                                                            >
                                                                <Minus className="h-3 w-3" />
                                                            </button>
                                                            <span className={`w-10 text-center font-black text-xs ${hasStock ? "text-[#122241]" : "text-red-500 font-extrabold"}`}>
                                                                {product.stock || 0}
                                                            </span>
                                                            <button
                                                                onClick={() => handleStockDelta(product.id, 1)}
                                                                className="h-6 w-6 rounded-lg bg-white hover:bg-zinc-200 flex items-center justify-center text-[#122241] font-bold shadow-xs cursor-pointer"
                                                                title="Sumar 1"
                                                            >
                                                                <Plus className="h-3 w-3" />
                                                            </button>
                                                        </div>
                                                        {alertCounts[product.id] ? (
                                                            <span className="inline-flex items-center gap-1 text-[10px] font-black text-amber-800 bg-amber-100 border border-amber-300 px-2 py-0.5 rounded-full mt-1.5 shadow-xs" title={`${alertCounts[product.id]} cliente(s) esperando reposición de este producto`}>
                                                                🔔 {alertCounts[product.id]} en espera
                                                            </span>
                                                        ) : null}
                                                    </div>
                                                </td>

                                                {/* Estado */}
                                                <td className="py-3 px-4 text-center">
                                                    <button
                                                        onClick={() => handleToggleActive(product)}
                                                        className={`text-[10px] font-black uppercase tracking-wider px-2.5 py-1 rounded-full border transition-all ${
                                                            product.active
                                                                ? "bg-green-50 border-green-200 text-green-700 hover:bg-green-100"
                                                                : "bg-zinc-100 border-zinc-200 text-zinc-500 hover:bg-zinc-200"
                                                        }`}
                                                    >
                                                        {product.active ? "Activo" : "Oculto"}
                                                    </button>
                                                </td>

                                                {/* Acciones */}
                                                <td className="py-3 px-4 text-right">
                                                    <div className="flex items-center justify-end gap-1.5">
                                                        <Button
                                                            variant="outline"
                                                            size="icon"
                                                            onClick={() => setEditingProduct(product)}
                                                            className="h-8 w-8 rounded-xl border-zinc-200 hover:bg-zinc-100 text-[#122241]"
                                                            title={managedSet.has(product.id) ? "Cambiar Imagen (gestionado en Tintas y Hojas)" : "Editar Producto"}
                                                        >
                                                            {managedSet.has(product.id) ? (
                                                                <ImageIcon className="h-3.5 w-3.5 text-blue-600" />
                                                            ) : (
                                                                <Edit className="h-3.5 w-3.5" />
                                                            )}
                                                        </Button>
                                                        {!managedSet.has(product.id) && (
                                                            <Button
                                                                variant="outline"
                                                                size="icon"
                                                                onClick={() => handleDelete(product.id, product.name)}
                                                                className="h-8 w-8 rounded-xl border-red-200 hover:bg-red-50 text-red-600"
                                                                title="Eliminar Producto"
                                                            >
                                                                <Trash2 className="h-3.5 w-3.5" />
                                                            </Button>
                                                        )}
                                                    </div>
                                                </td>
                                            </tr>
                                        );
                                    })
                                )}
                            </tbody>
                        </table>
                    </div>
                </CardContent>
            </Card>

            {/* Modal: Crear Producto */}
            {isCreateOpen && (
                <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                    <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-lg w-full shadow-2xl space-y-5 border border-zinc-200 max-h-[90vh] overflow-y-auto">
                        <div className="flex items-center justify-between border-b pb-4">
                            <h3 className="text-xl font-black text-[#122241] uppercase tracking-tight flex items-center gap-2">
                                <Plus className="h-5 w-5 text-[#facc15]" />
                                Nuevo Producto
                            </h3>
                            <button
                                onClick={() => setIsCreateOpen(false)}
                                className="h-8 w-8 rounded-full bg-zinc-100 hover:bg-zinc-200 flex items-center justify-center text-zinc-500"
                            >
                                <X className="h-4 w-4" />
                            </button>
                        </div>

                        <form onSubmit={handleCreateSubmit} className="space-y-4">
                            <div className="space-y-1">
                                <label className="text-xs font-black text-[#122241] uppercase tracking-wider">
                                    Nombre del Producto <span className="text-red-500">*</span>
                                </label>
                                <Input name="name" required placeholder="Ej: Resma Autor A4 75gr" className="h-11 rounded-xl bg-zinc-50" />
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <div className="space-y-1">
                                    <label className="text-xs font-black text-[#122241] uppercase tracking-wider">
                                        Categoría
                                    </label>
                                    <Input name="category" placeholder="Ej: Papelería, Marcadores..." className="h-11 rounded-xl bg-zinc-50" />
                                </div>
                                <div className="space-y-1">
                                    <label className="text-xs font-black text-[#122241] uppercase tracking-wider">
                                        Stock Inicial
                                    </label>
                                    <Input name="stock" type="number" defaultValue="10" min="0" className="h-11 rounded-xl bg-zinc-50" />
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <div className="space-y-1">
                                    <label className="text-xs font-black text-[#122241] uppercase tracking-wider">
                                        Costo de Compra ($)
                                    </label>
                                    <Input name="cost" type="number" step="any" placeholder="0" className="h-11 rounded-xl bg-zinc-50" />
                                </div>
                                <div className="space-y-1">
                                    <label className="text-xs font-black text-[#122241] uppercase tracking-wider">
                                        Precio de Venta ($) <span className="text-red-500">*</span>
                                    </label>
                                    <Input name="price" type="number" step="any" required placeholder="0" className="h-11 rounded-xl bg-zinc-50" />
                                </div>
                            </div>

                            <div className="space-y-1">
                                <label className="text-xs font-black text-[#122241] uppercase tracking-wider">
                                    URL de la Imagen
                                </label>
                                <Input name="imageUrl" placeholder="https://... o /images/..." className="h-11 rounded-xl bg-zinc-50" />
                            </div>

                            <div className="space-y-1">
                                <label className="text-xs font-black text-[#122241] uppercase tracking-wider">
                                    Descripción / Detalle
                                </label>
                                <Input name="description" placeholder="Descripción breve del artículo..." className="h-11 rounded-xl bg-zinc-50" />
                            </div>

                            <div className="space-y-1.5">
                                <div className="flex items-center justify-between">
                                    <label className="text-xs font-black text-[#122241] uppercase tracking-wider">
                                        Etiqueta Destacada (Opcional)
                                    </label>
                                    <span className="text-[10px] text-zinc-400">Ej: Oferta, Nuevo, Destacado</span>
                                </div>
                                <Input
                                    id="createProdTag"
                                    name="tag"
                                    placeholder="Escribí una etiqueta o elegí un atajo..."
                                    className="h-11 rounded-xl bg-zinc-50"
                                />
                                <div className="flex flex-wrap gap-1.5 pt-1">
                                    {["Oferta", "Nuevo", "Destacado", "Liquidación"].map((t) => (
                                        <button
                                            key={t}
                                            type="button"
                                            onClick={() => {
                                                const el = document.getElementById("createProdTag") as HTMLInputElement;
                                                if (el) el.value = t;
                                            }}
                                            className="text-[10px] font-bold px-2 py-0.5 rounded-lg bg-zinc-100 hover:bg-[#facc15] hover:text-[#122241] text-zinc-700 transition-colors"
                                        >
                                            +{t}
                                        </button>
                                    ))}
                                    <button
                                        type="button"
                                        onClick={() => {
                                            const el = document.getElementById("createProdTag") as HTMLInputElement;
                                            if (el) el.value = "";
                                        }}
                                        className="text-[10px] font-bold px-2 py-0.5 rounded-lg bg-zinc-100 hover:bg-zinc-200 text-zinc-400 transition-colors"
                                    >
                                        Sin etiqueta
                                    </button>
                                </div>
                            </div>

                            <div className="flex gap-3 pt-4 border-t">
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={() => setIsCreateOpen(false)}
                                    className="flex-1 rounded-xl h-11"
                                >
                                    Cancelar
                                </Button>
                                <Button
                                    type="submit"
                                    disabled={loading}
                                    className="flex-1 bg-[#122241] hover:bg-[#122241]/90 text-white font-black rounded-xl h-11"
                                >
                                    {loading ? <Loader2 className="h-4 w-4 animate-spin text-[#facc15]" /> : "Guardar Producto"}
                                </Button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Modal: Editar Producto */}
            {editingProduct && (() => {
                const isLocked = managedSet.has(editingProduct.id);
                return (
                <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                    <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-lg w-full shadow-2xl space-y-5 border border-zinc-200 max-h-[90vh] overflow-y-auto">
                        <div className="flex items-center justify-between border-b pb-4">
                            <h3 className="text-xl font-black text-[#122241] uppercase tracking-tight flex items-center gap-2">
                                {isLocked ? (
                                    <ImageIcon className="h-5 w-5 text-blue-600" />
                                ) : (
                                    <Edit className="h-5 w-5 text-[#facc15]" />
                                )}
                                {isLocked ? "Editar Imagen del Insumo" : "Editar Producto"}
                            </h3>
                            <button
                                onClick={() => setEditingProduct(null)}
                                className="h-8 w-8 rounded-full bg-zinc-100 hover:bg-zinc-200 flex items-center justify-center text-zinc-500"
                            >
                                <X className="h-4 w-4" />
                            </button>
                        </div>

                        {isLocked && (
                            <div className="bg-blue-50 border border-blue-200 rounded-2xl p-4 space-y-2">
                                <div className="flex items-start gap-2.5 text-xs text-[#122241]">
                                    <Lock className="h-4 w-4 text-blue-600 shrink-0 mt-0.5" />
                                    <div>
                                        <p className="font-black uppercase tracking-wider text-blue-900">
                                            Gestionado desde Tintas y Hojas
                                        </p>
                                        <p className="text-zinc-600 mt-1">
                                            Para evitar conflictos en el cálculo de impresiones, el nombre, costo y precio de este artículo se modifican solo desde <strong>Impresiones</strong>. Acá únicamente podés cargar o cambiar su imagen.
                                        </p>
                                    </div>
                                </div>
                                <Link
                                    href="/admin/impresiones"
                                    className="inline-flex items-center gap-1.5 text-xs font-black text-blue-700 hover:underline pl-6"
                                >
                                    <Printer className="h-3.5 w-3.5" />
                                    Ir a Impresiones (Tintas y Hojas) →
                                </Link>
                            </div>
                        )}

                        <form onSubmit={handleEditSubmit} className="space-y-4">
                            <div className="space-y-1">
                                <label className="text-xs font-black text-[#122241] uppercase tracking-wider">
                                    URL de la Imagen
                                </label>
                                <Input
                                    name="imageUrl"
                                    defaultValue={editingProduct.imageUrl}
                                    placeholder="https://..."
                                    className="h-11 rounded-xl bg-zinc-50 border-zinc-300"
                                />
                            </div>

                            {!isLocked && (
                                <>
                                    <div className="space-y-1">
                                        <label className="text-xs font-black text-[#122241] uppercase tracking-wider">
                                            Nombre del Producto <span className="text-red-500">*</span>
                                        </label>
                                        <Input name="name" defaultValue={editingProduct.name} required className="h-11 rounded-xl bg-zinc-50" />
                                    </div>

                                    <div className="grid grid-cols-2 gap-3">
                                        <div className="space-y-1">
                                            <label className="text-xs font-black text-[#122241] uppercase tracking-wider">
                                                Categoría
                                            </label>
                                            <Input name="category" defaultValue={editingProduct.category} className="h-11 rounded-xl bg-zinc-50" />
                                        </div>
                                        <div className="space-y-1">
                                            <label className="text-xs font-black text-[#122241] uppercase tracking-wider">
                                                Stock
                                            </label>
                                            <Input name="stock" type="number" defaultValue={editingProduct.stock} className="h-11 rounded-xl bg-zinc-50" />
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-2 gap-3">
                                        <div className="space-y-1">
                                            <label className="text-xs font-black text-[#122241] uppercase tracking-wider">
                                                Costo de Compra ($)
                                            </label>
                                            <Input name="cost" type="number" step="any" defaultValue={editingProduct.cost} className="h-11 rounded-xl bg-zinc-50" />
                                        </div>
                                        <div className="space-y-1">
                                            <label className="text-xs font-black text-[#122241] uppercase tracking-wider">
                                                Precio de Venta ($) <span className="text-red-500">*</span>
                                            </label>
                                            <Input name="price" type="number" step="any" defaultValue={editingProduct.price} required className="h-11 rounded-xl bg-zinc-50" />
                                        </div>
                                    </div>

                                    <div className="space-y-1">
                                        <label className="text-xs font-black text-[#122241] uppercase tracking-wider">
                                            Descripción / Detalle
                                        </label>
                                        <Input name="description" defaultValue={editingProduct.description} className="h-11 rounded-xl bg-zinc-50" />
                                    </div>

                                    <div className="space-y-1.5">
                                        <div className="flex items-center justify-between">
                                            <label className="text-xs font-black text-[#122241] uppercase tracking-wider">
                                                Etiqueta Destacada (Opcional)
                                            </label>
                                            <span className="text-[10px] text-zinc-400">Ej: Oferta, Nuevo, Destacado</span>
                                        </div>
                                        <Input
                                            id="editProdTag"
                                            name="tag"
                                            defaultValue={editingProduct.tag || ""}
                                            placeholder="Escribí una etiqueta o elegí un atajo..."
                                            className="h-11 rounded-xl bg-zinc-50"
                                        />
                                        <div className="flex flex-wrap gap-1.5 pt-1">
                                            {["Oferta", "Nuevo", "Destacado", "Liquidación"].map((t) => (
                                                <button
                                                    key={t}
                                                    type="button"
                                                    onClick={() => {
                                                        const el = document.getElementById("editProdTag") as HTMLInputElement;
                                                        if (el) el.value = t;
                                                    }}
                                                    className="text-[10px] font-bold px-2 py-0.5 rounded-lg bg-zinc-100 hover:bg-[#facc15] hover:text-[#122241] text-zinc-700 transition-colors"
                                                >
                                                    +{t}
                                                </button>
                                            ))}
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    const el = document.getElementById("editProdTag") as HTMLInputElement;
                                                    if (el) el.value = "";
                                                }}
                                                className="text-[10px] font-bold px-2 py-0.5 rounded-lg bg-zinc-100 hover:bg-zinc-200 text-zinc-400 transition-colors"
                                            >
                                                Quitar etiqueta
                                            </button>
                                        </div>
                                    </div>

                                    <div className="flex items-center gap-2 pt-1">
                                        <input
                                            type="checkbox"
                                            name="active"
                                            id="editProdActive"
                                            value="true"
                                            defaultChecked={editingProduct.active}
                                            className="h-4 w-4 rounded text-[#122241] focus:ring-[#facc15]"
                                        />
                                        <label htmlFor="editProdActive" className="text-xs font-bold text-[#122241] select-none cursor-pointer">
                                            Producto Activo (Visible en catálogo)
                                        </label>
                                    </div>
                                </>
                            )}

                            {isLocked && (
                                <div className="bg-zinc-50 rounded-2xl p-4 text-xs space-y-1.5 text-zinc-600 border border-zinc-100">
                                    <p><strong className="text-[#122241]">Artículo:</strong> {editingProduct.name}</p>
                                    <p><strong className="text-[#122241]">Costo actual:</strong> ${(editingProduct.cost || 0).toLocaleString("es-AR")}</p>
                                    <p><strong className="text-[#122241]">Precio actual:</strong> ${(editingProduct.price || 0).toLocaleString("es-AR")}</p>
                                </div>
                            )}

                            <div className="flex gap-3 pt-4 border-t">
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={() => setEditingProduct(null)}
                                    className="flex-1 rounded-xl h-11"
                                >
                                    Cancelar
                                </Button>
                                <Button
                                    type="submit"
                                    disabled={loading}
                                    className="flex-1 bg-[#122241] hover:bg-[#122241]/90 text-white font-black rounded-xl h-11"
                                >
                                    {loading ? <Loader2 className="h-4 w-4 animate-spin text-[#facc15]" /> : (isLocked ? "Guardar Imagen" : "Guardar Cambios")}
                                </Button>
                            </div>
                        </form>
                    </div>
                </div>
                );
            })()}
        </div>
    );
}
