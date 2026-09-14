"use client";

import { SessionProvider } from "next-auth/react";
import { CartProvider } from "@/context/cart-context";
import { FavoritesProvider } from "@/context/favorites-context";
import { CartSidebar } from "@/components/cart-sidebar";

export function Providers({ children }: { children: React.ReactNode }) {
    return (
        <SessionProvider>
            <CartProvider>
                <FavoritesProvider>
                    {children}
                    <CartSidebar />
                </FavoritesProvider>
            </CartProvider>
        </SessionProvider>
    );
}
