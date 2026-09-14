"use client";

import { Heart } from "lucide-react";
import { useFavorites } from "@/context/favorites-context";
import { cn } from "@/lib/utils";

interface FavoriteButtonProps {
    productId: string;
    productName: string;
    className?: string;
    variant?: "icon" | "full";
}

export function FavoriteButton({ productId, productName, className, variant = "icon" }: FavoriteButtonProps) {
    const { isFavorite, toggleFavorite } = useFavorites();
    const fav = isFavorite(productId);

    const handleClick = (e: React.MouseEvent) => {
        e.stopPropagation();
        e.preventDefault();
        toggleFavorite(productId, productName);
    };

    if (variant === "full") {
        return (
            <button
                type="button"
                onClick={handleClick}
                className={cn(
                    "flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-bold transition-all duration-300 cursor-pointer border",
                    fav
                        ? "bg-rose-50 border-rose-200 text-rose-600 shadow-xs"
                        : "bg-zinc-100 hover:bg-zinc-200 border-transparent text-zinc-600 hover:text-rose-600",
                    className
                )}
                title={fav ? "Quitar de favoritos" : "Guardar en favoritos"}
            >
                <Heart
                    className={cn(
                        "h-4 w-4 transition-transform duration-300",
                        fav ? "fill-rose-500 text-rose-500 scale-110" : "text-zinc-500"
                    )}
                />
                <span>{fav ? "En tus Favoritos" : "Guardar en Favoritos"}</span>
            </button>
        );
    }

    return (
        <button
            type="button"
            onClick={handleClick}
            className={cn(
                "p-2 rounded-full backdrop-blur-md transition-all duration-300 shadow-md cursor-pointer group flex items-center justify-center",
                fav
                    ? "bg-white/95 text-rose-500 hover:scale-110 border border-rose-100"
                    : "bg-white/80 hover:bg-white text-zinc-400 hover:text-rose-500 hover:scale-105 border border-zinc-200/50",
                className
            )}
            title={fav ? "Quitar de favoritos" : "Guardar en favoritos"}
            aria-label={fav ? "Quitar de favoritos" : "Guardar en favoritos"}
        >
            <Heart
                className={cn(
                    "h-4 w-4 transition-all duration-300",
                    fav 
                        ? "fill-rose-500 text-rose-500 scale-110 animate-in zoom-in" 
                        : "group-hover:fill-rose-100 group-hover:text-rose-500"
                )}
            />
        </button>
    );
}
