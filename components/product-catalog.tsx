"use client";

import { useState, useMemo, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { Product } from "@/types";
import { ProductCard } from "@/components/product-card";
import { Input } from "@/components/ui/input";
import { Search, Filter, SlidersHorizontal, Heart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useFavorites } from "@/context/favorites-context";
import { cn } from "@/lib/utils";

interface ProductCatalogProps {
    initialProducts: Product[];
}

export function ProductCatalog({ initialProducts }: ProductCatalogProps) {
    const searchParams = useSearchParams();
    const { favorites } = useFavorites();
    const [search, setSearch] = useState("");
    const [selectedCategory, setSelectedCategory] = useState("Todas");
    const [minPrice, setMinPrice] = useState("");
    const [maxPrice, setMaxPrice] = useState("");
    const [sortBy, setSortBy] = useState("default");
    const [onlyFavorites, setOnlyFavorites] = useState(false);

    // Extract unique categories
    const categories = useMemo(() => {
        const cats = initialProducts.map(p => p.category).filter(Boolean);
        return ["Todas", ...Array.from(new Set(cats))];
    }, [initialProducts]);

    // Sync with URL query parameters
    useEffect(() => {
        const categoryParam = searchParams.get("category");
        const searchParam = searchParams.get("search");

        if (categoryParam) {
            const matched = categories.find(c => c.toLowerCase() === categoryParam.toLowerCase());
            setSelectedCategory(matched || categoryParam);
        }
        if (searchParam) {
            setSearch(searchParam);
        }
    }, [searchParams, categories]);

    // Filter and Sort Logic
    const filteredProducts = useMemo(() => {
        let results = initialProducts.filter(p => {
            const matchesSearch = p.name.toLowerCase().includes(search.toLowerCase()) ||
                p.description.toLowerCase().includes(search.toLowerCase());
            const matchesCategory = selectedCategory === "Todas" || p.category === selectedCategory;

            const price = p.price;
            const matchesMinPrice = minPrice === "" || price >= parseFloat(minPrice);
            const matchesMaxPrice = maxPrice === "" || price <= parseFloat(maxPrice);
            const matchesFav = !onlyFavorites || favorites.includes(p.id);

            return matchesSearch && matchesCategory && matchesMinPrice && matchesMaxPrice && matchesFav;
        });

        // Sorting
        if (sortBy === "price-asc") {
            results.sort((a, b) => a.price - b.price);
        } else if (sortBy === "price-desc") {
            results.sort((a, b) => b.price - a.price);
        } else if (sortBy === "name-asc") {
            results.sort((a, b) => a.name.localeCompare(b.name));
        }

        return results;
    }, [initialProducts, search, selectedCategory, minPrice, maxPrice, sortBy, onlyFavorites, favorites]);

    return (
        <div className="space-y-8">
            {/* Search and Filters Bar */}
            <div className="bg-white/90 backdrop-blur-md p-6 rounded-2xl shadow-xl border border-white/20 space-y-4">
                <div className="flex flex-col md:flex-row gap-4">
                    {/* Search Input */}
                    <div className="relative flex-1">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#122241]/60" />
                        <Input
                            placeholder="¿Qué estás buscando? (ej: marcadores, resmas...)"
                            className="pl-10 h-12 bg-white/50 border-zinc-200 text-[#122241] placeholder:text-[#122241]/40 focus-visible:ring-primary/20"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                        />
                    </div>
                </div>

                <div className="flex flex-wrap items-center gap-4 pt-2">
                    {/* Category Filter */}
                    <div className="flex flex-col gap-1.5 flex-1 min-w-[200px]">
                        <label className="text-[10px] font-bold uppercase tracking-widest text-[#122241]/70 px-1">Categoría</label>
                        <select
                            className="h-10 w-full rounded-md border border-zinc-200 bg-white/80 px-3 py-2 text-sm text-[#122241] font-medium focus:outline-none focus:ring-2 focus:ring-primary/20"
                            value={selectedCategory}
                            onChange={(e) => setSelectedCategory(e.target.value)}
                        >
                            {categories.map(cat => (
                                <option key={cat} value={cat} className="text-[#122241]">{cat}</option>
                            ))}
                        </select>
                    </div>

                    {/* Price Range */}
                    <div className="flex flex-col gap-1.5">
                        <label className="text-[10px] font-bold uppercase tracking-widest text-[#122241]/70 px-1">Rango de Precio ($)</label>
                        <div className="flex items-center gap-2">
                            <Input
                                type="number"
                                placeholder="Min"
                                className="h-10 w-24 bg-white/80 border-zinc-200 text-[#122241]"
                                value={minPrice}
                                onChange={(e) => setMinPrice(e.target.value)}
                            />
                            <span className="text-[#122241]/40">-</span>
                            <Input
                                type="number"
                                placeholder="Max"
                                className="h-10 w-24 bg-white/80 border-zinc-200 text-[#122241]"
                                value={maxPrice}
                                onChange={(e) => setMaxPrice(e.target.value)}
                            />
                        </div>
                    </div>

                    {/* Sort */}
                    <div className="flex flex-col gap-1.5 flex-1 min-w-[150px]">
                        <label className="text-[10px] font-bold uppercase tracking-widest text-[#122241]/70 px-1">Orden</label>
                        <select
                            className="h-10 w-full rounded-md border border-zinc-200 bg-white/80 px-3 py-2 text-sm text-[#122241] font-medium focus:outline-none focus:ring-2 focus:ring-primary/20"
                            value={sortBy}
                            onChange={(e) => setSortBy(e.target.value)}
                        >
                            <option value="default" className="text-[#122241]">Relevancia</option>
                            <option value="price-asc" className="text-[#122241]">Menor precio</option>
                            <option value="price-desc" className="text-[#122241]">Mayor precio</option>
                            <option value="name-asc" className="text-[#122241]">Nombre (A-Z)</option>
                        </select>
                    </div>

                    {/* Favorites Toggle Button */}
                    <div className="flex flex-col gap-1.5">
                        <label className="text-[10px] font-bold uppercase tracking-widest text-[#122241]/70 px-1">Favoritos</label>
                        <button
                            type="button"
                            onClick={() => setOnlyFavorites(!onlyFavorites)}
                            className={cn(
                                "h-10 px-3.5 rounded-md border flex items-center justify-center gap-2 text-sm font-bold transition-all cursor-pointer shadow-xs",
                                onlyFavorites
                                    ? "bg-rose-500 text-white border-rose-500 shadow-md scale-102"
                                    : "bg-white/80 text-[#122241] border-zinc-200 hover:bg-rose-50 hover:text-rose-600 hover:border-rose-200"
                            )}
                            title={onlyFavorites ? "Mostrar todos los productos" : "Filtrar solo mis favoritos"}
                        >
                            <Heart className={cn("h-4 w-4", onlyFavorites ? "fill-white text-white" : "text-rose-500")} />
                            <span>Favoritos</span>
                            {favorites.length > 0 && (
                                <span className={cn(
                                    "px-1.5 py-0.5 rounded-full text-[10px] font-black",
                                    onlyFavorites ? "bg-white/30 text-white" : "bg-rose-100 text-rose-600"
                                )}>
                                    {favorites.length}
                                </span>
                            )}
                        </button>
                    </div>

                    {/* Clear Filters */}
                    {(search || selectedCategory !== "Todas" || minPrice || maxPrice || sortBy !== "default" || onlyFavorites) && (
                        <Button
                            variant="ghost"
                            size="sm"
                            className="mt-5 text-[#122241] hover:text-destructive hover:bg-destructive/5 cursor-pointer"
                            onClick={() => {
                                setSearch("");
                                setSelectedCategory("Todas");
                                setMinPrice("");
                                setMaxPrice("");
                                setSortBy("default");
                                setOnlyFavorites(false);
                            }}
                        >
                            Limpiar
                        </Button>
                    )}
                </div>
            </div>

            {/* Products Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
                {filteredProducts.map((product) => (
                    <ProductCard key={product.id} product={product} />
                ))}
            </div>

            {/* Empty State */}
            {filteredProducts.length === 0 && (
                <div className="text-center py-20 bg-zinc-50 rounded-3xl border-2 border-dashed border-zinc-200">
                    <div className="flex flex-col items-center gap-4 text-muted-foreground">
                        {onlyFavorites ? (
                            <Heart className="h-12 w-12 text-rose-400" />
                        ) : (
                            <Search className="h-12 w-12 opacity-20" />
                        )}
                        <div>
                            <p className="text-lg font-bold text-zinc-600">
                                {onlyFavorites ? "No tienes productos favoritos guardados" : "No encontramos productos"}
                            </p>
                            <p className="text-sm">
                                {onlyFavorites
                                    ? "Hacé clic en el corazón de cualquier producto para guardarlo acá."
                                    : "Intenta ajustar tu búsqueda o los filtros aplicados."}
                            </p>
                        </div>
                        <Button variant="outline" className="cursor-pointer" onClick={() => {
                            setSearch("");
                            setSelectedCategory("Todas");
                            setMinPrice("");
                            setMaxPrice("");
                            setSortBy("default");
                            setOnlyFavorites(false);
                        }}>
                            Ver todo el catálogo
                        </Button>
                    </div>
                </div>
            )}
        </div>
    );
}
