'use client';

import { useCallback, useEffect, useState } from 'react';
import { UserPlus, Users, Shield, UserCheck, UserX } from 'lucide-react';
import { toast } from 'sonner';

interface Empleado {
  id: number;
  nombre: string;
  email: string;
  rol: 'admin' | 'cajero';
  activo: number;
  createdAt: string;
}

export function UsuariosManager({ currentUserId }: { currentUserId: number }) {
  const [usuarios, setUsuarios] = useState<Empleado[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [nombre, setNombre] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rol, setRol] = useState<'cajero' | 'admin'>('cajero');

  const fetchUsuarios = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/usuarios');
      if (!res.ok) throw new Error('Error al cargar empleados');
      const data = await res.json();
      setUsuarios(data.usuarios ?? []);
    } catch {
      toast.error('No se pudo cargar la lista de empleados.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      if (active) await fetchUsuarios();
    })();
    return () => {
      active = false;
    };
  }, [fetchUsuarios]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch('/api/usuarios', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nombre, email, password, rol }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error?.message || 'No se pudo registrar el empleado.');
        return;
      }
      toast.success(`Empleado ${data.usuario.nombre} registrado.`);
      setNombre('');
      setEmail('');
      setPassword('');
      setRol('cajero');
      await fetchUsuarios();
    } catch {
      toast.error('Error de red al registrar empleado.');
    } finally {
      setSubmitting(false);
    }
  }

  async function toggleActivo(u: Empleado) {
    const nextActivo = u.activo === 1 ? 0 : 1;
    try {
      const res = await fetch(`/api/usuarios/${u.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ activo: nextActivo }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error?.message || 'No se pudo actualizar el estado.');
        return;
      }
      toast.success(nextActivo === 1 ? 'Empleado reactivado.' : 'Empleado desactivado.');
      await fetchUsuarios();
    } catch {
      toast.error('Error de red al actualizar empleado.');
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-bold text-[#3E2723]">
          <Users className="h-6 w-6 text-[#B71C1C]" />
          Gestión de Empleados
        </h1>
        <p className="text-sm text-[#5D4037]">
          Registra cajeros o administradores y controla su acceso al sistema.
        </p>
      </div>

      <form
        onSubmit={handleCreate}
        className="grid grid-cols-1 gap-3 rounded-xl border border-[#E0D6CC] bg-white p-5 sm:grid-cols-2 lg:grid-cols-5"
      >
        <input
          type="text"
          required
          minLength={2}
          placeholder="Nombre completo"
          value={nombre}
          onChange={(e) => setNombre(e.target.value)}
          className="rounded-lg border border-[#D7CCC8] px-3 py-2 text-sm"
        />
        <input
          type="email"
          required
          placeholder="correo@rosinelda.test"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="rounded-lg border border-[#D7CCC8] px-3 py-2 text-sm"
        />
        <input
          type="password"
          required
          minLength={8}
          placeholder="Contraseña (mín. 8)"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="rounded-lg border border-[#D7CCC8] px-3 py-2 text-sm"
        />
        <select
          aria-label="Rol del empleado"
          value={rol}
          onChange={(e) => setRol(e.target.value as 'cajero' | 'admin')}
          className="rounded-lg border border-[#D7CCC8] px-3 py-2 text-sm"
        >
          <option value="cajero">Cajero</option>
          <option value="admin">Administrador</option>
        </select>
        <button
          type="submit"
          disabled={submitting}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#B71C1C] px-4 py-2 text-sm font-semibold text-white hover:bg-[#8E0000] disabled:opacity-50"
        >
          <UserPlus className="h-4 w-4" />
          {submitting ? 'Guardando...' : 'Registrar'}
        </button>
      </form>

      <div className="overflow-x-auto rounded-xl border border-[#E0D6CC] bg-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-[#E0D6CC] bg-[#FFF8E1] text-xs uppercase text-[#5D4037]">
            <tr>
              <th className="px-4 py-3">Nombre</th>
              <th className="px-4 py-3">Correo</th>
              <th className="px-4 py-3">Rol</th>
              <th className="px-4 py-3">Estado</th>
              <th className="px-4 py-3 text-right">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EFEBE9]">
            {loading ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-[#8D6E63]">
                  Cargando empleados...
                </td>
              </tr>
            ) : (
              usuarios.map((u) => (
                <tr key={u.id} className="hover:bg-[#FFFDF7]">
                  <td className="px-4 py-3 font-medium text-[#3E2723]">{u.nombre}</td>
                  <td className="px-4 py-3 text-[#5D4037]">{u.email}</td>
                  <td className="px-4 py-3">
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#EFEBE9] px-2.5 py-0.5 text-xs font-semibold text-[#3E2723]">
                      {u.rol === 'admin' && <Shield className="h-3 w-3 text-[#B71C1C]" />}
                      {u.rol}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    {u.activo === 1 ? (
                      <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-800">
                        Activo
                      </span>
                    ) : (
                      <span className="rounded-full bg-rose-100 px-2.5 py-0.5 text-xs font-semibold text-rose-800">
                        Inactivo
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right">
                    {u.id !== currentUserId && (
                      <button
                        type="button"
                        onClick={() => void toggleActivo(u)}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#D7CCC8] px-3 py-1 text-xs font-medium text-[#3E2723] hover:bg-[#FFF8E1]"
                      >
                        {u.activo === 1 ? (
                          <>
                            <UserX className="h-3.5 w-3.5 text-rose-600" /> Desactivar
                          </>
                        ) : (
                          <>
                            <UserCheck className="h-3.5 w-3.5 text-emerald-600" /> Reactivar
                          </>
                        )}
                      </button>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
