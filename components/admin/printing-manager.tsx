"use client";

import { useState, useMemo } from "react";
import { PrintRate, PrintSupply, Product, PrintInkMode } from "@/types";
import {
    calculateMarginFromPrice,
    calculatePrintRateCost,
    calculateTierPrice,
    getSupplyPackSalePrice,
    getSupplyUnitCost,
    getSupplyUnitSalePrice,
} from "@/lib/printing";
import { savePrintingConfigAction } from "@/app/actions/printing";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "@/components/ui/use-toast-simplified";
import {
    Save,
    Plus,
    Trash2,
    Droplets,
    FileText,
    Printer,
    Loader2,
    Link2,
    Settings2,
    X,
    Search,
    CheckCircle2,
    AlertCircle,
} from "lucide-react";

interface PrintingManagerProps {
    initialSupplies: PrintSupply[];
    initialRates: PrintRate[];
    allProducts: Product[];
}

const GROUPS = ["L14150 A3", "L3210", "L4260", "PAPELES ESPECIALES"];

export function PrintingManager({
    initialSupplies,
    initialRates,
    allProducts,
}: PrintingManagerProps) {
    const [supplies, setSupplies] = useState<PrintSupply[]>(initialSupplies);
    const [rates, setRates] = useState<PrintRate[]>(initialRates);
    const [saving, setSaving] = useState(false);
    const [dirty, setDirty] = useState(false);

    // Modals
    const [isAddPaperOpen, setIsAddPaperOpen] = useState(false);
    const [isAddRateOpen, setIsAddRateOpen] = useState(false);
    const [editingRateFormula, setEditingRateFormula] = useState<PrintRate | null>(null);
    const [linkingTarget, setLinkingTarget] = useState<{
        supplyId: string;
        field: "packProductId" | "unitProductId";
    } | null>(null);
    const [productSearch, setProductSearch] = useState("");

    // New Paper form state
    const [newPaperName, setNewPaperName] = useState("");
    const [newPaperCost, setNewPaperCost] = useState("");
    const [newPaperUnits, setNewPaperUnits] = useState("20");
    const [newPaperMarkup, setNewPaperMarkup] = useState("70");
    const [newPaperAutoProduct, setNewPaperAutoProduct] = useState(true);
    const [newPaperSellUnit, setNewPaperSellUnit] = useState(true);
    const [newPaperCreateRate, setNewPaperCreateRate] = useState(true);
    const [newPaperRatePrice, setNewPaperRatePrice] = useState("1000");
    const [newPaperPhotoYield, setNewPaperPhotoYield] = useState("160");

    // New Print Rate form state
    const [newRateGroup, setNewRateGroup] = useState("PAPELES ESPECIALES");
    const [newRateName, setNewRateName] = useState("");
    const [newRatePaperId, setNewRatePaperId] = useState(
        initialSupplies.find((s) => s.type === "PAPER")?.id || "paper_a4"
    );
    const [newRateInkMode, setNewRateInkMode] = useState<PrintInkMode>("PHOTO_CMYK");
    const [newRateYield, setNewRateYield] = useState("160");
    const [newRateSides, setNewRateSides] = useState("1");
    const [newRateCoverage, setNewRateCoverage] = useState("1");
    const [newRatePriceX1, setNewRatePriceX1] = useState("700");

    const inks = useMemo(() => supplies.filter((s) => s.type === "INK"), [supplies]);
    const papers = useMemo(() => supplies.filter((s) => s.type === "PAPER"), [supplies]);

    const productById = useMemo(
        () => new Map(allProducts.map((p) => [p.id, p])),
        [allProducts]
    );

    const filteredLinkProducts = useMemo(() => {
        const q = productSearch.trim().toLowerCase();
        if (!q) return allProducts.slice(0, 20);
        return allProducts
            .filter(
                (p) =>
                    p.name.toLowerCase().includes(q) ||
                    p.id.toLowerCase().includes(q)
            )
            .slice(0, 25);
    }, [allProducts, productSearch]);

    // Update Supply helper
    const updateSupply = (id: string, patch: Partial<PrintSupply>) => {
        setSupplies((prev) => prev.map((s) => (s.id === id ? { ...s, ...patch } : s)));
        setDirty(true);
    };

    const removePaperSupply = (id: string, name: string) => {
        const usedBy = rates.filter((r) => r.paperSupplyId === id);
        if (usedBy.length > 0) {
            toast({
                title: "Hoja en uso",
                description: `Primero cambiá o eliminá las ${usedBy.length} tarifa(s) de impresión que usan "${name}".`,
            });
            return;
        }
        if (!confirm(`¿Quitar "${name}" de la lista de hojas?`)) return;
        setSupplies((prev) => prev.filter((s) => s.id !== id));
        setDirty(true);
    };

    // Update Rate helper
    const updateRate = (id: string, patch: Partial<PrintRate>) => {
        setRates((prev) => prev.map((r) => (r.id === id ? { ...r, ...patch } : r)));
        setDirty(true);
    };

    const removeRate = (id: string, name: string) => {
        if (!confirm(`¿Eliminar la tarifa "${name}"?`)) return;
        setRates((prev) => prev.filter((r) => r.id !== id));
        setDirty(true);
    };

    // Handle Add Paper
    const handleAddPaper = (e: React.FormEvent) => {
        e.preventDefault();
        if (!newPaperName.trim()) return;
        const packCost = Math.max(0, parseFloat(newPaperCost) || 0);
        const unitsPerPack = Math.max(1, parseInt(newPaperUnits, 10) || 1);
        const saleMarkup = parseFloat(newPaperMarkup) || 70;

        const newId = `paper_${Date.now()}`;
        const newSupply: PrintSupply = {
            id: newId,
            type: "PAPER",
            inkColor: "",
            name: newPaperName.trim().toUpperCase(),
            packCost,
            unitsPerPack,
            saleMarkup,
            packProductId: newPaperAutoProduct ? "__AUTO_CREATE__" : "",
            unitProductId: newPaperAutoProduct && newPaperSellUnit ? "__AUTO_CREATE__" : "",
            sellUnit: newPaperSellUnit,
            active: true,
        };

        const nextSupplies = [...supplies, newSupply];
        setSupplies(nextSupplies);

        if (newPaperCreateRate) {
            const yieldVal = Math.max(1, parseInt(newPaperPhotoYield, 10) || 160);
            const targetPrice = Math.max(0, parseFloat(newPaperRatePrice) || 0);
            const tempRate: PrintRate = {
                id: `rate_${Date.now()}`,
                group: "PAPELES ESPECIALES",
                name: `IMPRESION EN ${newPaperName.trim().toUpperCase()}`,
                paperSupplyId: newId,
                inkMode: "PHOTO_CMYK",
                bwYield: yieldVal,
                colorYield: yieldVal,
                blackInColorRatio: 1,
                sides: 1,
                coverageMultiplier: 1,
                marginX1: 400,
                marginX10: null,
                marginX50: null,
                marginX130: null,
                active: true,
            };
            const { totalCost } = calculatePrintRateCost(tempRate, nextSupplies);
            if (targetPrice > 0 && totalCost > 0) {
                tempRate.marginX1 = calculateMarginFromPrice(totalCost, targetPrice);
            }
            setRates((prev) => [...prev, tempRate]);
        }

        setDirty(true);
        setIsAddPaperOpen(false);
        setNewPaperName("");
        setNewPaperCost("");
        setNewPaperUnits("20");
        toast({
            title: "Hoja agregada",
            description: 'Hacé clic en "Guardar Todo" para confirmar en Google Sheets.',
        });
    };

    // Handle Add Rate
    const handleAddRate = (e: React.FormEvent) => {
        e.preventDefault();
        if (!newRateName.trim()) return;
        const y = Math.max(1, parseInt(newRateYield, 10) || 160);
        const targetPrice = Math.max(0, parseFloat(newRatePriceX1) || 0);

        const newRate: PrintRate = {
            id: `rate_${Date.now()}`,
            group: newRateGroup,
            name: newRateName.trim().toUpperCase(),
            paperSupplyId: newRatePaperId,
            inkMode: newRateInkMode,
            bwYield: newRateInkMode === "BW" ? y : 4500,
            colorYield: y,
            blackInColorRatio: newRateInkMode === "COLOR" ? 0.25 : newRateInkMode === "PHOTO_CMYK" ? 1 : 0,
            sides: Math.max(1, parseInt(newRateSides, 10) || 1),
            coverageMultiplier: Math.max(1, parseInt(newRateCoverage, 10) || 1),
            marginX1: 500,
            marginX10: null,
            marginX50: null,
            marginX130: null,
            active: true,
        };

        const { totalCost } = calculatePrintRateCost(newRate, supplies);
        if (targetPrice > 0 && totalCost > 0) {
            newRate.marginX1 = calculateMarginFromPrice(totalCost, targetPrice);
        }

        setRates((prev) => [...prev, newRate]);
        setDirty(true);
        setIsAddRateOpen(false);
        setNewRateName("");
        toast({
            title: "Tarifa agregada",
            description: 'Hacé clic en "Guardar Todo" para guardar en Google Sheets.',
        });
    };

    // Save Everything
    const handleSaveAll = async () => {
        setSaving(true);
        const res = await savePrintingConfigAction(supplies, rates);
        setSaving(false);

        if (res.success) {
            if (res.supplies) setSupplies(res.supplies);
            if (res.rates) setRates(res.rates);
            setDirty(false);
            toast({
                title: "¡Guardado y Sincronizado!",
                description:
                    res.syncedCount && res.syncedCount > 0
                        ? `Se actualizaron las fórmulas y ${res.syncedCount} producto(s) en Google Sheets.`
                        : "Configuración de tintas, hojas y tarifas guardada en Google Sheets.",
            });
        } else {
            toast({
                title: "Error al guardar",
                description: res.error || "Revisá la conexión con Google Sheets.",
            });
        }
    };

    const groupedRates = useMemo(() => {
        const map = new Map<string, PrintRate[]>();
        for (const g of GROUPS) map.set(g, []);
        for (const r of rates) {
            const g = r.group || "PAPELES ESPECIALES";
            if (!map.has(g)) map.set(g, []);
            map.get(g)!.push(r);
        }
        return Array.from(map.entries()).filter(([, list]) => list.length > 0);
    }, [rates]);

    const renderLinkLabel = (productId?: string) => {
        if (!productId) return "Sin vincular";
        if (productId === "__AUTO_CREATE__") return "Se creará al guardar";
        const p = productById.get(productId);
        return p ? `${p.id}: ${p.name.slice(0, 22)}...` : productId;
    };

    return (
        <div className="space-y-8 pb-20">
            {/* Sticky Save Bar */}
            <div className="sticky top-0 z-30 flex flex-wrap items-center justify-between gap-3 bg-white/95 backdrop-blur-md p-4 rounded-3xl shadow-lg border border-zinc-200">
                <div className="flex items-center gap-2 text-xs font-bold">
                    {dirty ? (
                        <span className="inline-flex items-center gap-1.5 text-amber-700 bg-amber-50 border border-amber-200 px-3 py-1.5 rounded-full">
                            <AlertCircle className="h-4 w-4" />
                            Tenés cambios sin guardar
                        </span>
                    ) : (
                        <span className="inline-flex items-center gap-1.5 text-green-700 bg-green-50 border border-green-200 px-3 py-1.5 rounded-full">
                            <CheckCircle2 className="h-4 w-4" />
                            Todo sincronizado con Google Sheets
                        </span>
                    )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    <Button
                        type="button"
                        variant="outline"
                        onClick={() => setIsAddPaperOpen(true)}
                        className="rounded-2xl font-black text-xs h-10 bg-white hover:bg-zinc-100 border-zinc-300 text-[#122241] cursor-pointer"
                    >
                        <Plus className="h-4 w-4 mr-1.5 text-sky-600" />
                        Nueva Hoja / Papel
                    </Button>
                    <Button
                        type="button"
                        variant="outline"
                        onClick={() => setIsAddRateOpen(true)}
                        className="rounded-2xl font-black text-xs h-10 bg-white hover:bg-zinc-100 border-zinc-300 text-[#122241] cursor-pointer"
                    >
                        <Plus className="h-4 w-4 mr-1.5 text-[#facc15]" />
                        Nueva Tarifa
                    </Button>
                    <Button
                        type="button"
                        onClick={handleSaveAll}
                        disabled={saving}
                        className={`rounded-2xl font-black text-xs h-10 px-6 shadow-lg cursor-pointer ${
                            dirty
                                ? "bg-[#facc15] hover:bg-[#eab308] text-[#122241]"
                                : "bg-[#122241] hover:bg-[#122241]/90 text-white"
                        }`}
                    >
                        {saving ? (
                            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        ) : (
                            <Save className="h-4 w-4 mr-2" />
                        )}
                        Guardar Todo
                    </Button>
                </div>
            </div>

            {/* SECCIÓN 1A: TINTAS */}
            <Card className="rounded-3xl border-zinc-200 shadow-xl bg-white overflow-hidden">
                <CardHeader className="bg-[#122241] text-white p-5 flex flex-row items-center justify-between">
                    <CardTitle className="text-base font-black uppercase tracking-wider flex items-center gap-2">
                        <Droplets className="h-5 w-5 text-[#facc15]" />
                        Tintas (Botellas 70ml)
                    </CardTitle>
                    <span className="text-[11px] text-zinc-300 font-bold">
                        Al cambiar el costo acá se actualizan todas las impresiones automáticamente
                    </span>
                </CardHeader>
                <CardContent className="p-0 overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                        <thead className="bg-zinc-50 border-b border-zinc-200 text-[10px] font-black uppercase tracking-wider text-[#122241]">
                            <tr>
                                <th className="py-3 px-4">Color</th>
                                <th className="py-3 px-4">Nombre del Producto</th>
                                <th className="py-3 px-4 text-right">Costo Compra ($)</th>
                                <th className="py-3 px-4 text-center">% Venta</th>
                                <th className="py-3 px-4 text-right">Precio Final ($)</th>
                                <th className="py-3 px-4">Vínculo en Productos / Facturero</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-zinc-100 text-sm">
                            {inks.map((ink) => {
                                const salePrice = getSupplyPackSalePrice(ink);
                                const dotColor =
                                    ink.inkColor === "BLACK"
                                        ? "bg-zinc-900"
                                        : ink.inkColor === "CYAN"
                                        ? "bg-cyan-500"
                                        : ink.inkColor === "MAGENTA"
                                        ? "bg-pink-500"
                                        : "bg-yellow-400";
                                return (
                                    <tr key={ink.id} className="hover:bg-zinc-50/60">
                                        <td className="py-3 px-4">
                                            <span className="inline-flex items-center gap-2 text-xs font-black uppercase text-[#122241]">
                                                <span className={`h-3.5 w-3.5 rounded-full ${dotColor} border border-black/20`} />
                                                {ink.inkColor}
                                            </span>
                                        </td>
                                        <td className="py-3 px-4 min-w-[260px]">
                                            <Input
                                                value={ink.name}
                                                onChange={(e) => updateSupply(ink.id, { name: e.target.value })}
                                                className="h-9 text-xs font-bold text-[#122241] bg-white border-zinc-200 rounded-xl"
                                            />
                                        </td>
                                        <td className="py-3 px-4 text-right">
                                            <Input
                                                type="number"
                                                step="any"
                                                min="0"
                                                value={ink.packCost}
                                                onChange={(e) =>
                                                    updateSupply(ink.id, { packCost: parseFloat(e.target.value) || 0 })
                                                }
                                                className="h-9 w-28 ml-auto text-right font-black text-sm bg-amber-50 border-amber-300 text-[#122241] rounded-xl"
                                            />
                                        </td>
                                        <td className="py-3 px-4 text-center">
                                            <Input
                                                type="number"
                                                step="any"
                                                value={ink.saleMarkup}
                                                onChange={(e) =>
                                                    updateSupply(ink.id, { saleMarkup: parseFloat(e.target.value) || 0 })
                                                }
                                                className="h-9 w-20 mx-auto text-center font-bold text-xs bg-white border-zinc-200 text-[#122241] rounded-xl"
                                            />
                                        </td>
                                        <td className="py-3 px-4 text-right font-black text-green-700 bg-green-50/50">
                                            ${salePrice.toLocaleString("es-AR")}
                                        </td>
                                        <td className="py-3 px-4">
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setLinkingTarget({ supplyId: ink.id, field: "packProductId" });
                                                    setProductSearch("");
                                                }}
                                                className={`inline-flex items-center gap-1.5 text-[11px] font-bold px-3 py-1.5 rounded-xl border transition-colors cursor-pointer ${
                                                    ink.packProductId
                                                        ? "bg-blue-50 border-blue-200 text-blue-800 hover:bg-blue-100"
                                                        : "bg-zinc-50 border-zinc-200 text-zinc-500 hover:bg-zinc-100"
                                                }`}
                                            >
                                                <Link2 className="h-3.5 w-3.5" />
                                                {renderLinkLabel(ink.packProductId)}
                                            </button>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </CardContent>
            </Card>

            {/* SECCIÓN 1B: HOJAS Y RESMAS */}
            <Card className="rounded-3xl border-zinc-200 shadow-xl bg-white overflow-hidden">
                <CardHeader className="bg-[#122241] text-white p-5 flex flex-row items-center justify-between">
                    <CardTitle className="text-base font-black uppercase tracking-wider flex items-center gap-2">
                        <FileText className="h-5 w-5 text-[#facc15]" />
                        Hojas, Resmas y Papeles Especiales
                    </CardTitle>
                    <Button
                        type="button"
                        size="sm"
                        onClick={() => setIsAddPaperOpen(true)}
                        className="bg-[#facc15] hover:bg-[#eab308] text-[#122241] font-black text-xs rounded-xl cursor-pointer"
                    >
                        <Plus className="h-4 w-4 mr-1" />
                        Agregar Hoja
                    </Button>
                </CardHeader>
                <CardContent className="p-0 overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                        <thead className="bg-zinc-50 border-b border-zinc-200 text-[10px] font-black uppercase tracking-wider text-[#122241]">
                            <tr>
                                <th className="py-3 px-4">Nombre de la Resma / Pack</th>
                                <th className="py-3 px-4 text-right">Costo Resma/Pack ($)</th>
                                <th className="py-3 px-4 text-center">Hojas x Pack</th>
                                <th className="py-3 px-4 text-right">Costo x Hoja</th>
                                <th className="py-3 px-4 text-center">% Venta</th>
                                <th className="py-3 px-4 text-right">Venta Pack / Hoja</th>
                                <th className="py-3 px-4">Vínculo en Productos</th>
                                <th className="py-3 px-3 text-center"></th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-zinc-100 text-sm">
                            {papers.map((paper) => {
                                const unitCost = getSupplyUnitCost(paper);
                                const packSale = getSupplyPackSalePrice(paper);
                                const unitSale = getSupplyUnitSalePrice(paper);

                                return (
                                    <tr key={paper.id} className="hover:bg-zinc-50/60">
                                        <td className="py-3 px-4 min-w-[260px]">
                                            <Input
                                                value={paper.name}
                                                onChange={(e) => updateSupply(paper.id, { name: e.target.value })}
                                                className="h-9 text-xs font-bold text-[#122241] bg-white border-zinc-200 rounded-xl"
                                            />
                                        </td>
                                        <td className="py-3 px-4 text-right">
                                            <Input
                                                type="number"
                                                step="any"
                                                min="0"
                                                value={paper.packCost}
                                                onChange={(e) =>
                                                    updateSupply(paper.id, { packCost: parseFloat(e.target.value) || 0 })
                                                }
                                                className="h-9 w-28 ml-auto text-right font-black text-sm bg-amber-50 border-amber-300 text-[#122241] rounded-xl"
                                            />
                                        </td>
                                        <td className="py-3 px-4 text-center">
                                            <Input
                                                type="number"
                                                min="1"
                                                value={paper.unitsPerPack}
                                                onChange={(e) =>
                                                    updateSupply(paper.id, {
                                                        unitsPerPack: Math.max(1, parseInt(e.target.value, 10) || 1),
                                                    })
                                                }
                                                className="h-9 w-24 mx-auto text-center font-black text-sm bg-sky-50 border-sky-200 text-[#122241] rounded-xl"
                                                title="Cantidad de hojas que trae la resma o el paquete"
                                            />
                                        </td>
                                        <td className="py-3 px-4 text-right font-mono font-black text-amber-900 bg-amber-50/40">
                                            ${unitCost.toLocaleString("es-AR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                        </td>
                                        <td className="py-3 px-4 text-center">
                                            <Input
                                                type="number"
                                                step="any"
                                                value={paper.saleMarkup}
                                                onChange={(e) =>
                                                    updateSupply(paper.id, { saleMarkup: parseFloat(e.target.value) || 0 })
                                                }
                                                className="h-9 w-20 mx-auto text-center font-bold text-xs bg-white border-zinc-200 text-[#122241] rounded-xl"
                                            />
                                        </td>
                                        <td className="py-3 px-4 text-right bg-green-50/40">
                                            <div className="font-black text-xs text-green-800">
                                                Pack: ${packSale.toLocaleString("es-AR")}
                                            </div>
                                            <div className="font-bold text-[11px] text-green-600">
                                                Hoja: ${unitSale.toLocaleString("es-AR")}
                                            </div>
                                        </td>
                                        <td className="py-3 px-4">
                                            <div className="flex flex-col gap-1">
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        setLinkingTarget({ supplyId: paper.id, field: "packProductId" });
                                                        setProductSearch("");
                                                    }}
                                                    className={`inline-flex items-center gap-1 text-[10px] font-bold px-2.5 py-1 rounded-lg border cursor-pointer ${
                                                        paper.packProductId
                                                            ? "bg-blue-50 border-blue-200 text-blue-800"
                                                            : "bg-zinc-50 border-zinc-200 text-zinc-500"
                                                    }`}
                                                >
                                                    <Link2 className="h-3 w-3 shrink-0" />
                                                    <span className="truncate max-w-[160px]">
                                                        Pack: {renderLinkLabel(paper.packProductId)}
                                                    </span>
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        updateSupply(paper.id, { sellUnit: true });
                                                        setLinkingTarget({ supplyId: paper.id, field: "unitProductId" });
                                                        setProductSearch("");
                                                    }}
                                                    className={`inline-flex items-center gap-1 text-[10px] font-bold px-2.5 py-1 rounded-lg border cursor-pointer ${
                                                        paper.unitProductId
                                                            ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                                                            : "bg-zinc-50 border-zinc-200 text-zinc-500"
                                                    }`}
                                                >
                                                    <Link2 className="h-3 w-3 shrink-0" />
                                                    <span className="truncate max-w-[160px]">
                                                        Hoja: {renderLinkLabel(paper.unitProductId)}
                                                    </span>
                                                </button>
                                            </div>
                                        </td>
                                        <td className="py-3 px-3 text-center">
                                            <button
                                                type="button"
                                                onClick={() => removePaperSupply(paper.id, paper.name)}
                                                className="h-8 w-8 rounded-xl bg-red-50 text-red-400 hover:bg-red-100 hover:text-red-600 inline-flex items-center justify-center cursor-pointer"
                                                title="Eliminar esta hoja"
                                            >
                                                <Trash2 className="h-3.5 w-3.5" />
                                            </button>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </CardContent>
            </Card>

            {/* SECCIÓN 2: TARIFARIO DE IMPRESIONES POR IMPRESORA */}
            <div className="space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                        <h2 className="text-2xl font-black text-[#122241] uppercase tracking-tight flex items-center gap-2">
                            <Printer className="h-6 w-6 text-[#facc15]" />
                            Tarifario de Impresiones y Márgenes Reales
                        </h2>
                        <p className="text-xs text-zinc-500">
                            Podés editar el <strong>%</strong> o escribir directo el <strong>$ Precio Final</strong> en cada escala (x1, x10, x50, x130). La ganancia neta se recalcula en vivo.
                        </p>
                    </div>
                </div>

                {groupedRates.map(([groupName, groupRates]) => (
                    <Card key={groupName} className="rounded-3xl border-zinc-200 shadow-xl bg-white overflow-hidden">
                        <CardHeader className="bg-[#122241] text-white py-3.5 px-6 flex flex-row items-center justify-between">
                            <CardTitle className="text-sm font-black uppercase tracking-widest text-[#facc15]">
                                {groupName}
                            </CardTitle>
                            <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-300">
                                {groupRates.length} {groupRates.length === 1 ? "tarifa" : "tarifas"}
                            </span>
                        </CardHeader>
                        <CardContent className="p-0 overflow-x-auto">
                            <table className="w-full text-left border-collapse">
                                <thead className="bg-zinc-50 border-b border-zinc-200 text-[10px] font-black uppercase tracking-wider text-[#122241]">
                                    <tr>
                                        <th className="py-3 px-4 min-w-[230px]">Tipo de Impresión / Hoja</th>
                                        <th className="py-3 px-3 text-right">Costo Real</th>
                                        <th className="py-3 px-3 text-center bg-green-50/40">x1 (% / $)</th>
                                        <th className="py-3 px-3 text-center bg-green-50/40">x10 (% / $)</th>
                                        <th className="py-3 px-3 text-center bg-green-50/40">x50 (% / $)</th>
                                        <th className="py-3 px-3 text-center bg-green-50/40">x130 (% / $)</th>
                                        <th className="py-3 px-3 text-center">Acc.</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-zinc-100 text-xs">
                                    {groupRates.map((rate) => {
                                        const { paperCost, inkCost, totalCost } = calculatePrintRateCost(rate, supplies);
                                        const tiers: {
                                            key: "marginX1" | "marginX10" | "marginX50" | "marginX130";
                                            val: number | null;
                                        }[] = [
                                            { key: "marginX1", val: rate.marginX1 },
                                            { key: "marginX10", val: rate.marginX10 },
                                            { key: "marginX50", val: rate.marginX50 },
                                            { key: "marginX130", val: rate.marginX130 },
                                        ];

                                        return (
                                            <tr key={rate.id} className="hover:bg-zinc-50/60">
                                                <td className="py-3 px-4 space-y-1.5">
                                                    <Input
                                                        value={rate.name}
                                                        onChange={(e) => updateRate(rate.id, { name: e.target.value })}
                                                        className="h-8 text-xs font-black text-[#122241] bg-transparent border-transparent hover:border-zinc-200 focus:bg-white focus:border-[#facc15] px-2 -mx-2 rounded-lg"
                                                    />
                                                    <div className="flex flex-wrap items-center gap-1.5">
                                                        <select
                                                            value={rate.paperSupplyId}
                                                            onChange={(e) =>
                                                                updateRate(rate.id, { paperSupplyId: e.target.value })
                                                            }
                                                            className="h-6 max-w-[200px] text-[10px] font-bold text-zinc-600 bg-zinc-100 border border-zinc-200 rounded-md px-1.5 cursor-pointer"
                                                            title="Hoja utilizada para esta impresión"
                                                        >
                                                            {papers.map((p) => (
                                                                <option key={p.id} value={p.id}>
                                                                    {p.name}
                                                                </option>
                                                            ))}
                                                        </select>
                                                        <span className="text-[9px] font-bold text-zinc-400">
                                                            Papel ${paperCost.toFixed(1)} + Tinta ${inkCost.toFixed(1)}
                                                        </span>
                                                    </div>
                                                </td>

                                                <td className="py-3 px-3 text-right bg-amber-50/60 whitespace-nowrap">
                                                    <div className="font-black text-sm text-[#122241]">
                                                        ${Math.round(totalCost).toLocaleString("es-AR")}
                                                    </div>
                                                    <div className="text-[10px] font-mono text-amber-800">
                                                        (${totalCost.toFixed(2)})
                                                    </div>
                                                </td>

                                                {tiers.map(({ key, val }) => {
                                                    const price = calculateTierPrice(totalCost, val);
                                                    const profit = price !== null ? price - totalCost : null;
                                                    return (
                                                        <td key={key} className="py-2.5 px-2 text-center bg-green-50/20 min-w-[125px]">
                                                            <div className="flex items-center justify-center gap-1">
                                                                <div className="relative">
                                                                    <input
                                                                        type="number"
                                                                        placeholder="-"
                                                                        value={val === null ? "" : val}
                                                                        onChange={(e) => {
                                                                            const raw = e.target.value.trim();
                                                                            updateRate(rate.id, {
                                                                                [key]: raw === "" ? null : parseFloat(raw) || 0,
                                                                            });
                                                                        }}
                                                                        className="w-14 h-8 text-center text-[11px] font-bold text-zinc-700 bg-white border border-zinc-200 rounded-lg focus:outline-none focus:border-[#facc15]"
                                                                        title="Porcentaje de margen (%)"
                                                                    />
                                                                    <span className="text-[9px] text-zinc-400 ml-0.5">%</span>
                                                                </div>
                                                                <div className="relative">
                                                                    <span className="text-[10px] font-bold text-green-700 mr-0.5">$</span>
                                                                    <input
                                                                        type="number"
                                                                        placeholder="-"
                                                                        value={price === null ? "" : price}
                                                                        onChange={(e) => {
                                                                            const raw = e.target.value.trim();
                                                                            if (raw === "") {
                                                                                updateRate(rate.id, { [key]: null });
                                                                            } else {
                                                                                const targetP = parseFloat(raw) || 0;
                                                                                updateRate(rate.id, {
                                                                                    [key]: calculateMarginFromPrice(totalCost, targetP),
                                                                                });
                                                                            }
                                                                        }}
                                                                        className="w-16 h-8 text-right pr-1.5 text-xs font-black text-[#122241] bg-green-100/70 border border-green-300 rounded-lg focus:outline-none focus:border-[#122241]"
                                                                        title="Precio final al cliente ($)"
                                                                    />
                                                                </div>
                                                            </div>
                                                            {profit !== null && (
                                                                <div
                                                                    className={`text-[10px] font-black mt-1 ${
                                                                        profit >= 0 ? "text-green-700" : "text-red-600"
                                                                    }`}
                                                                >
                                                                    Gan: ${Math.round(profit).toLocaleString("es-AR")}
                                                                </div>
                                                            )}
                                                        </td>
                                                    );
                                                })}

                                                <td className="py-3 px-2 text-center">
                                                    <div className="flex items-center justify-center gap-1">
                                                        <button
                                                            type="button"
                                                            onClick={() => setEditingRateFormula(rate)}
                                                            className="h-7 w-7 rounded-lg bg-zinc-100 hover:bg-zinc-200 text-zinc-600 inline-flex items-center justify-center cursor-pointer"
                                                            title="Ajustar fórmula / rendimientos"
                                                        >
                                                            <Settings2 className="h-3.5 w-3.5" />
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() => removeRate(rate.id, rate.name)}
                                                            className="h-7 w-7 rounded-lg bg-red-50 hover:bg-red-100 text-red-500 inline-flex items-center justify-center cursor-pointer"
                                                            title="Eliminar tarifa"
                                                        >
                                                            <Trash2 className="h-3.5 w-3.5" />
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </CardContent>
                    </Card>
                ))}
            </div>

            {/* MODAL: NUEVA HOJA / PAPEL */}
            {isAddPaperOpen && (
                <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                    <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-lg w-full shadow-2xl space-y-5 border border-zinc-200 max-h-[90vh] overflow-y-auto">
                        <div className="flex items-center justify-between border-b pb-4">
                            <h3 className="text-xl font-black text-[#122241] uppercase tracking-tight flex items-center gap-2">
                                <FileText className="h-5 w-5 text-[#facc15]" />
                                Agregar Nueva Hoja / Papel
                            </h3>
                            <button
                                onClick={() => setIsAddPaperOpen(false)}
                                className="h-8 w-8 rounded-full bg-zinc-100 hover:bg-zinc-200 flex items-center justify-center text-zinc-500"
                            >
                                <X className="h-4 w-4" />
                            </button>
                        </div>

                        <form onSubmit={handleAddPaper} className="space-y-4">
                            <div className="space-y-1">
                                <label className="text-xs font-black text-[#122241] uppercase tracking-wider">
                                    Nombre del Papel / Resma *
                                </label>
                                <Input
                                    value={newPaperName}
                                    onChange={(e) => setNewPaperName(e.target.value)}
                                    placeholder="Ej: PAPEL HOLOGRÁFICO ADHESIVO A4 PACK X 10"
                                    required
                                    className="h-11 rounded-xl bg-zinc-50"
                                />
                            </div>

                            <div className="grid grid-cols-3 gap-3">
                                <div className="space-y-1">
                                    <label className="text-xs font-black text-[#122241] uppercase tracking-wider">
                                        Costo Pack ($) *
                                    </label>
                                    <Input
                                        type="number"
                                        step="any"
                                        min="0"
                                        value={newPaperCost}
                                        onChange={(e) => setNewPaperCost(e.target.value)}
                                        placeholder="5089"
                                        required
                                        className="h-11 rounded-xl bg-amber-50 border-amber-200 font-bold"
                                    />
                                </div>
                                <div className="space-y-1">
                                    <label className="text-xs font-black text-[#122241] uppercase tracking-wider">
                                        Hojas x Pack *
                                    </label>
                                    <Input
                                        type="number"
                                        min="1"
                                        value={newPaperUnits}
                                        onChange={(e) => setNewPaperUnits(e.target.value)}
                                        placeholder="20"
                                        required
                                        className="h-11 rounded-xl bg-sky-50 border-sky-200 font-bold"
                                    />
                                </div>
                                <div className="space-y-1">
                                    <label className="text-xs font-black text-[#122241] uppercase tracking-wider">
                                        % Venta Directa
                                    </label>
                                    <Input
                                        type="number"
                                        step="any"
                                        value={newPaperMarkup}
                                        onChange={(e) => setNewPaperMarkup(e.target.value)}
                                        className="h-11 rounded-xl bg-zinc-50 font-bold"
                                    />
                                </div>
                            </div>

                            {parseFloat(newPaperCost) > 0 && parseInt(newPaperUnits, 10) > 0 && (
                                <div className="p-3 rounded-2xl bg-zinc-50 border border-zinc-200 text-xs flex justify-between">
                                    <span className="font-bold text-zinc-600">Costo por hoja calculado:</span>
                                    <span className="font-black text-[#122241]">
                                        ${(parseFloat(newPaperCost) / parseInt(newPaperUnits, 10)).toFixed(2)}
                                    </span>
                                </div>
                            )}

                            <div className="space-y-2.5 pt-2 border-t">
                                <label className="flex items-center gap-2.5 text-xs font-bold text-[#122241] cursor-pointer">
                                    <input
                                        type="checkbox"
                                        checked={newPaperAutoProduct}
                                        onChange={(e) => setNewPaperAutoProduct(e.target.checked)}
                                        className="h-4 w-4 rounded"
                                    />
                                    Crear producto en Productos/Facturero para vender el pack
                                </label>
                                <label className="flex items-center gap-2.5 text-xs font-bold text-[#122241] cursor-pointer">
                                    <input
                                        type="checkbox"
                                        checked={newPaperSellUnit}
                                        onChange={(e) => setNewPaperSellUnit(e.target.checked)}
                                        className="h-4 w-4 rounded"
                                    />
                                    También crear/sincronizar producto por hoja suelta (X HOJA)
                                </label>
                                <label className="flex items-center gap-2.5 text-xs font-bold text-[#122241] cursor-pointer">
                                    <input
                                        type="checkbox"
                                        checked={newPaperCreateRate}
                                        onChange={(e) => setNewPaperCreateRate(e.target.checked)}
                                        className="h-4 w-4 rounded"
                                    />
                                    Agregar tarifa de impresión en Papeles Especiales
                                </label>
                            </div>

                            {newPaperCreateRate && (
                                <div className="grid grid-cols-2 gap-3 p-3 bg-green-50/70 rounded-2xl border border-green-200">
                                    <div className="space-y-1">
                                        <label className="text-[10px] font-black text-green-900 uppercase">
                                            Precio Impresión x1 ($)
                                        </label>
                                        <Input
                                            type="number"
                                            value={newPaperRatePrice}
                                            onChange={(e) => setNewPaperRatePrice(e.target.value)}
                                            className="h-9 bg-white rounded-xl font-black"
                                        />
                                    </div>
                                    <div className="space-y-1">
                                        <label className="text-[10px] font-black text-green-900 uppercase">
                                            Rendimiento Tinta CMYK
                                        </label>
                                        <Input
                                            type="number"
                                            value={newPaperPhotoYield}
                                            onChange={(e) => setNewPaperPhotoYield(e.target.value)}
                                            className="h-9 bg-white rounded-xl font-bold"
                                            title="Fotos A4 por juego de 4 tintas (160 glossy / 140 matte)"
                                        />
                                    </div>
                                </div>
                            )}

                            <div className="flex gap-3 pt-4 border-t">
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={() => setIsAddPaperOpen(false)}
                                    className="flex-1 rounded-xl h-11"
                                >
                                    Cancelar
                                </Button>
                                <Button
                                    type="submit"
                                    className="flex-1 bg-[#122241] hover:bg-[#122241]/90 text-[#facc15] font-black rounded-xl h-11"
                                >
                                    Agregar Hoja
                                </Button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* MODAL: NUEVA TARIFA */}
            {isAddRateOpen && (
                <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                    <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-lg w-full shadow-2xl space-y-5 border border-zinc-200">
                        <div className="flex items-center justify-between border-b pb-4">
                            <h3 className="text-xl font-black text-[#122241] uppercase tracking-tight">
                                Nueva Tarifa de Impresión
                            </h3>
                            <button
                                onClick={() => setIsAddRateOpen(false)}
                                className="h-8 w-8 rounded-full bg-zinc-100 hover:bg-zinc-200 flex items-center justify-center text-zinc-500"
                            >
                                <X className="h-4 w-4" />
                            </button>
                        </div>

                        <form onSubmit={handleAddRate} className="space-y-4">
                            <div className="grid grid-cols-2 gap-3">
                                <div className="space-y-1">
                                    <label className="text-xs font-black text-[#122241] uppercase">Impresora / Grupo</label>
                                    <select
                                        value={newRateGroup}
                                        onChange={(e) => setNewRateGroup(e.target.value)}
                                        className="w-full h-11 rounded-xl border border-zinc-200 bg-zinc-50 px-3 text-xs font-bold"
                                    >
                                        {GROUPS.map((g) => (
                                            <option key={g} value={g}>{g}</option>
                                        ))}
                                    </select>
                                </div>
                                <div className="space-y-1">
                                    <label className="text-xs font-black text-[#122241] uppercase">Hoja / Papel</label>
                                    <select
                                        value={newRatePaperId}
                                        onChange={(e) => setNewRatePaperId(e.target.value)}
                                        className="w-full h-11 rounded-xl border border-zinc-200 bg-zinc-50 px-3 text-xs font-bold"
                                    >
                                        {papers.map((p) => (
                                            <option key={p.id} value={p.id}>{p.name}</option>
                                        ))}
                                    </select>
                                </div>
                            </div>

                            <div className="space-y-1">
                                <label className="text-xs font-black text-[#122241] uppercase">Nombre de la Tarifa *</label>
                                <Input
                                    value={newRateName}
                                    onChange={(e) => setNewRateName(e.target.value)}
                                    placeholder="Ej: IMPRESION HOLOGRÁFICO A4"
                                    required
                                    className="h-11 rounded-xl bg-zinc-50"
                                />
                            </div>

                            <div className="grid grid-cols-3 gap-3">
                                <div className="space-y-1">
                                    <label className="text-xs font-black text-[#122241] uppercase">Modo Tinta</label>
                                    <select
                                        value={newRateInkMode}
                                        onChange={(e) => setNewRateInkMode(e.target.value as PrintInkMode)}
                                        className="w-full h-10 rounded-xl border border-zinc-200 bg-zinc-50 px-2 text-xs font-bold"
                                    >
                                        <option value="PHOTO_CMYK">Foto 4 Colores (CMYK)</option>
                                        <option value="COLOR">Color (CMY + 25% N)</option>
                                        <option value="BW">Blanco y Negro</option>
                                    </select>
                                </div>
                                <div className="space-y-1">
                                    <label className="text-xs font-black text-[#122241] uppercase">Rendimiento</label>
                                    <Input
                                        type="number"
                                        min="1"
                                        value={newRateYield}
                                        onChange={(e) => setNewRateYield(e.target.value)}
                                        className="h-10 rounded-xl bg-zinc-50 font-bold"
                                    />
                                </div>
                                <div className="space-y-1">
                                    <label className="text-xs font-black text-[#122241] uppercase">Precio x1 ($)</label>
                                    <Input
                                        type="number"
                                        value={newRatePriceX1}
                                        onChange={(e) => setNewRatePriceX1(e.target.value)}
                                        className="h-10 rounded-xl bg-green-50 border-green-200 font-black"
                                    />
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <div className="space-y-1">
                                    <label className="text-xs font-black text-[#122241] uppercase">Caras</label>
                                    <select
                                        value={newRateSides}
                                        onChange={(e) => setNewRateSides(e.target.value)}
                                        className="w-full h-10 rounded-xl border border-zinc-200 bg-zinc-50 px-3 text-xs font-bold"
                                    >
                                        <option value="1">Simple Faz (1 cara)</option>
                                        <option value="2">Doble Faz (2 caras)</option>
                                    </select>
                                </div>
                                <div className="space-y-1">
                                    <label className="text-xs font-black text-[#122241] uppercase">Cobertura</label>
                                    <select
                                        value={newRateCoverage}
                                        onChange={(e) => setNewRateCoverage(e.target.value)}
                                        className="w-full h-10 rounded-xl border border-zinc-200 bg-zinc-50 px-3 text-xs font-bold"
                                    >
                                        <option value="1">Normal (1×)</option>
                                        <option value="20">Plena (20×)</option>
                                    </select>
                                </div>
                            </div>

                            <div className="flex gap-3 pt-4 border-t">
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={() => setIsAddRateOpen(false)}
                                    className="flex-1 rounded-xl h-11"
                                >
                                    Cancelar
                                </Button>
                                <Button
                                    type="submit"
                                    className="flex-1 bg-[#122241] hover:bg-[#122241]/90 text-[#facc15] font-black rounded-xl h-11"
                                >
                                    Agregar Tarifa
                                </Button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* MODAL: EDITAR FÓRMULA DE TARIFA */}
            {editingRateFormula && (
                <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                    <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-md w-full shadow-2xl space-y-4 border border-zinc-200">
                        <div className="flex items-center justify-between border-b pb-3">
                            <h3 className="text-lg font-black text-[#122241] uppercase">
                                Parámetros de Fórmula
                            </h3>
                            <button
                                onClick={() => setEditingRateFormula(null)}
                                className="h-8 w-8 rounded-full bg-zinc-100 hover:bg-zinc-200 flex items-center justify-center text-zinc-500"
                            >
                                <X className="h-4 w-4" />
                            </button>
                        </div>

                        <p className="text-xs font-bold text-[#122241]">{editingRateFormula.name}</p>

                        <div className="grid grid-cols-2 gap-3 text-xs">
                            <div className="space-y-1">
                                <label className="font-black uppercase text-zinc-500">Modo Tinta</label>
                                <select
                                    value={editingRateFormula.inkMode}
                                    onChange={(e) =>
                                        setEditingRateFormula({
                                            ...editingRateFormula,
                                            inkMode: e.target.value as PrintInkMode,
                                        })
                                    }
                                    className="w-full h-10 rounded-xl border border-zinc-200 px-2 font-bold"
                                >
                                    <option value="BW">Blanco y Negro</option>
                                    <option value="COLOR">Color (CMY + Negro)</option>
                                    <option value="PHOTO_CMYK">Foto 4 Colores (CMYK)</option>
                                </select>
                            </div>
                            <div className="space-y-1">
                                <label className="font-black uppercase text-zinc-500">Caras (1 o 2)</label>
                                <Input
                                    type="number"
                                    min="1"
                                    max="2"
                                    value={editingRateFormula.sides}
                                    onChange={(e) =>
                                        setEditingRateFormula({
                                            ...editingRateFormula,
                                            sides: Math.max(1, parseInt(e.target.value, 10) || 1),
                                        })
                                    }
                                    className="h-10 rounded-xl font-bold"
                                />
                            </div>
                            <div className="space-y-1">
                                <label className="font-black uppercase text-zinc-500">Rendimiento ByN</label>
                                <Input
                                    type="number"
                                    min="1"
                                    value={editingRateFormula.bwYield}
                                    onChange={(e) =>
                                        setEditingRateFormula({
                                            ...editingRateFormula,
                                            bwYield: Math.max(1, parseInt(e.target.value, 10) || 1),
                                        })
                                    }
                                    className="h-10 rounded-xl font-bold"
                                />
                            </div>
                            <div className="space-y-1">
                                <label className="font-black uppercase text-zinc-500">Rendimiento Color</label>
                                <Input
                                    type="number"
                                    min="1"
                                    value={editingRateFormula.colorYield}
                                    onChange={(e) =>
                                        setEditingRateFormula({
                                            ...editingRateFormula,
                                            colorYield: Math.max(1, parseInt(e.target.value, 10) || 1),
                                        })
                                    }
                                    className="h-10 rounded-xl font-bold"
                                />
                            </div>
                            <div className="space-y-1">
                                <label className="font-black uppercase text-zinc-500">Multiplicador Cobertura</label>
                                <Input
                                    type="number"
                                    min="1"
                                    value={editingRateFormula.coverageMultiplier}
                                    onChange={(e) =>
                                        setEditingRateFormula({
                                            ...editingRateFormula,
                                            coverageMultiplier: Math.max(1, parseFloat(e.target.value) || 1),
                                        })
                                    }
                                    className="h-10 rounded-xl font-bold"
                                />
                            </div>
                            <div className="space-y-1">
                                <label className="font-black uppercase text-zinc-500">Proporción Negro en Color</label>
                                <Input
                                    type="number"
                                    step="0.05"
                                    min="0"
                                    max="1"
                                    value={editingRateFormula.blackInColorRatio}
                                    onChange={(e) =>
                                        setEditingRateFormula({
                                            ...editingRateFormula,
                                            blackInColorRatio: Math.max(0, parseFloat(e.target.value) || 0),
                                        })
                                    }
                                    className="h-10 rounded-xl font-bold"
                                />
                            </div>
                        </div>

                        <div className="flex gap-3 pt-3 border-t">
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => setEditingRateFormula(null)}
                                className="flex-1 rounded-xl"
                            >
                                Cancelar
                            </Button>
                            <Button
                                type="button"
                                onClick={() => {
                                    updateRate(editingRateFormula.id, editingRateFormula);
                                    setEditingRateFormula(null);
                                }}
                                className="flex-1 bg-[#122241] text-[#facc15] font-black rounded-xl"
                            >
                                Aplicar
                            </Button>
                        </div>
                    </div>
                </div>
            )}

            {/* MODAL: VINCULAR CON PRODUCTO EXISTENTE O CREAR NUEVO */}
            {linkingTarget && (
                <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                    <div className="bg-white rounded-3xl p-6 max-w-lg w-full shadow-2xl space-y-4 border border-zinc-200 max-h-[85vh] flex flex-col">
                        <div className="flex items-center justify-between border-b pb-3">
                            <h3 className="text-lg font-black text-[#122241] uppercase">
                                Vincular con Producto en Catálogo
                            </h3>
                            <button
                                onClick={() => setLinkingTarget(null)}
                                className="h-8 w-8 rounded-full bg-zinc-100 hover:bg-zinc-200 flex items-center justify-center text-zinc-500"
                            >
                                <X className="h-4 w-4" />
                            </button>
                        </div>

                        <div className="flex gap-2">
                            <Button
                                type="button"
                                size="sm"
                                className="bg-[#facc15] hover:bg-[#eab308] text-[#122241] font-black rounded-xl text-xs cursor-pointer"
                                onClick={() => {
                                    updateSupply(linkingTarget.supplyId, {
                                        [linkingTarget.field]: "__AUTO_CREATE__",
                                    });
                                    setLinkingTarget(null);
                                }}
                            >
                                + Crear producto nuevo al guardar
                            </Button>
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                className="rounded-xl text-xs text-red-600 border-red-200 cursor-pointer"
                                onClick={() => {
                                    updateSupply(linkingTarget.supplyId, {
                                        [linkingTarget.field]: "",
                                    });
                                    setLinkingTarget(null);
                                }}
                            >
                                Desvincular
                            </Button>
                        </div>

                        <div className="relative">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400" />
                            <Input
                                value={productSearch}
                                onChange={(e) => setProductSearch(e.target.value)}
                                placeholder="Buscar producto existente por nombre o SKU..."
                                className="pl-9 h-10 rounded-xl bg-zinc-50 text-xs"
                            />
                        </div>

                        <div className="flex-1 overflow-y-auto divide-y divide-zinc-100 border border-zinc-100 rounded-2xl">
                            {filteredLinkProducts.map((p) => (
                                <button
                                    key={p.id}
                                    type="button"
                                    onClick={() => {
                                        updateSupply(linkingTarget.supplyId, {
                                            [linkingTarget.field]: p.id,
                                        });
                                        setLinkingTarget(null);
                                    }}
                                    className="w-full p-3 text-left hover:bg-zinc-50 flex items-center justify-between gap-3 cursor-pointer"
                                >
                                    <div className="min-w-0">
                                        <p className="text-xs font-black text-[#122241] truncate">{p.name}</p>
                                        <p className="text-[10px] text-zinc-400 font-bold">
                                            {p.id} · Costo: ${(p.cost || 0).toLocaleString("es-AR")} · Precio: ${(p.price || 0).toLocaleString("es-AR")}
                                        </p>
                                    </div>
                                    <span className="text-[10px] font-black text-blue-700 bg-blue-50 px-2.5 py-1 rounded-lg shrink-0">
                                        Vincular
                                    </span>
                                </button>
                            ))}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
