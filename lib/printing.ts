import { PrintSupply, PrintRate } from "@/types";

export const DEFAULT_PRINT_SUPPLIES: PrintSupply[] = [
    {
        id: "ink_black",
        type: "INK",
        inkColor: "BLACK",
        name: "TINTA GTC EPSON E-T504/544N NEGRO 70 ML",
        packCost: 2468,
        unitsPerPack: 1,
        saleMarkup: 70,
        packProductId: "",
        unitProductId: "",
        sellUnit: false,
        active: true,
    },
    {
        id: "ink_cyan",
        type: "INK",
        inkColor: "CYAN",
        name: "TINTA GTC EPSON E-T504/544C CIAN 70ML",
        packCost: 2468,
        unitsPerPack: 1,
        saleMarkup: 70,
        packProductId: "",
        unitProductId: "",
        sellUnit: false,
        active: true,
    },
    {
        id: "ink_magenta",
        type: "INK",
        inkColor: "MAGENTA",
        name: "TINTA GTC EPSON E-T504/544M MAGENTA 70ML",
        packCost: 2468,
        unitsPerPack: 1,
        saleMarkup: 70,
        packProductId: "",
        unitProductId: "",
        sellUnit: false,
        active: true,
    },
    {
        id: "ink_yellow",
        type: "INK",
        inkColor: "YELLOW",
        name: "TINTA GTC EPSON E-T504/544A AMARILLO 70ML",
        packCost: 2468,
        unitsPerPack: 1,
        saleMarkup: 70,
        packProductId: "",
        unitProductId: "",
        sellUnit: false,
        active: true,
    },
    {
        id: "paper_a3",
        type: "PAPER",
        inkColor: "",
        name: "RESMA LED.AUTOR A3 80gr. X500H",
        packCost: 15675,
        unitsPerPack: 500,
        saleMarkup: 70,
        packProductId: "",
        unitProductId: "",
        sellUnit: true,
        active: true,
    },
    {
        id: "paper_a4",
        type: "PAPER",
        inkColor: "",
        name: "RESMA PAPEL PAMPA A4 70 GRS X 500 HOJAS CAJA X 10",
        packCost: 52886,
        unitsPerPack: 5000,
        saleMarkup: 70,
        packProductId: "SKU1968",
        unitProductId: "SKU477",
        sellUnit: true,
        active: true,
    },
    {
        id: "paper_matte",
        type: "PAPER",
        inkColor: "",
        name: "PAPEL FOTO TECNOVIBE MATE 130 GRS A4 PACK X 20",
        packCost: 1249,
        unitsPerPack: 20,
        saleMarkup: 70,
        packProductId: "SKU1689",
        unitProductId: "SKU1045",
        sellUnit: true,
        active: true,
    },
    {
        id: "paper_glossy",
        type: "PAPER",
        inkColor: "",
        name: "PAPEL FOTO GLOBAL GLOSSY 140 GRS A4 PACK X 20",
        packCost: 1509,
        unitsPerPack: 20,
        saleMarkup: 70,
        packProductId: "SKU1686",
        unitProductId: "SKU773",
        sellUnit: true,
        active: true,
    },
];

export const DEFAULT_PRINT_RATES: PrintRate[] = [
    // L14150 A3
    {
        id: "rate_a3_byn_comun",
        group: "L14150 A3",
        name: "IMPRESION A3 BYN COMUN",
        paperSupplyId: "paper_a3",
        inkMode: "BW",
        bwYield: 2067,
        colorYield: 3000,
        blackInColorRatio: 0,
        sides: 1,
        coverageMultiplier: 1,
        marginX1: 822,
        marginX10: 668,
        marginX50: 515,
        marginX130: null,
        active: true,
    },
    {
        id: "rate_a3_byn_pleno",
        group: "L14150 A3",
        name: "IMPRESION A3 BYN PLENO",
        paperSupplyId: "paper_a3",
        inkMode: "BW",
        bwYield: 2067,
        colorYield: 3000,
        blackInColorRatio: 0,
        sides: 1,
        coverageMultiplier: 20,
        marginX1: 624,
        marginX10: 534,
        marginX50: 443,
        marginX130: null,
        active: true,
    },
    {
        id: "rate_a3_color",
        group: "L14150 A3",
        name: "IMPRESION A3 COLOR (PLENO)",
        paperSupplyId: "paper_a3",
        inkMode: "COLOR",
        bwYield: 2067,
        colorYield: 3000,
        blackInColorRatio: 0.25,
        sides: 1,
        coverageMultiplier: 20,
        marginX1: 592,
        marginX10: 477,
        marginX50: 419,
        marginX130: null,
        active: true,
    },

    // L3210
    {
        id: "rate_l3210_byn_comun",
        group: "L3210",
        name: "IMPRESION A4 BYN COMUN L3210",
        paperSupplyId: "paper_a4",
        inkMode: "BW",
        bwYield: 4500,
        colorYield: 7500,
        blackInColorRatio: 0,
        sides: 1,
        coverageMultiplier: 1,
        marginX1: 1700,
        marginX10: 800,
        marginX50: 620,
        marginX130: 440,
        active: true,
    },
    {
        id: "rate_l3210_byn_df",
        group: "L3210",
        name: "IMPRESION A4 BYN DOBLE FAZ L3210",
        paperSupplyId: "paper_a4",
        inkMode: "BW",
        bwYield: 4500,
        colorYield: 7500,
        blackInColorRatio: 0,
        sides: 2,
        coverageMultiplier: 1,
        marginX1: 2470,
        marginX10: 1445,
        marginX50: 1185,
        marginX130: 840,
        active: true,
    },
    {
        id: "rate_l3210_color_comun",
        group: "L3210",
        name: "IMPRESION A4 COLOR COMUN L3210",
        paperSupplyId: "paper_a4",
        inkMode: "COLOR",
        bwYield: 4500,
        colorYield: 7500,
        blackInColorRatio: 0.25,
        sides: 1,
        coverageMultiplier: 1,
        marginX1: 2464,
        marginX10: 2036,
        marginX50: 1780,
        marginX130: 1609,
        active: true,
    },
    {
        id: "rate_l3210_color_df",
        group: "L3210",
        name: "IMPRESION A4 COLOR DOBLE FAZ L3210",
        paperSupplyId: "paper_a4",
        inkMode: "COLOR",
        bwYield: 4500,
        colorYield: 7500,
        blackInColorRatio: 0.25,
        sides: 2,
        coverageMultiplier: 1,
        marginX1: 3408,
        marginX10: 3019,
        marginX50: 2629,
        marginX130: 2239,
        active: true,
    },
    {
        id: "rate_l3210_color_plena",
        group: "L3210",
        name: "IMPRESION A4 COLOR PLENA L3210",
        paperSupplyId: "paper_a4",
        inkMode: "COLOR",
        bwYield: 4500,
        colorYield: 7500,
        blackInColorRatio: 0.25,
        sides: 1,
        coverageMultiplier: 20,
        marginX1: 1110,
        marginX10: 959,
        marginX50: 868,
        marginX130: 807,
        active: true,
    },

    // L4260
    {
        id: "rate_l4260_byn_comun",
        group: "L4260",
        name: "IMPRESION A4 BYN COMUN L4260",
        paperSupplyId: "paper_a4",
        inkMode: "BW",
        bwYield: 4130,
        colorYield: 6000,
        blackInColorRatio: 0,
        sides: 1,
        coverageMultiplier: 1,
        marginX1: 1690,
        marginX10: 795,
        marginX50: 615,
        marginX130: 440,
        active: true,
    },
    {
        id: "rate_l4260_byn_df",
        group: "L4260",
        name: "IMPRESION A4 BYN DOBLE FAZ L4260",
        paperSupplyId: "paper_a4",
        inkMode: "BW",
        bwYield: 4130,
        colorYield: 6000,
        blackInColorRatio: 0,
        sides: 2,
        coverageMultiplier: 1,
        marginX1: 2450,
        marginX10: 1430,
        marginX50: 1175,
        marginX130: 835,
        active: true,
    },
    {
        id: "rate_l4260_color_comun",
        group: "L4260",
        name: "IMPRESION A4 COLOR COMUN L4260",
        paperSupplyId: "paper_a4",
        inkMode: "COLOR",
        bwYield: 4130,
        colorYield: 6000,
        blackInColorRatio: 0.25,
        sides: 1,
        coverageMultiplier: 1,
        marginX1: 2408,
        marginX10: 1990,
        marginX50: 1739,
        marginX130: 1572,
        active: true,
    },
    {
        id: "rate_l4260_color_df",
        group: "L4260",
        name: "IMPRESION A4 COLOR DOBLE FAZ L4260",
        paperSupplyId: "paper_a4",
        inkMode: "COLOR",
        bwYield: 4130,
        colorYield: 6000,
        blackInColorRatio: 0.25,
        sides: 2,
        coverageMultiplier: 1,
        marginX1: 3272,
        marginX10: 2898,
        marginX50: 2523,
        marginX130: 2148,
        active: true,
    },
    {
        id: "rate_l4260_color_plena",
        group: "L4260",
        name: "IMPRESION A4 COLOR PLENA L4260",
        paperSupplyId: "paper_a4",
        inkMode: "COLOR",
        bwYield: 4130,
        colorYield: 6000,
        blackInColorRatio: 0.25,
        sides: 1,
        coverageMultiplier: 20,
        marginX1: 946,
        marginX10: 815,
        marginX50: 737,
        marginX130: 684,
        active: true,
    },

    // PAPELES ESPECIALES (CMYK 4 colores real)
    {
        id: "rate_glossy_140",
        group: "PAPELES ESPECIALES",
        name: "IMPRESION EN UNA HOJA GLOSSY 140G",
        paperSupplyId: "paper_glossy",
        inkMode: "PHOTO_CMYK",
        bwYield: 160,
        colorYield: 160,
        blackInColorRatio: 1,
        sides: 1,
        coverageMultiplier: 1,
        marginX1: 410,
        marginX10: null,
        marginX50: 374,
        marginX130: null,
        active: true,
    },
    {
        id: "rate_matte_130",
        group: "PAPELES ESPECIALES",
        name: "IMPRESION EN UNA HOJA MATTE 130G",
        paperSupplyId: "paper_matte",
        inkMode: "PHOTO_CMYK",
        bwYield: 140,
        colorYield: 140,
        blackInColorRatio: 1,
        sides: 1,
        coverageMultiplier: 1,
        marginX1: 389,
        marginX10: null,
        marginX50: 351,
        marginX130: null,
        active: true,
    },
];

export function getSupplyUnitCost(supply: PrintSupply): number {
    const units = Math.max(1, supply.unitsPerPack || 1);
    return (supply.packCost || 0) / units;
}

export function getSupplyPackSalePrice(supply: PrintSupply): number {
    return Math.round((supply.packCost || 0) * (1 + (supply.saleMarkup || 0) / 100));
}

export function getSupplyUnitSalePrice(supply: PrintSupply): number {
    return Math.round(getSupplyUnitCost(supply) * (1 + (supply.saleMarkup || 0) / 100));
}

export function getInkCosts(supplies: PrintSupply[]) {
    const findInk = (color: string) =>
        supplies.find((s) => s.type === "INK" && s.inkColor === color)?.packCost || 0;
    const black = findInk("BLACK");
    const cyan = findInk("CYAN");
    const magenta = findInk("MAGENTA");
    const yellow = findInk("YELLOW");
    return {
        black,
        cyan,
        magenta,
        yellow,
        cmy: cyan + magenta + yellow,
        cmyk: black + cyan + magenta + yellow,
    };
}

export function calculatePrintRateCost(rate: PrintRate, supplies: PrintSupply[]): {
    paperCost: number;
    inkCost: number;
    totalCost: number;
} {
    const paper = supplies.find((s) => s.id === rate.paperSupplyId);
    const paperCost = paper ? getSupplyUnitCost(paper) : 0;
    const inks = getInkCosts(supplies);
    const sides = Math.max(1, rate.sides || 1);
    const cov = Math.max(1, rate.coverageMultiplier || 1);

    let inkPerSide = 0;
    if (rate.inkMode === "BW") {
        const y = Math.max(1, rate.bwYield || 1);
        inkPerSide = (inks.black / y) * cov;
    } else if (rate.inkMode === "COLOR") {
        const cy = Math.max(1, rate.colorYield || 1);
        const by = Math.max(1, rate.bwYield || 1);
        const blackRatio = rate.blackInColorRatio ?? 0.25;
        inkPerSide = (inks.cmy / cy + blackRatio * (inks.black / by)) * cov;
    } else {
        // PHOTO_CMYK: juego completo de 4 tintas (CMYK)
        const cy = Math.max(1, rate.colorYield || 1);
        inkPerSide = (inks.cmyk / cy) * cov;
    }

    const inkCost = sides * inkPerSide;
    return {
        paperCost,
        inkCost,
        totalCost: paperCost + inkCost,
    };
}

export function calculateTierPrice(cost: number, margin: number | null): number | null {
    if (margin === null || margin === undefined || isNaN(margin)) return null;
    return Math.round(cost * (1 + margin / 100));
}

export function calculateMarginFromPrice(cost: number, price: number): number {
    if (cost <= 0) return 0;
    return Math.round(((price / cost) - 1) * 100);
}

/**
 * Dada una cantidad de copias en el Facturero, devuelve el precio unitario de la escala que corresponde.
 */
export function getTierForQuantity(
    rate: PrintRate,
    cost: number,
    quantity: number
): { tierLabel: string; price: number; margin: number } {
    const p1 = calculateTierPrice(cost, rate.marginX1);
    const p10 = calculateTierPrice(cost, rate.marginX10);
    const p50 = calculateTierPrice(cost, rate.marginX50);
    const p130 = calculateTierPrice(cost, rate.marginX130);

    if (quantity >= 130 && p130 !== null && rate.marginX130 !== null) {
        return { tierLabel: "x130+", price: p130, margin: rate.marginX130 };
    }
    if (quantity >= 50 && p50 !== null && rate.marginX50 !== null) {
        return { tierLabel: "x50+", price: p50, margin: rate.marginX50 };
    }
    if (quantity >= 10 && p10 !== null && rate.marginX10 !== null) {
        return { tierLabel: "x10+", price: p10, margin: rate.marginX10 };
    }
    if (p1 !== null && rate.marginX1 !== null) {
        return { tierLabel: "x1", price: p1, margin: rate.marginX1 };
    }
    // Fallback if x1 is null
    const fallbackPrice = p10 ?? p50 ?? p130 ?? Math.round(cost);
    const fallbackMargin = rate.marginX10 ?? rate.marginX50 ?? rate.marginX130 ?? 0;
    return { tierLabel: "Base", price: fallbackPrice, margin: fallbackMargin };
}

/**
 * Devuelve todos los IDs de productos de la hoja `Productos` que están controlados desde Tintas y Hojas.
 */
export function getManagedProductIds(supplies: PrintSupply[]): Set<string> {
    const ids = new Set<string>();
    for (const s of supplies) {
        if (s.packProductId?.trim()) ids.add(s.packProductId.trim());
        if (s.unitProductId?.trim()) ids.add(s.unitProductId.trim());
    }
    return ids;
}
