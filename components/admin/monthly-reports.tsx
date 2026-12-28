"use client";

import { useMemo, useState } from "react";
import { Order } from "@/types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { BarChart3, Calendar, DollarSign, TrendingUp, ShoppingBag } from "lucide-react";

const MONTH_NAMES = [
    "Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio",
    "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"
];

function getArgentinaDateParts(isoString: string) {
    const date = new Date(isoString);
    if (isNaN(date.getTime())) return null;
    const formatter = new Intl.DateTimeFormat("en-CA", {
        timeZone: "America/Argentina/Buenos_Aires",
        year: "numeric",
        month: "2-digit",
        day: "2-digit"
    });
    const parts = formatter.formatToParts(date);
    const year = parseInt(parts.find(p => p.type === "year")?.value || "0", 10);
    const month = parseInt(parts.find(p => p.type === "month")?.value || "0", 10) - 1; // 0-11
    const day = parseInt(parts.find(p => p.type === "day")?.value || "0", 10);
    return { year, month, day };
}

export function MonthlyReports({ orders }: { orders: Order[] }) {
    const nowParts = getArgentinaDateParts(new Date().toISOString()) || { year: 2026, month: 11, day: 27 };

    const validOrders = useMemo(
        () => orders.filter(o => o.status !== "CANCELLED"),
        [orders]
    );

    const availableYears = useMemo(() => {
        const yearSet = new Set<number>();
        const startYear = Math.min(2026, nowParts.year);
        const endYear = nowParts.year + 10;
        for (let y = startYear; y <= endYear; y++) {
            yearSet.add(y);
        }
        for (const o of validOrders) {
            const p = getArgentinaDateParts(o.createdAt);
            if (p && p.year > 2000) yearSet.add(p.year);
        }
        return Array.from(yearSet).sort((a, b) => b - a);
    }, [validOrders, nowParts.year]);

    const [selectedYear, setSelectedYear] = useState<number>(nowParts.year);

    const monthlyData = useMemo(() => {
        const months = MONTH_NAMES.map((name, idx) => ({
            monthIndex: idx,
            name,
            salesCount: 0,
            totalSales: 0,
            totalProfit: 0
        }));

        for (const o of validOrders) {
            const p = getArgentinaDateParts(o.createdAt);
            if (!p || p.year !== selectedYear) continue;
            months[p.month].salesCount += 1;
            months[p.month].totalSales += o.total || 0;
            months[p.month].totalProfit += o.profit || 0;
        }

        return months;
    }, [validOrders, selectedYear]);

    const annualSales = monthlyData.reduce((acc, m) => acc + m.totalSales, 0);
    const annualProfit = monthlyData.reduce((acc, m) => acc + m.totalProfit, 0);
    const annualCount = monthlyData.reduce((acc, m) => acc + m.salesCount, 0);
    const annualMargin = annualSales > 0 ? (annualProfit / annualSales) * 100 : 0;

    return (
        <div className="space-y-6">
            {/* Year Selector */}
            <div className="flex flex-wrap items-center justify-between gap-4 bg-white p-4 rounded-3xl shadow-md border border-zinc-100">
                <div className="flex items-center gap-2 text-xs font-black uppercase tracking-widest text-[#122241]">
                    <Calendar className="h-4 w-4 text-[#facc15]" />
                    <span>Año Seleccionado</span>
                </div>
                <div className="flex items-center gap-3">
                    <select
                        value={selectedYear}
                        onChange={(e) => setSelectedYear(parseInt(e.target.value, 10))}
                        className="h-10 min-w-[140px] px-4 rounded-2xl bg-[#122241] text-[#facc15] font-black text-sm border-none shadow-md focus:outline-none focus:ring-2 focus:ring-[#facc15] cursor-pointer"
                        aria-label="Seleccionar año"
                    >
                        {availableYears.map((year) => (
                            <option key={year} value={year} className="bg-white text-[#122241] font-bold">
                                {year} {year === nowParts.year ? "(Actual)" : ""}
                            </option>
                        ))}
                    </select>
                </div>
            </div>

            {/* Annual Summary Cards */}
            <div className="grid gap-6 md:grid-cols-3">
                <Card className="rounded-[2rem] border-none shadow-xl bg-[#122241] text-white">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-[10px] font-black uppercase tracking-[0.2em] text-[#facc15]">
                            Total Vendido {selectedYear}
                        </CardTitle>
                        <DollarSign className="h-4 w-4 text-[#facc15]" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-3xl font-black">${Math.round(annualSales).toLocaleString("es-AR")}</div>
                        <p className="text-[10px] text-zinc-300 font-bold uppercase tracking-widest mt-1">
                            Ingresos brutos anuales
                        </p>
                    </CardContent>
                </Card>

                <Card className="rounded-[2rem] border-none shadow-xl bg-white">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-[10px] font-black uppercase tracking-[0.2em] text-[#122241]">
                            Ganancia Neta {selectedYear}
                        </CardTitle>
                        <TrendingUp className="h-4 w-4 text-green-600" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-3xl font-black text-green-600">
                            ${Math.round(annualProfit).toLocaleString("es-AR")}
                        </div>
                        <p className="text-[10px] text-zinc-400 font-bold uppercase tracking-widest mt-1">
                            Margen promedio: {annualMargin.toFixed(1)}%
                        </p>
                    </CardContent>
                </Card>

                <Card className="rounded-[2rem] border-none shadow-xl bg-white">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-[10px] font-black uppercase tracking-[0.2em] text-[#122241]">
                            Ventas Registradas
                        </CardTitle>
                        <ShoppingBag className="h-4 w-4 text-[#122241]" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-3xl font-black text-[#122241]">{annualCount}</div>
                        <p className="text-[10px] text-zinc-400 font-bold uppercase tracking-widest mt-1">
                            Operaciones no canceladas
                        </p>
                    </CardContent>
                </Card>
            </div>

            {/* Monthly Breakdown Table */}
            <Card className="rounded-3xl border-zinc-200 shadow-xl bg-white overflow-hidden">
                <CardHeader className="bg-zinc-50/50 border-b border-zinc-100 p-6">
                    <CardTitle className="text-lg font-black text-[#122241] uppercase tracking-tight flex items-center gap-2">
                        <BarChart3 className="h-5 w-5 text-[#facc15]" />
                        Resumen Mensual — {selectedYear}
                    </CardTitle>
                </CardHeader>
                <CardContent className="p-0 overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                        <thead className="bg-zinc-50 border-b border-zinc-100">
                            <tr>
                                <th className="px-6 py-4 text-[10px] font-black uppercase tracking-[0.2em] text-[#122241]">Mes</th>
                                <th className="px-6 py-4 text-[10px] font-black uppercase tracking-[0.2em] text-[#122241] text-center">Ventas</th>
                                <th className="px-6 py-4 text-[10px] font-black uppercase tracking-[0.2em] text-[#122241] text-right">Total Ingresado</th>
                                <th className="px-6 py-4 text-[10px] font-black uppercase tracking-[0.2em] text-[#122241] text-right">Ganancia Neta</th>
                                <th className="px-6 py-4 text-[10px] font-black uppercase tracking-[0.2em] text-[#122241] text-right">Margen</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-zinc-100">
                            {monthlyData.map((m) => {
                                const isCurrent = selectedYear === nowParts.year && m.monthIndex === nowParts.month;
                                const margin = m.totalSales > 0 ? (m.totalProfit / m.totalSales) * 100 : 0;
                                const isEmpty = m.salesCount === 0;

                                return (
                                    <tr
                                        key={m.monthIndex}
                                        className={`transition-colors ${
                                            isCurrent ? "bg-[#facc15]/10" : "hover:bg-zinc-50"
                                        } ${isEmpty ? "opacity-50" : ""}`}
                                    >
                                        <td className="px-6 py-4 font-black text-sm text-[#122241] flex items-center gap-2">
                                            <span>{m.name}</span>
                                            {isCurrent && (
                                                <span className="text-[9px] font-black uppercase tracking-wider bg-[#122241] text-[#facc15] px-2 py-0.5 rounded-full">
                                                    Actual
                                                </span>
                                            )}
                                        </td>
                                        <td className="px-6 py-4 text-center font-bold text-sm text-zinc-600">
                                            {m.salesCount}
                                        </td>
                                        <td className="px-6 py-4 text-right font-black text-sm text-[#122241]">
                                            ${Math.round(m.totalSales).toLocaleString("es-AR")}
                                        </td>
                                        <td className={`px-6 py-4 text-right font-black text-sm ${m.totalProfit >= 0 ? "text-green-600" : "text-red-500"}`}>
                                            ${Math.round(m.totalProfit).toLocaleString("es-AR")}
                                        </td>
                                        <td className="px-6 py-4 text-right text-xs font-bold text-zinc-500">
                                            {m.totalSales > 0 ? `${margin.toFixed(1)}%` : "—"}
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                        <tfoot className="bg-[#122241] text-white">
                            <tr>
                                <td className="px-6 py-4 font-black text-xs uppercase tracking-widest text-[#facc15]">
                                    Total {selectedYear}
                                </td>
                                <td className="px-6 py-4 text-center font-black text-sm">
                                    {annualCount}
                                </td>
                                <td className="px-6 py-4 text-right font-black text-sm text-[#facc15]">
                                    ${Math.round(annualSales).toLocaleString("es-AR")}
                                </td>
                                <td className="px-6 py-4 text-right font-black text-sm text-green-400">
                                    ${Math.round(annualProfit).toLocaleString("es-AR")}
                                </td>
                                <td className="px-6 py-4 text-right font-black text-xs text-zinc-300">
                                    {annualSales > 0 ? `${annualMargin.toFixed(1)}%` : "—"}
                                </td>
                            </tr>
                        </tfoot>
                    </table>
                </CardContent>
            </Card>
        </div>
    );
}
