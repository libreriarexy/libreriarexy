import { db } from "@/lib/db";
import { UserApprovalButton } from "@/components/admin/user-approval-button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Users, AlertTriangle, CheckCircle2 } from "lucide-react";

export const dynamic = 'force-dynamic';

export default async function UsersPage() {
    const users = await db.getUsers();

    // Ordenar: pendientes primero, luego por fecha o nombre
    const pendingUsers = users.filter(u => !u.approved || u.role === 'PENDING');
    const sortedUsers = [...users].sort((a, b) => {
        const aPending = !a.approved || a.role === 'PENDING';
        const bPending = !b.approved || b.role === 'PENDING';
        if (aPending && !bPending) return -1;
        if (!aPending && bPending) return 1;
        return (b.createdAt || '').localeCompare(a.createdAt || '');
    });

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h2 className="text-3xl font-black text-[#122241] uppercase tracking-tighter">Usuarios</h2>
                    <p className="text-xs text-zinc-500 mt-0.5">Gestión de cuentas de clientes, aprobaciones y saldos.</p>
                </div>
            </div>

            {/* ALERTA DE USUARIOS PENDIENTES */}
            {pendingUsers.length > 0 ? (
                <div className="p-4 sm:p-5 rounded-2xl bg-amber-50 border-2 border-amber-300 flex items-center justify-between gap-4 shadow-md">
                    <div className="flex items-center gap-3">
                        <div className="h-10 w-10 rounded-xl bg-amber-500 text-white flex items-center justify-center font-black flex-shrink-0 shadow-sm">
                            <AlertTriangle className="h-6 w-6" />
                        </div>
                        <div>
                            <h4 className="font-black text-amber-950 text-sm uppercase tracking-tight">
                                ¡Atención! Hay {pendingUsers.length} usuario(s) esperando habilitación
                            </h4>
                            <p className="text-xs text-amber-900 mt-0.5">
                                Nuevos clientes registrados aguardan tu autorización para poder ver precios mayoristas y armar pedidos.
                            </p>
                        </div>
                    </div>
                    <span className="hidden sm:inline-block px-3 py-1 bg-amber-200/80 text-amber-950 font-black rounded-lg text-xs">
                        Prioridad Alta
                    </span>
                </div>
            ) : (
                <div className="p-3.5 rounded-2xl bg-green-50 border border-green-200/70 flex items-center gap-3 text-xs text-green-900">
                    <CheckCircle2 className="h-4 w-4 text-green-600 flex-shrink-0" />
                    <span>Todos los usuarios registrados se encuentran al día y habilitados.</span>
                </div>
            )}

            <Card className="rounded-3xl border-zinc-200 shadow-xl bg-white overflow-hidden">
                <CardHeader className="bg-zinc-50/50 border-b border-zinc-100 p-6">
                    <CardTitle className="text-lg font-black text-[#122241] uppercase tracking-tight flex items-center gap-2">
                        <Users className="h-5 w-5 text-[#facc15]" />
                        Listado de Clientes ({users.length})
                    </CardTitle>
                    <CardDescription className="text-xs text-zinc-500">
                        Los usuarios pendientes aparecen primero en la lista destacados en amarillo.
                    </CardDescription>
                </CardHeader>
                <CardContent className="p-0">
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm text-left">
                            <thead className="bg-zinc-50 border-b text-[10px] font-black uppercase tracking-wider text-zinc-500">
                                <tr>
                                    <th className="py-4 px-6">Nombre</th>
                                    <th className="py-4 px-6">Email</th>
                                    <th className="py-4 px-6">Teléfono / Dirección</th>
                                    <th className="py-4 px-6">Rol</th>
                                    <th className="py-4 px-6">Saldo</th>
                                    <th className="py-4 px-6">Estado</th>
                                    <th className="py-4 px-6 text-right">Acción</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-zinc-100">
                                {sortedUsers.map((user) => {
                                    const isPending = !user.approved || user.role === 'PENDING';
                                    return (
                                        <tr
                                            key={user.id}
                                            className={`transition-colors ${
                                                isPending
                                                    ? 'bg-amber-50/70 hover:bg-amber-100/60 font-semibold'
                                                    : 'hover:bg-zinc-50'
                                            }`}
                                        >
                                            <td className="py-4 px-6 font-bold text-[#122241]">
                                                {user.name}
                                                {isPending && (
                                                    <span className="ml-2 text-[9px] font-black uppercase px-2 py-0.5 rounded-full bg-red-500 text-white">
                                                        NUEVO
                                                    </span>
                                                )}
                                            </td>
                                            <td className="py-4 px-6 text-zinc-600 font-mono text-xs">{user.email}</td>
                                            <td className="py-4 px-6 text-zinc-500 text-xs">
                                                <div>{user.phone || "-"}</div>
                                                <div className="text-[11px] text-zinc-400">{user.address || ""}</div>
                                            </td>
                                            <td className="py-4 px-6">
                                                <span className="inline-flex items-center rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider border border-zinc-200 bg-zinc-100 text-zinc-700">
                                                    {user.role}
                                                </span>
                                            </td>
                                            <td className="py-4 px-6 font-mono font-bold text-[#122241]">
                                                ${(user.balance || 0).toLocaleString('es-AR')}
                                            </td>
                                            <td className="py-4 px-6">
                                                <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-black uppercase tracking-wider ${
                                                    user.approved
                                                        ? 'bg-green-100 text-green-700 border border-green-200'
                                                        : 'bg-amber-100 text-amber-800 border border-amber-300'
                                                }`}>
                                                    {user.approved ? 'Habilitado' : 'Aguardando Alta'}
                                                </span>
                                            </td>
                                            <td className="py-4 px-6 text-right">
                                                <UserApprovalButton user={user} />
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}
