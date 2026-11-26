import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Users, Search, ChevronLeft, ChevronRight, Eye, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { API_URL } from '@/lib/api';

const POR_PAGINA = 10;

const PacientesList = ({ token }) => {
  const [pacientes, setPacientes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busqueda, setBusqueda] = useState('');
  const [pagina, setPagina] = useState(1);
  const [detalle, setDetalle] = useState(null);

  useEffect(() => {
    const cargar = async () => {
      setLoading(true);
      try {
        const res = await fetch(`${API_URL}/api/pacientes`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        const data = await res.json();
        setPacientes(Array.isArray(data) ? data : data.data || []);
      } catch {
        // silencioso
      } finally {
        setLoading(false);
      }
    };
    cargar();
  }, [token]);

  const filtrados = pacientes.filter(p =>
    [p.nombreCompleto, p.email, p.profesion, p.telefono]
      .some(v => v?.toLowerCase().includes(busqueda.toLowerCase()))
  );

  const totalPaginas = Math.ceil(filtrados.length / POR_PAGINA);
  const paginados = filtrados.slice((pagina - 1) * POR_PAGINA, pagina * POR_PAGINA);

  const handleBusqueda = (v) => { setBusqueda(v); setPagina(1); };

  const abrirWhatsapp = (tel) => {
    const num = tel.replace(/\D/g, '');
    const full = num.startsWith('57') ? num : `57${num}`;
    window.open(`https://wa.me/${full}`, '_blank');
  };

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
      {/* Detalle modal */}
      {detalle && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
          <Card className="w-full max-w-lg border-emerald-200 shadow-2xl">
            <CardHeader className="flex flex-row items-center justify-between bg-emerald-600 text-white rounded-t-lg py-3 px-4">
              <CardTitle className="text-base">{detalle.nombreCompleto}</CardTitle>
              <button onClick={() => setDetalle(null)} className="hover:opacity-70">
                <X className="h-5 w-5" />
              </button>
            </CardHeader>
            <CardContent className="pt-4 grid grid-cols-2 gap-3 text-sm">
              {[
                ['Email', detalle.email],
                ['Teléfono', detalle.telefono],
                ['Edad', detalle.edad],
                ['Género', detalle.genero],
                ['Estrato', detalle.estrato],
                ['Profesión', detalle.profesion],
                detalle.profesion === 'estudiante' && ['Facultad', detalle.facultad],
                detalle.profesion === 'estudiante' && ['Semestre', detalle.semestre],
                ['Registro', detalle.fecha_registro ? new Date(detalle.fecha_registro).toLocaleDateString('es-CO') : ''],
              ].filter(Boolean).map(([label, val]) => (
                <div key={label}>
                  <p className="text-xs text-gray-400 font-medium">{label}</p>
                  <p className="text-gray-800">{val || '—'}</p>
                </div>
              ))}
              {detalle.motivoConsulta && (
                <div className="col-span-2">
                  <p className="text-xs text-gray-400 font-medium">Motivo de consulta</p>
                  <p className="text-gray-800">{detalle.motivoConsulta}</p>
                </div>
              )}
              {detalle.telefono && (
                <div className="col-span-2 pt-2">
                  <Button onClick={() => abrirWhatsapp(detalle.telefono)}
                    className="w-full bg-green-600 hover:bg-green-700 flex items-center gap-2">
                    <svg className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
                    </svg>
                    Contactar por WhatsApp
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      <Card className="border-emerald-200">
        <CardHeader className="flex flex-row items-center justify-between flex-wrap gap-3">
          <CardTitle className="flex items-center gap-2">
            <Users className="h-5 w-5 text-emerald-600" />
            Pacientes ({filtrados.length})
          </CardTitle>
          <div className="relative">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
            <input
              type="text"
              placeholder="Buscar por nombre, email…"
              value={busqueda}
              onChange={e => handleBusqueda(e.target.value)}
              className="pl-9 pr-4 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 w-56"
            />
          </div>
        </CardHeader>

        <CardContent className="p-0">
          {loading && <p className="text-center text-gray-400 py-8">Cargando pacientes…</p>}

          {!loading && filtrados.length === 0 && (
            <p className="text-center text-gray-400 py-8">No se encontraron pacientes.</p>
          )}

          {!loading && filtrados.length > 0 && (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-emerald-200 bg-emerald-50">
                      <th className="text-left p-3 font-semibold text-emerald-800">#</th>
                      <th className="text-left p-3 font-semibold text-emerald-800">Nombre</th>
                      <th className="text-left p-3 font-semibold text-emerald-800 hidden md:table-cell">Email</th>
                      <th className="text-left p-3 font-semibold text-emerald-800 hidden lg:table-cell">Profesión</th>
                      <th className="text-left p-3 font-semibold text-emerald-800 hidden lg:table-cell">Registro</th>
                      <th className="text-left p-3 font-semibold text-emerald-800">Acciones</th>
                    </tr>
                  </thead>
                  <tbody>
                    {paginados.map((p, idx) => (
                      <tr key={p.id} className="border-b hover:bg-emerald-50 transition">
                        <td className="p-3 text-gray-400 text-xs">{(pagina - 1) * POR_PAGINA + idx + 1}</td>
                        <td className="p-3 font-medium text-gray-800">{p.nombreCompleto}</td>
                        <td className="p-3 text-gray-600 hidden md:table-cell">{p.email}</td>
                        <td className="p-3 text-gray-600 hidden lg:table-cell capitalize">{p.profesion || '—'}</td>
                        <td className="p-3 text-gray-500 hidden lg:table-cell text-xs">
                          {p.fecha_registro ? new Date(p.fecha_registro).toLocaleDateString('es-CO') : '—'}
                        </td>
                        <td className="p-3">
                          <div className="flex items-center gap-2">
                            <button onClick={() => setDetalle(p)}
                              className="p-1.5 rounded-lg text-blue-500 hover:bg-blue-50 transition" title="Ver detalle">
                              <Eye className="h-4 w-4" />
                            </button>
                            {p.telefono && (
                              <button onClick={() => abrirWhatsapp(p.telefono)}
                                className="p-1.5 rounded-lg text-green-600 hover:bg-green-50 transition" title="WhatsApp">
                                <svg className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor">
                                  <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
                                </svg>
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Paginación */}
              {totalPaginas > 1 && (
                <div className="flex items-center justify-between px-4 py-3 border-t border-gray-100">
                  <p className="text-xs text-gray-500">
                    Mostrando {(pagina - 1) * POR_PAGINA + 1}–{Math.min(pagina * POR_PAGINA, filtrados.length)} de {filtrados.length}
                  </p>
                  <div className="flex items-center gap-1">
                    <Button variant="outline" size="sm" onClick={() => setPagina(p => p - 1)} disabled={pagina === 1}>
                      <ChevronLeft className="h-4 w-4" />
                    </Button>
                    {Array.from({ length: totalPaginas }, (_, i) => i + 1)
                      .filter(n => n === 1 || n === totalPaginas || Math.abs(n - pagina) <= 1)
                      .reduce((acc, n, i, arr) => {
                        if (i > 0 && n - arr[i - 1] > 1) acc.push('...');
                        acc.push(n);
                        return acc;
                      }, [])
                      .map((n, i) => n === '...' ? (
                        <span key={`d${i}`} className="px-2 text-gray-400 text-sm">…</span>
                      ) : (
                        <button key={n} onClick={() => setPagina(n)}
                          className={`w-8 h-8 rounded text-sm font-medium transition ${pagina === n ? 'bg-emerald-600 text-white' : 'text-gray-600 hover:bg-emerald-50'}`}>
                          {n}
                        </button>
                      ))
                    }
                    <Button variant="outline" size="sm" onClick={() => setPagina(p => p + 1)} disabled={pagina === totalPaginas}>
                      <ChevronRight className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>
    </motion.div>
  );
};

export default PacientesList;
