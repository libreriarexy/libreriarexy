"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { toast } from "@/components/ui/use-toast-simplified";

interface FavoritesContextType {
    favorites: string[]; // List of product IDs
    isFavorite: (productId: string) => boolean;
    toggleFavorite: (productId: string, productName?: string) => void;
    favoritesCount: number;
}

const FavoritesContext = createContext<FavoritesContextType | undefined>(undefined);

export function FavoritesProvider({ children }: { children: React.ReactNode }) {
    const { data: session } = useSession();
    const [favorites, setFavorites] = useState<string[]>([]);
    const [mounted, setMounted] = useState(false);

    const userKey = session?.user?.email 
        ? `rexy_favs_${session.user.email.toLowerCase().trim()}` 
        : null;

    useEffect(() => {
        setMounted(true);
        if (!userKey) {
            setFavorites([]);
            return;
        }

        try {
            const saved = localStorage.getItem(userKey);
            if (saved) {
                setFavorites(JSON.parse(saved));
            } else {
                setFavorites([]);
            }
        } catch (err) {
            console.error("Error reading favorites from localStorage", err);
        }
    }, [userKey]);

    const saveFavorites = (newFavs: string[]) => {
        setFavorites(newFavs);
        if (userKey) {
            try {
                localStorage.setItem(userKey, JSON.stringify(newFavs));
            } catch (err) {
                console.error("Error saving favorites", err);
            }
        }
    };

    const isFavorite = (productId: string) => {
        return favorites.includes(productId);
    };

    const toggleFavorite = (productId: string, productName?: string) => {
        if (!session?.user) {
            toast({
                title: "Iniciá sesión",
                description: "Iniciá sesión para guardar tus productos favoritos ❤️",
            });
            return;
        }

        const exists = favorites.includes(productId);
        let updated: string[];

        if (exists) {
            updated = favorites.filter((id) => id !== productId);
            toast({
                title: "Eliminado de favoritos",
                description: productName 
                    ? `${productName} se quitó de tus favoritos.` 
                    : "Producto quitado de tus favoritos.",
            });
        } else {
            updated = [...favorites, productId];
            toast({
                title: "¡Guardado en favoritos! ❤️",
                description: productName 
                    ? `${productName} se agregó a tus favoritos.` 
                    : "Producto guardado en tus favoritos.",
            });
        }

        saveFavorites(updated);
    };

    return (
        <FavoritesContext.Provider
            value={{
                favorites: mounted ? favorites : [],
                isFavorite,
                toggleFavorite,
                favoritesCount: mounted ? favorites.length : 0,
            }}
        >
            {children}
        </FavoritesContext.Provider>
    );
}

export function useFavorites() {
    const context = useContext(FavoritesContext);
    if (!context) {
        throw new Error("useFavorites must be used within a FavoritesProvider");
    }
    return context;
}
