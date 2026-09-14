"use client";

import { Product } from "@/types";
import React, { createContext, useContext, useEffect, useState } from "react";
import { toast } from "@/components/ui/use-toast-simplified"; // I'll create a simple toast or use alert for now

export interface CartItem {
    product: Product;
    quantity: number;
}

interface CartContextType {
    items: CartItem[];
    addToCart: (product: Product, quantity: number) => void;
    removeFromCart: (productId: string) => void;
    clearCart: () => void;
    itemCount: number;
    total: number;
    isCartOpen: boolean;
    setCartOpen: (open: boolean) => void;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export function CartProvider({ children }: { children: React.ReactNode }) {
    const [items, setItems] = useState<CartItem[]>([]);
    const [isCartOpen, setCartOpen] = useState(false);

    // Load from local storage
    useEffect(() => {
        const saved = localStorage.getItem("cart");
        if (saved) {
            try {
                setItems(JSON.parse(saved));
            } catch (e) {
                console.error("Failed to parse cart", e);
            }
        }
    }, []);

    // Save to local storage
    useEffect(() => {
        localStorage.setItem("cart", JSON.stringify(items));
    }, [items]);

    const addToCart = (product: Product, quantity: number) => {
        const maxStock = Math.max(0, product.stock || 0);
        if (maxStock <= 0) {
            toast({
                title: "Sin Stock",
                description: "Este producto no tiene unidades disponibles en este momento."
            });
            return;
        }

        setItems((prev) => {
            const existing = prev.find((i) => i.product.id === product.id);
            if (existing) {
                const currentQty = existing.quantity;
                const newQty = Math.min(maxStock, currentQty + quantity);
                if (currentQty >= maxStock) {
                    toast({
                        title: "Límite de Stock",
                        description: `Ya alcanzaste la cantidad máxima disponible de este producto.`
                    });
                    return prev;
                }
                return prev.map((i) =>
                    i.product.id === product.id
                        ? { ...i, quantity: newQty }
                        : i
                );
            }
            const initialQty = Math.min(maxStock, quantity);
            return [...prev, { product, quantity: initialQty }];
        });
        // Auto open cart sidebar when something is added
        setCartOpen(true);
    };

    const removeFromCart = (productId: string) => {
        setItems((prev) => prev.filter((i) => i.product.id !== productId));
    };

    const clearCart = () => setItems([]);

    const itemCount = items.reduce((acc, item) => acc + item.quantity, 0);
    const total = items.reduce((acc, item) => acc + (item.product.price * item.quantity), 0);

    return (
        <CartContext.Provider
            value={{
                items,
                addToCart,
                removeFromCart,
                clearCart,
                itemCount,
                total,
                isCartOpen,
                setCartOpen
            }}
        >
            {children}
        </CartContext.Provider>
    );
}

export function useCart() {
    const context = useContext(CartContext);
    if (context === undefined) {
        throw new Error("useCart must be used within a CartProvider");
    }
    return context;
}
