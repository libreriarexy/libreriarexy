"use client";

import { useState, useEffect } from "react";
import { Product } from "@/types";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useSession } from "next-auth/react";
import { useCart } from "@/context/cart-context";
import { toast } from "@/components/ui/use-toast-simplified";
import { Minus, Plus } from "lucide-react";
import { cn } from "@/lib/utils";

import { ProductModal } from "@/components/product-modal";
import { FavoriteButton } from "@/components/favorite-button";
import { RestockButton } from "@/components/restock-button";

export function ProductCard({ product }: { product: Product }) {
    const { data: session } = useSession();
    const { addToCart } = useCart();
    const [quantity, setQuantity] = useState(1);
    const [mounted, setMounted] = useState(false);
    const [isModalOpen, setIsModalOpen] = useState(false);

    useEffect(() => {
        setMounted(true);
    }, []);

    const isClient = session?.user?.role === "CLIENT" || session?.user?.role === "ADMIN";
    const isApproved = session?.user?.approved;

    // Formatting price
    const priceFormatter = new Intl.NumberFormat("es-AR", {
        style: "currency",
        currency: "ARS",
    });

    const handleAddToCart = (e: React.MouseEvent) => {
        e.stopPropagation();
        addToCart(product, quantity);
        // setCartOpen(true) is handled inside addToCart context method
        toast({
            title: "Producto agregado",
            description: `${quantity} x ${product.name} agregado al carrito`
        });
        setQuantity(1);
    };

    return (
        <>
            <Card
                className="overflow-hidden flex flex-col h-full hover:shadow-2xl transition-all duration-500 cursor-pointer group border border-zinc-100 bg-white shadow-md hover:-translate-y-1 hover:border-[#facc15] hover:shadow-[#facc15]/20 relative"
                onClick={() => setIsModalOpen(true)}
            >
                <div className="relative h-64 w-full bg-white overflow-hidden">
                    <img
                        src={product.imageUrl || "https://placehold.co/400?text=No+Image"}
                        alt={product.name}
                        className="w-full h-full object-contain transition-transform duration-700 group-hover:scale-105"
                        loading="lazy"
                    />

                    {/* Favorite Button */}
                    <div className="absolute top-3 right-3 z-20">
                        <FavoriteButton productId={product.id} productName={product.name} />
                    </div>

                    {product.tag && (
                        <div className={cn(
                            "absolute top-3 left-3 z-10 shadow-lg px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider flex items-center gap-1 backdrop-blur-xs",
                            product.tag.toLowerCase().includes("oferta") || product.tag.includes("%")
                                ? "bg-red-500 text-white"
                                : product.tag.toLowerCase().includes("nuevo")
                                ? "bg-emerald-500 text-white"
                                : product.tag.toLowerCase().includes("destacado") || product.tag.toLowerCase().includes("favorito")
                                ? "bg-[#122241] text-[#facc15] border border-[#facc15]/30"
                                : product.tag.toLowerCase().includes("liquid")
                                ? "bg-amber-600 text-white"
                                : "bg-[#122241] text-white"
                        )}>
                            {product.tag.toLowerCase().includes("oferta") || product.tag.includes("%") ? "🔥" :
                             product.tag.toLowerCase().includes("nuevo") ? "✨" :
                             product.tag.toLowerCase().includes("destacado") ? "⭐" :
                             product.tag.toLowerCase().includes("liquid") ? "🏷️" : "🏷️"} {product.tag}
                        </div>
                    )}
                    {product.stock <= 0 && (
                        <div className="absolute top-12 right-3 bg-red-500/90 backdrop-blur-sm text-white text-[10px] font-bold px-2 py-1 rounded-full uppercase tracking-widest z-10 shadow-lg">
                            Agotado
                        </div>
                    )}
                    {/* Glossy overlay effect */}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                </div>

                <CardHeader className="p-5 pb-2">
                    <div className="flex justify-between items-start mb-2">
                        <span className="text-[10px] font-bold uppercase tracking-widest text-[#122241] bg-[#facc15] px-2 py-0.5 rounded-sm shadow-sm">
                            {product.category}
                        </span>
                        {product.tag && (
                            <span className="text-[10px] font-extrabold uppercase tracking-wider text-red-600 bg-red-50 px-2 py-0.5 rounded-full border border-red-200">
                                {product.tag}
                            </span>
                        )}
                    </div>
                    <CardTitle className="text-base font-bold text-[#122241] line-clamp-2 min-h-[48px] leading-snug">
                        {product.name}
                    </CardTitle>
                </CardHeader>

                <CardContent className="p-5 pt-0 flex-1">
                    <p className="text-sm text-zinc-500 line-clamp-2 leading-relaxed italic">
                        {product.description}
                    </p>
                </CardContent>

                <CardFooter className="p-5 flex flex-col gap-4 border-t border-zinc-50">
                    <div className="w-full flex items-center justify-between">
                        {!mounted ? (
                            <div className="h-6 w-24 bg-zinc-100 animate-pulse rounded" />
                        ) : isApproved ? (
                            <div className="text-2xl font-black text-[#122241] drop-shadow-sm">
                                {priceFormatter.format(product.price).replace(",00", "")}
                            </div>
                        ) : (
                            <div className="text-xs text-zinc-400 italic flex items-center gap-1">
                                <span className="h-1.5 w-1.5 rounded-full bg-[#facc15] animate-pulse" />
                                {session ? "Pendiente" : "Logueate"}
                            </div>
                        )}
                        <div className={cn(
                            "text-[10px] uppercase font-black tracking-wider px-2 py-1 rounded",
                            product.stock > 0 ? "text-green-700 bg-green-50 border border-green-200" : "text-red-600 bg-red-50 border border-red-200"
                        )}>
                            {product.stock > 0 ? "Disponible" : "Sin Stock"}
                        </div>
                    </div>

                    {/* Action Area */}
                    {product.stock <= 0 ? (
                        <div className="w-full" onClick={(e) => e.stopPropagation()}>
                            <RestockButton productId={product.id} productName={product.name} compact={true} />
                        </div>
                    ) : isApproved ? (
                        <div className="flex items-center gap-2 w-full" onClick={(e) => e.stopPropagation()}>
                            <div className="flex items-center bg-zinc-100 rounded-lg p-1">
                                <Button
                                    variant="ghost" size="icon" className="h-7 w-7 rounded-md text-[#122241] hover:bg-white cursor-pointer"
                                    onClick={() => setQuantity(Math.max(1, quantity - 1))}
                                    disabled={quantity <= 1}
                                >
                                    <Minus className="h-3 w-3" />
                                </Button>
                                <span className="w-8 text-center text-sm font-bold text-[#122241]">{quantity}</span>
                                <Button
                                    variant="ghost" size="icon" className="h-7 w-7 rounded-md text-[#122241] hover:bg-white cursor-pointer"
                                    onClick={() => setQuantity(Math.min(product.stock, quantity + 1))}
                                    disabled={quantity >= product.stock}
                                >
                                    <Plus className="h-3 w-3" />
                                </Button>
                            </div>
                            <Button
                                className="flex-1 h-9 bg-[#facc15] text-[#122241] hover:bg-[#eab308] font-bold shadow-lg shadow-yellow-500/10 border-none cursor-pointer"
                                onClick={handleAddToCart}
                            >
                                Agregar
                            </Button>
                        </div>
                    ) : (
                        <Button
                            variant="secondary"
                            className="w-full h-9 bg-zinc-100 text-[#122241] hover:bg-zinc-200 border-none cursor-pointer"
                            onClick={() => setIsModalOpen(true)}
                        >
                            Ver Detalle
                        </Button>
                    )}
                </CardFooter>
            </Card>

            <ProductModal
                product={product}
                isOpen={isModalOpen}
                onClose={() => setIsModalOpen(false)}
                isApproved={isApproved || false}
                session={session}
            />
        </>
    );
}
