import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  BarChart, Bar, PieChart, Pie, Cell, LineChart, Line,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer
} from 'recharts';
import {
  FileText, Download, Filter, BarChart2, Users,
  Eye, ChevronLeft, ChevronRight, Search, X
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useToast } from '@/components/ui/use-toast';
import { API_URL } from '@/lib/api';

const COLORS = ['#059669', '#10b981', '#34d399', '#6ee7b7', '#0891b2', '#06b6d4', '#8b5cf6', '#f59e0b', '#ef4444', '#f97316'];
const POR_PAGINA = 10;

const ReportesUnificado = ({ token }) => {
  const [fechaInicio, setFechaInicio] = useState('');
  const [fechaFin, setFechaFin] = useState('');
  const [filtroGenero, setFiltroGenero] = useState('');
  const [filtroEstrato, setFiltroEstrato] = useState('');
  const [filtroProfesion, setFiltroProfesion] = useState('');
  const [datos, setDatos] = useState(null);
  const [loading, setLoading] = useState(false);
  const [vistaActiva, setVistaActiva] = useState('estadisticas');
  const [pagina, setPagina] = useState(1);
  const [busqueda, setBusqueda] = useState('');
  const [detalle, setDetalle] = useState(null);
  const { toast } = useToast();

  const generarReporte = async () => {
    if (!fechaInicio || !fechaFin) {
      toast({ title: 'Selecciona un rango', description: 'Indica fecha de inicio y fin.', variant: 'destructive' });
      return;
    }
    setLoading(true);
    try {
      const res = await fetch(`${API_URL}/api/reportes/estadisticas-rango`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          fecha_inicio: fechaInicio,
          fecha_fin: fechaFin,
          genero: filtroGenero || undefined,
          estrato: filtroEstrato || undefined,
          profesion: filtroProfesion || undefined,
        }),
      });
      const data = await res.json();
      setDatos(data);
      setPagina(1);
      setBusqueda('');
      toast({ title: 'Reporte generado', description: `${data.total} registros encontrados.` });
    } catch {
      toast({ title: 'Error', description: 'No se pudo generar el reporte.', variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  const descargarCSV = () => {
    if (!datos?.pacientes?.length) return;
    const headers = Object.keys(datos.pacientes[0]);
    const csv = [
      headers.join(','),
      ...datos.pacientes.map(row => headers.map(h => `"${row[h] ?? ''}"`).join(','))
    ].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `reporte_${fechaInicio}_${fechaFin}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  // Datos para gráficas
  const generoData = datos ? Object.entries(datos.distribucion_genero || {}).map(([name, value]) => ({ name, value })) : [];
  const estratoData = datos ? Object.entries(datos.distribucion_estrato || {}).map(([name, value]) => ({ name: `Estrato ${name}`, value })) : [];
  const profesionData = datos ? Object.entries(datos.distribucion_profesion || {}).map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value).slice(0, 8) : [];
  const edadData = datos ? Object.entries(datos.distribucion_edad || {}).map(([name, value]) => ({ name, value })).filter(d => d.value > 0) : [];
  const registrosData = (datos?.registros_por_dia || []).map(r => ({
    fecha: new Date(r.date).toLocaleDateString('es-CO', { day: '2-digit', month: 'short' }),
    pacientes: r.count,
  }));

  // Paginación pacientes
  const pacientesFiltrados = (datos?.pacientes || []).filter(p =>
    [p.nombreCompleto, p.email, p.profesion, p.telefono]
      .some(v => v?.toLowerCase().includes(busqueda.toLowerCase()))
  );
  const totalPaginas = Math.ceil(pacientesFiltrados.length / POR_PAGINA);
  const paginados = pacientesFiltrados.slice((pagina - 1) * POR_PAGINA, pagina * POR_PAGINA);

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">

      {/* ── Selector de rango y filtros ── */}
      <Card className="border-emerald-200">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Filter className="h-5 w-5 text-emerald-600" />
            Generar Reporte
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            <div>
              <label className="text-xs font-medium text-gray-600 mb-1 block">Fecha inicio *</label>
              <input type="date" value={fechaInicio} onChange={e => setFechaInicio(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500" />
            </div>
            <div>
              <label className="text-xs font-medium text-gray-600 mb-1 block">Fecha fin *</label>
              <input type="date" value={fechaFin} onChange={e => setFechaFin(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500" />
            </div>
            <div>
              <label className="text-xs font-medium text-gray-600 mb-1 block">Género</label>
              <select value={filtroGenero} onChange={e => setFiltroGenero(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500">
                <option value="">Todos</option>
                <option value="hombre">Hombre</option>
                <option value="mujer">Mujer</option>
                <option value="otro">Otro</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-medium text-gray-600 mb-1 block">Estrato</label>
              <select value={filtroEstrato} onChange={e => setFiltroEstrato(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500">
                <option value="">Todos</option>
                {[1, 2, 3, 4, 5, 6].map(n => <option key={n} value={String(n)}>Estrato {n}</option>)}
              </select>
            </div>
            <div>
              <label className="text-xs font-medium text-gray-600 mb-1 block">Profesión</label>
              <select value={filtroProfesion} onChange={e => setFiltroProfesion(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500">
                <option value="">Todas</option>
                {['medico', 'estudiante', 'ingeniero', 'abogado', 'psicologo', 'enfermero', 'docente', 'administrador', 'contador', 'otro']
                  .map(p => <option key={p} value={p}>{p.charAt(0).toUpperCase() + p.slice(1)}</option>)}
              </select>
            </div>
          </div>
          <div className="flex gap-3">
            <Button onClick={generarReporte} disabled={loading}
              className="bg-emerald-600 hover:bg-emerald-700 flex-1 md:flex-none">
              {loading ? 'Generando…' : 'Generar Reporte'}
            </Button>
            {datos && (
              <Button onClick={descargarCSV} variant="outline" className="border-blue-300 text-blue-700 flex items-center gap-2">
                <Download className="h-4 w-4" /> Descargar CSV
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {/* ── Resultados ── */}
      {datos && (
        <>
          {/* Resumen rápido */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <Card className="border-emerald-200 bg-emerald-50">
              <CardContent className="pt-4 pb-3">
                <p className="text-xs font-medium text-emerald-700">Total pacientes</p>
                <p className="text-2xl font-bold text-emerald-600 mt-1">{datos.total}</p>
              </CardContent>
            </Card>
            <Card className="border-cyan-200 bg-cyan-50">
              <CardContent className="pt-4 pb-3">
                <p className="text-xs font-medium text-cyan-700">Géneros</p>
                <p className="text-2xl font-bold text-cyan-600 mt-1">{generoData.length}</p>
              </CardContent>
            </Card>
            <Card className="border-yellow-200 bg-yellow-50">
              <CardContent className="pt-4 pb-3">
                <p className="text-xs font-medium text-yellow-700">Estratos</p>
                <p className="text-2xl font-bold text-yellow-600 mt-1">{estratoData.length}</p>
              </CardContent>
            </Card>
            <Card className="border-blue-200 bg-blue-50">
              <CardContent className="pt-4 pb-3">
                <p className="text-xs font-medium text-blue-700">Profesiones</p>
                <p className="text-2xl font-bold text-blue-600 mt-1">{Object.keys(datos.distribucion_profesion || {}).length}</p>
              </CardContent>
            </Card>
          </div>

          {/* Sub-tabs: Estadística general / Pacientes individuales */}
          <Tabs value={vistaActiva} onValueChange={setVistaActiva}>
            <TabsList className="bg-emerald-100">
              <TabsTrigger value="estadisticas" className="data-[state=active]:bg-emerald-600 data-[state=active]:text-white flex items-center gap-1.5">
                <BarChart2 className="h-3.5 w-3.5" /> Estadística General
              </TabsTrigger>
              <TabsTrigger value="pacientes" className="data-[state=active]:bg-emerald-600 data-[state=active]:text-white flex items-center gap-1.5">
                <Users className="h-3.5 w-3.5" /> Pacientes Individuales
              </TabsTrigger>
            </TabsList>

            {/* ── Sub-tab: Estadística General ── */}
            <TabsContent value="estadisticas" className="space-y-4 mt-4">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {/* Género — Pie */}
                {generoData.length > 0 && (
                  <Card className="border-emerald-200">
                    <CardHeader><CardTitle className="text-sm font-medium text-gray-700">Distribución por Género</CardTitle></CardHeader>
                    <CardContent>
                      <ResponsiveContainer width="100%" height={220}>
                        <PieChart>
                          <Pie data={generoData} dataKey="value" nameKey="name" cx="50%" cy="50%"
                            outerRadius={80} label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}>
                            {generoData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                          </Pie>
                          <Tooltip />
                        </PieChart>
                      </ResponsiveContainer>
                    </CardContent>
                  </Card>
                )}

                {/* Estrato — Bar */}
                {estratoData.length > 0 && (
                  <Card className="border-emerald-200">
                    <CardHeader><CardTitle className="text-sm font-medium text-gray-700">Pacientes por Estrato</CardTitle></CardHeader>
                    <CardContent>
                      <ResponsiveContainer width="100%" height={220}>
                        <BarChart data={estratoData} margin={{ top: 5, right: 10, left: -20, bottom: 5 }}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#f0fdf4" />
                          <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                          <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
                          <Tooltip />
                          <Bar dataKey="value" name="Pacientes" radius={[4, 4, 0, 0]}>
                            {estratoData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                          </Bar>
                        </BarChart>
                      </ResponsiveContainer>
                    </CardContent>
                  </Card>
                )}

                {/* Profesión — Horizontal bar */}
                {profesionData.length > 0 && (
                  <Card className="border-emerald-200">
                    <CardHeader><CardTitle className="text-sm font-medium text-gray-700">Top Profesiones</CardTitle></CardHeader>
                    <CardContent>
                      <ResponsiveContainer width="100%" height={220}>
                        <BarChart data={profesionData} layout="vertical" margin={{ top: 5, right: 10, left: 40, bottom: 5 }}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#f0fdf4" />
                          <XAxis type="number" tick={{ fontSize: 11 }} allowDecimals={false} />
                          <YAxis type="category" dataKey="name" tick={{ fontSize: 11 }} width={80} />
                          <Tooltip />
                          <Bar dataKey="value" name="Pacientes" fill="#059669" radius={[0, 4, 4, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </CardContent>
                  </Card>
                )}

                {/* Edad — Bar */}
                {edadData.length > 0 && (
                  <Card className="border-emerald-200">
                    <CardHeader><CardTitle className="text-sm font-medium text-gray-700">Distribución por Edad</CardTitle></CardHeader>
                    <CardContent>
                      <ResponsiveContainer width="100%" height={220}>
                        <BarChart data={edadData} margin={{ top: 5, right: 10, left: -20, bottom: 5 }}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#f0fdf4" />
                          <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                          <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
                          <Tooltip />
                          <Bar dataKey="value" name="Pacientes" radius={[4, 4, 0, 0]}>
                            {edadData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                          </Bar>
                        </BarChart>
                      </ResponsiveContainer>
                    </CardContent>
                  </Card>
                )}

                {/* Registros por día — Line (ocupa ancho completo) */}
                {registrosData.length > 0 && (
                  <Card className="border-emerald-200 lg:col-span-2">
                    <CardHeader><CardTitle className="text-sm font-medium text-gray-700">Registros por Día</CardTitle></CardHeader>
                    <CardContent>
                      <ResponsiveContainer width="100%" height={220}>
                        <LineChart data={registrosData} margin={{ top: 5, right: 10, left: -20, bottom: 5 }}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#f0fdf4" />
                          <XAxis dataKey="fecha" tick={{ fontSize: 10 }} interval="preserveStartEnd" />
                          <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
                          <Tooltip />
                          <Line type="monotone" dataKey="pacientes" stroke="#059669" strokeWidth={2} dot={{ r: 3 }} />
                        </LineChart>
                      </ResponsiveContainer>
                    </CardContent>
                  </Card>
                )}
              </div>
            </TabsContent>

            {/* ── Sub-tab: Pacientes individuales ── */}
            <TabsContent value="pacientes" className="mt-4">
              {/* Detalle modal */}
              {detalle && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
                  <Card className="w-full max-w-lg border-emerald-200 shadow-2xl">
                    <CardHeader className="flex flex-row items-center justify-between bg-emerald-600 text-white rounded-t-lg py-3 px-4">
                      <CardTitle className="text-base">{detalle.nombreCompleto}</CardTitle>
                      <button onClick={() => setDetalle(null)} className="hover:opacity-70"><X className="h-5 w-5" /></button>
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
                    </CardContent>
                  </Card>
                </div>
              )}

              <Card className="border-emerald-200">
                <CardHeader className="flex flex-row items-center justify-between flex-wrap gap-3">
                  <CardTitle className="text-sm font-medium flex items-center gap-2">
                    <Users className="h-4 w-4 text-emerald-600" />
                    Pacientes ({pacientesFiltrados.length})
                  </CardTitle>
                  <div className="relative">
                    <Search className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
                    <input type="text" placeholder="Buscar…" value={busqueda}
                      onChange={e => { setBusqueda(e.target.value); setPagina(1); }}
                      className="pl-9 pr-4 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 w-52"
                    />
                  </div>
                </CardHeader>
                <CardContent className="p-0">
                  {paginados.length === 0 ? (
                    <p className="text-center text-gray-400 py-8 text-sm">No se encontraron pacientes.</p>
                  ) : (
                    <>
                      <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                          <thead>
                            <tr className="border-b border-emerald-200 bg-emerald-50">
                              <th className="text-left p-3 font-semibold text-emerald-800">#</th>
                              <th className="text-left p-3 font-semibold text-emerald-800">Nombre</th>
                              <th className="text-left p-3 font-semibold text-emerald-800 hidden md:table-cell">Email</th>
                              <th className="text-left p-3 font-semibold text-emerald-800 hidden lg:table-cell">Edad</th>
                              <th className="text-left p-3 font-semibold text-emerald-800 hidden lg:table-cell">Profesión</th>
                              <th className="text-left p-3 font-semibold text-emerald-800 hidden lg:table-cell">Registro</th>
                              <th className="text-left p-3 font-semibold text-emerald-800">Ver</th>
                            </tr>
                          </thead>
                          <tbody>
                            {paginados.map((p, idx) => (
                              <tr key={`${p.id}-${idx}`} className="border-b hover:bg-emerald-50 transition">
                                <td className="p-3 text-gray-400 text-xs">{(pagina - 1) * POR_PAGINA + idx + 1}</td>
                                <td className="p-3 font-medium text-gray-800">{p.nombreCompleto}</td>
                                <td className="p-3 text-gray-600 hidden md:table-cell">{p.email}</td>
                                <td className="p-3 text-gray-600 hidden lg:table-cell">{p.edad || '—'}</td>
                                <td className="p-3 text-gray-600 hidden lg:table-cell capitalize">{p.profesion || '—'}</td>
                                <td className="p-3 text-gray-500 hidden lg:table-cell text-xs">
                                  {p.fecha_registro ? new Date(p.fecha_registro).toLocaleDateString('es-CO') : '—'}
                                </td>
                                <td className="p-3">
                                  <button onClick={() => setDetalle(p)}
                                    className="p-1.5 rounded-lg text-blue-500 hover:bg-blue-50 transition" title="Ver detalle">
                                    <Eye className="h-4 w-4" />
                                  </button>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>

                      {totalPaginas > 1 && (
                        <div className="flex items-center justify-between px-4 py-3 border-t border-gray-100">
                          <p className="text-xs text-gray-500">
                            {(pagina - 1) * POR_PAGINA + 1}–{Math.min(pagina * POR_PAGINA, pacientesFiltrados.length)} de {pacientesFiltrados.length}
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
            </TabsContent>
          </Tabs>
        </>
      )}
    </motion.div>
  );
};

export default ReportesUnificado;
