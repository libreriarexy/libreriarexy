"use client";

import { useEffect, useState } from "react";
import { Product } from "@/types";
import { Button } from "@/components/ui/button";
import { X, Minus, Plus, ChevronLeft, ChevronRight, ShoppingCart } from "lucide-react";
import { cn } from "@/lib/utils";
import { useCart } from "@/context/cart-context";
import { toast } from "@/components/ui/use-toast-simplified";

import { FavoriteButton } from "@/components/favorite-button";
import { RestockButton } from "@/components/restock-button";

interface ProductModalProps {
    product: Product;
    isOpen: boolean;
    onClose: () => void;
    isApproved: boolean;
    session: any;
}

export function ProductModal({ product, isOpen, onClose, isApproved, session }: ProductModalProps) {
    const { addToCart } = useCart();
    const [quantity, setQuantity] = useState(1);
    const [activeImageIndex, setActiveImageIndex] = useState(0);

    // Combine main image with extra images, ensuring no empties
    const allImages = [product.imageUrl, ...(product.images || [])]
        .map(img => img?.trim())
        .filter(img => img && img.length > 0);

    // Reset state when opening
    useEffect(() => {
        if (isOpen) {
            setQuantity(1);
            setActiveImageIndex(0);
            document.body.style.overflow = "hidden";
        } else {
            document.body.style.overflow = "unset";
        }
    }, [isOpen]);

    if (!isOpen) return null;

    const priceFormatter = new Intl.NumberFormat("es-AR", {
        style: "currency",
        currency: "ARS",
    });

    const handleAddToCart = () => {
        addToCart(product, quantity);
        toast({
            title: "Producto agregado",
            description: `${quantity} x ${product.name} agregado al carrito`
        });
        onClose();
    };

    const nextImage = () => {
        setActiveImageIndex((prev) => (prev + 1) % allImages.length);
    };

    const prevImage = () => {
        setActiveImageIndex((prev) => (prev - 1 + allImages.length) % allImages.length);
    };

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            {/* Overlay */}
            <div
                className="absolute inset-0 bg-black/60 backdrop-blur-sm transition-opacity"
                onClick={onClose}
            />

            {/* Modal Content */}
            <div className="relative bg-white w-full max-w-4xl max-h-[92vh] md:h-[650px] overflow-hidden rounded-3xl shadow-2xl flex flex-col md:flex-row animate-in fade-in zoom-in duration-300 border border-zinc-100">

                {/* Close Button */}
                <button
                    onClick={onClose}
                    className="absolute top-4 right-4 z-30 rounded-full p-2 bg-white/90 hover:bg-zinc-100 text-zinc-600 hover:text-black shadow-md transition-all cursor-pointer"
                    aria-label="Cerrar ventana"
                >
                    <X className="h-5 w-5" />
                </button>

                {/* Left Side: Images */}
                <div className="md:w-1/2 bg-zinc-50 relative flex flex-col items-center justify-center p-6 shrink-0 md:shrink border-b md:border-b-0 md:border-r border-zinc-100 min-h-[240px] md:min-h-0">
                    <div className="relative w-full h-[200px] md:h-full flex items-center justify-center group">
                        <img
                            src={allImages[activeImageIndex] || "https://placehold.co/600?text=No+Image"}
                            alt={product.name}
                            className="max-w-full max-h-full object-contain rounded-xl transition-all duration-500"
                        />

                        {allImages.length > 1 && (
                            <>
                                <button
                                    className="absolute left-2 top-1/2 -translate-y-1/2 p-2 bg-white/80 hover:bg-white text-zinc-700 rounded-full shadow-md opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                                    onClick={prevImage}
                                >
                                    <ChevronLeft className="h-5 w-5" />
                                </button>
                                <button
                                    className="absolute right-2 top-1/2 -translate-y-1/2 p-2 bg-white/80 hover:bg-white text-zinc-700 rounded-full shadow-md opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                                    onClick={nextImage}
                                >
                                    <ChevronRight className="h-5 w-5" />
                                </button>
                            </>
                        )}
                    </div>

                    {/* Thumbnails */}
                    {allImages.length > 1 && (
                        <div className="flex gap-2 mt-4 overflow-x-auto pb-1 w-full justify-center">
                            {allImages.map((img, idx) => (
                                <button
                                    key={idx}
                                    className={cn(
                                        "w-14 h-14 rounded-lg overflow-hidden border-2 transition-all shrink-0 cursor-pointer",
                                        activeImageIndex === idx ? "border-primary scale-105 shadow-md" : "border-transparent opacity-60 hover:opacity-100"
                                    )}
                                    onClick={() => setActiveImageIndex(idx)}
                                >
                                    <img src={img} alt="" className="w-full h-full object-cover" />
                                </button>
                            ))}
                        </div>
                    )}
                </div>

                {/* Right Side: Info + Actions */}
                <div className="md:w-1/2 flex flex-col h-full min-h-0 bg-white overflow-hidden">
                    {/* Scrollable details container */}
                    <div className="flex-1 overflow-y-auto p-6 md:p-8 space-y-4 min-h-0">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-2">
                                <span className="text-xs font-bold uppercase tracking-widest text-[#facc15] bg-[#122241] px-3 py-1 rounded-full">
                                    {product.category}
                                </span>
                                {product.tag && (
                                    <span className={cn(
                                        "text-xs font-black uppercase tracking-wider px-3 py-1 rounded-full shadow-xs flex items-center gap-1",
                                        product.tag.toLowerCase().includes("oferta") || product.tag.includes("%")
                                            ? "bg-red-500 text-white"
                                            : product.tag.toLowerCase().includes("nuevo")
                                            ? "bg-emerald-500 text-white"
                                            : product.tag.toLowerCase().includes("destacado") || product.tag.toLowerCase().includes("favorito")
                                            ? "bg-[#122241] text-[#facc15] border border-[#facc15]/30"
                                            : product.tag.toLowerCase().includes("liquid")
                                            ? "bg-amber-600 text-white"
                                            : "bg-zinc-800 text-white"
                                    )}>
                                        {product.tag.toLowerCase().includes("oferta") || product.tag.includes("%") ? "🔥" :
                                         product.tag.toLowerCase().includes("nuevo") ? "✨" :
                                         product.tag.toLowerCase().includes("destacado") ? "⭐" :
                                         product.tag.toLowerCase().includes("liquid") ? "🏷️" : "🏷️"} {product.tag}
                                    </span>
                                )}
                            </div>

                            <FavoriteButton productId={product.id} productName={product.name} variant="full" />
                        </div>

                        <h2 className="text-2xl md:text-3xl font-extrabold text-[#122241] leading-tight">
                            {product.name}
                        </h2>

                        <div>
                            {isApproved ? (
                                <div className="text-3xl md:text-4xl font-black text-primary">
                                    {priceFormatter.format(product.price)}
                                </div>
                            ) : (
                                <div className="bg-zinc-100 p-4 rounded-xl text-sm text-muted-foreground italic border-l-4 border-primary">
                                    {session ? "Tu cuenta aún no ha sido aprobada por un administrador para ver precios." : "Inicia sesión para ver precios y stock disponible."}
                                </div>
                            )}
                        </div>

                        {/* Description */}
                        <div>
                            <h4 className="font-bold text-xs text-zinc-400 uppercase tracking-widest mb-1.5">Descripción</h4>
                            <p className="text-zinc-600 leading-relaxed whitespace-pre-wrap text-sm md:text-base">
                                {product.details || product.description || "Sin descripción disponible."}
                            </p>
                        </div>

                        {/* Status */}
                        <div className="flex items-center justify-between text-sm py-3 border-y border-zinc-100">
                            <span className="text-zinc-500 font-semibold">Estado:</span>
                            <span className={cn(
                                "font-black uppercase tracking-wider text-xs px-3 py-1 rounded-full",
                                product.stock > 0 ? "text-green-700 bg-green-50 border border-green-200" : "text-red-700 bg-red-50 border border-red-200"
                            )}>
                                {product.stock > 0 ? "Disponible" : "Sin Stock"}
                            </span>
                        </div>
                    </div>

                    {/* Pinned Bottom Action Bar */}
                    {product.stock <= 0 ? (
                        <div className="p-4 md:p-6 bg-zinc-50 border-t border-zinc-100 shrink-0 z-10 space-y-2">
                            <p className="text-xs font-semibold text-zinc-500 text-center">
                                Este producto no tiene unidades en este momento.
                            </p>
                            <RestockButton 
                                productId={product.id} 
                                productName={product.name} 
                                className="h-12 w-full text-base rounded-xl cursor-pointer" 
                            />
                        </div>
                    ) : isApproved ? (
                        <div className="p-4 md:p-6 bg-zinc-50 border-t border-zinc-100 shrink-0 z-10">
                            <div className="flex items-center justify-between gap-4 mb-3">
                                <div className="flex items-center border-2 border-zinc-200 rounded-xl overflow-hidden h-11 bg-white shadow-xs">
                                    <button
                                        type="button"
                                        className="px-3 hover:bg-zinc-100 text-[#122241] transition-colors disabled:opacity-30 h-full flex items-center justify-center cursor-pointer"
                                        onClick={() => setQuantity(Math.max(1, quantity - 1))}
                                        disabled={quantity <= 1}
                                        title="Restar 1"
                                    >
                                        <Minus className="h-4 w-4 text-[#122241]" />
                                    </button>
                                    <span className="w-10 text-center font-black text-base text-[#122241] select-none">
                                        {quantity}
                                    </span>
                                    <button
                                        type="button"
                                        className="px-3 hover:bg-zinc-100 text-[#122241] transition-colors disabled:opacity-30 h-full flex items-center justify-center cursor-pointer"
                                        onClick={() => setQuantity(Math.min(product.stock, quantity + 1))}
                                        disabled={quantity >= product.stock}
                                        title="Sumar 1"
                                    >
                                        <Plus className="h-4 w-4 text-[#122241]" />
                                    </button>
                                </div>
                                <div className="text-right">
                                    <p className="text-xs text-zinc-500 font-medium">Subtotal</p>
                                    <p className="font-black text-[#122241] text-lg leading-none">
                                        {priceFormatter.format(product.price * quantity)}
                                    </p>
                                </div>
                            </div>

                            <Button
                                className="w-full h-12 text-base font-black gap-2 shadow-md bg-[#facc15] hover:bg-[#eab308] text-[#122241] border-none rounded-xl cursor-pointer"
                                onClick={handleAddToCart}
                            >
                                <ShoppingCart className="h-5 w-5" />
                                Agregar al Carrito
                            </Button>
                        </div>
                    ) : null}
                </div>
            </div>
        </div>
    );
}
