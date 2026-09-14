"use client";

import { useFavorites } from "@/context/favorites-context";
import { Product } from "@/types";
import { ProductCard } from "@/components/product-card";
import { Heart } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";

interface ProfileFavoritesProps {
    products: Product[];
}

export function ProfileFavorites({ products }: ProfileFavoritesProps) {
    const { favorites, favoritesCount } = useFavorites();

    const favoriteProducts = products.filter((p) => favorites.includes(p.id));

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between border-b border-white/20 pb-4">
                <div className="flex items-center gap-2">
                    <Heart className="h-6 w-6 text-rose-400 fill-rose-400" />
                    <h2 className="text-2xl font-black text-[#122241]">Mis Productos Favoritos</h2>
                </div>
                <span className="bg-rose-500 text-white font-black text-xs px-3 py-1 rounded-full shadow-xs">
                    {favoritesCount} {favoritesCount === 1 ? "Producto" : "Productos"}
                </span>
            </div>

            {favoriteProducts.length === 0 ? (
                <div className="bg-white/50 backdrop-blur-sm p-12 rounded-3xl border-2 border-dashed border-white/30 text-center space-y-4">
                    <div className="h-16 w-16 bg-rose-100/50 rounded-full flex items-center justify-center mx-auto text-rose-400">
                        <Heart className="h-8 w-8" />
                    </div>
                    <div className="space-y-1">
                        <p className="text-lg font-bold text-zinc-700">Tu lista de favoritos está vacía</p>
                        <p className="text-sm text-zinc-500 max-w-md mx-auto">
                            Guardá los artículos que más te gusten tocando el ícono de corazón para tenerlos a mano cuando quieras realizar un pedido.
                        </p>
                    </div>
                    <Link href="/catalog">
                        <Button className="bg-[#122241] hover:bg-[#122241]/90 text-[#facc15] font-black rounded-xl">
                            Explorar Catálogo
                        </Button>
                    </Link>
                </div>
            ) : (
                <div className="grid gap-6 grid-cols-1 sm:grid-cols-2 md:grid-cols-3">
                    {favoriteProducts.map((product) => (
                        <ProductCard key={product.id} product={product} />
                    ))}
                </div>
            )}
        </div>
    );
}
