import React, { useState } from 'react';
import Dashboard from './Dashboard';
import { API_URL } from '@/lib/api';

const API_BASE = `${API_URL}/api`;

export default function DashboardAccess() {
  const [authorized, setAuthorized] = useState(false);
  const [loading, setLoading] = useState(false);
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('admin');
  const [error, setError] = useState('');

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await fetch(`${API_BASE}/admin/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setAuthorized(true);
      } else {
        setError(data.error || 'Credenciales inválidas');
      }
    } catch (err) {
      setError('Error de conexión');
    } finally {
      setLoading(false);
    }
  };

  if (authorized) return <Dashboard />;

  return (
    <div className="pt-24 min-h-screen flex items-start justify-center bg-gray-50">
      <div className="w-full max-w-md p-6 bg-white rounded shadow">
        <h2 className="text-xl font-semibold mb-4">Acceso al Dashboard</h2>
        <form onSubmit={submit}>
          <label className="block text-sm font-medium text-gray-700">Usuario</label>
          <input
            type="text"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            className="mt-1 block w-full px-3 py-2 border rounded"
            placeholder="Usuario"
          />

          <label className="block text-sm font-medium text-gray-700 mt-3">Contraseña</label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="mt-1 block w-full px-3 py-2 border rounded"
            placeholder="Introduce la contraseña"
          />
          {error && <div className="mt-2 text-sm text-red-600">{error}</div>}
          <div className="mt-4 flex justify-end">
            <button
              type="submit"
              className="px-4 py-2 bg-emerald-600 text-white rounded hover:bg-emerald-700"
              disabled={loading}
            >
              {loading ? 'Verificando...' : 'Acceder'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
