import React, { useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { motion } from 'framer-motion';
import { BarChart, Bar, LineChart, Line, PieChart, Pie, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, Cell } from 'recharts';
import { format, subDays } from 'date-fns';
import { es } from 'date-fns/locale';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Skeleton } from '@/components/ui/skeleton';
import { Calendar as CalendarIcon, Download, Users, TrendingUp } from 'lucide-react';
import { useDashboardData } from '@/hooks/useDashboardData';
import { API_URL } from '@/lib/api';

const API_BASE_URL = `${API_URL}/api`;

const COLORS = ['#059669', '#10b981', '#34d399', '#6ee7b7', '#a7f3d0'];

const Dashboard = () => {
  const [dateRange, setDateRange] = useState({
    from: subDays(new Date(), 29),
    to: new Date(),
  });

  const { kpi, distribucion, demografia, loading } = useDashboardData(dateRange);
  const [showTable, setShowTable] = useState({ distribucion: false, genero: false, estrato: false, profesion: false, edad: false });

  const handleDownload = () => {
    if (!dateRange.from || !dateRange.to) return;
    const startDate = format(dateRange.from, 'yyyy-MM-dd');
    const endDate = format(dateRange.to, 'yyyy-MM-dd');
    window.open(`${API_BASE_URL}/reporte/descargar?fecha_inicio=${startDate}&fecha_fin=${endDate}`, '_blank');
  };

  const formatDemografiaData = (data, keyName = '_id') => {
    if (!data) return [];
    return data.map(item => ({ name: item[keyName] || 'No especificado', value: item.count }));
  };

  const formatEdadData = (data) => {
    if (!data) return [];
    return data.map(item => ({
      name: item._id === 'Otro' ? 'Otro' : `${item._id} - ${item._id + (item._id === 65 ? '+' : (item._id === 25 || item._id === 35 || item._id === 45 || item._id === 55 ? 9 : 0))}`,
      value: item.count
    }));
  };

  const toggleTableView = (chartId) => {
    setShowTable(prev => ({ ...prev, [chartId]: !prev[chartId] }));
  };

  return (
    <>
      <Helmet>
        <title>Dashboard de Análisis - Dra. Sandra Torres</title>
        <meta name="description" content="Análisis de datos de pacientes." />
      </Helmet>

      <div className="pt-24 pb-12 px-4 md:px-8 bg-gray-50 min-h-screen">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="max-w-7xl mx-auto"
        >
          <div className="flex flex-col sm:flex-row justify-between items-center mb-8 gap-4">
            <h1 className="text-3xl font-bold text-gray-800">Dashboard de Análisis</h1>
            <div className="flex items-center gap-4">
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant={"outline"}
                    className="w-[300px] justify-start text-left font-normal"
                  >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {dateRange?.from ? (
                      dateRange.to ? (
                        <>
                          {format(dateRange.from, "LLL dd, y")} -{" "}
                          {format(dateRange.to, "LLL dd, y")}
                        </>
                      ) : (
                        format(dateRange.from, "LLL dd, y")
                      )
                    ) : (
                      <span>Selecciona un rango</span>
                    )}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="end">
                  <Calendar
                    initialFocus
                    mode="range"
                    defaultMonth={dateRange?.from}
                    selected={dateRange}
                    onSelect={setDateRange}
                    numberOfMonths={2}
                    locale={es}
                  />
                </PopoverContent>
              </Popover>
              <Button onClick={handleDownload} className="bg-emerald-600 hover:bg-emerald-700">
                <Download className="mr-2 h-4 w-4" />
                Exportar
              </Button>
            </div>
          </div>

          {/* KPIs */}
          {loading ? (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4 mb-8">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Total de Registros</CardTitle>
                  <Users className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <Skeleton className="h-8 w-24" />
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Promedio Diario</CardTitle>
                  <TrendingUp className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <Skeleton className="h-8 w-24" />
                </CardContent>
              </Card>
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4 mb-8">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Total de Registros</CardTitle>
                  <Users className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{kpi.total}</div>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Promedio Diario</CardTitle>
                  <TrendingUp className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{kpi.avgPerDay}</div>
                </CardContent>
              </Card>
            </div>
          )}

          {/* Gráficos */}
          <div className="grid gap-8 lg:grid-cols-2">
            <Card className="col-span-full">
              <CardHeader>
                <div className="flex justify-between items-center"> 
                  <CardTitle>Registros a lo Largo del Tiempo</CardTitle>
                  <Button variant="outline" size="sm" onClick={() => toggleTableView('distribucion')}>
                    {showTable.distribucion ? 'Ver Gráfico' : 'Ver Tabla'}
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="h-[350px]">
                {loading ? (
                  <Skeleton className="h-full w-full" />
                ) : showTable.distribucion ? (
                  <div className="h-full overflow-auto">
                    <table className="w-full text-sm text-left">
                      <caption className="sr-only">Tabla de datos de registros a lo largo del tiempo</caption>
                      <thead className="text-xs text-gray-700 uppercase bg-gray-100">
                        <tr>
                          <th scope="col" className="px-6 py-3">Fecha</th>
                          <th scope="col" className="px-6 py-3">Cantidad de Registros</th>
                        </tr>
                      </thead>
                      <tbody>
                        {distribucion.map((item, index) => (
                          <tr key={index} className="bg-white border-b">
                            <td className="px-6 py-4">{item.date}</td>
                            <td className="px-6 py-4">{item.count}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%" role="figure" aria-label="Gráfico de línea mostrando la cantidad de registros por día">
                    <LineChart data={distribucion}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="date" />
                      <YAxis />
                      <Tooltip contentStyle={{ backgroundColor: 'white', border: '1px solid #e2e8f0', borderRadius: '0.5rem' }} />
                      <Legend verticalAlign="top" />
                      <Line type="monotone" dataKey="count" name="Registros" stroke="#059669" strokeWidth={2} />
                    </LineChart>
                  </ResponsiveContainer>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <div className="flex justify-between items-center">
                  <CardTitle>Distribución por Género</CardTitle>
                   <Button variant="outline" size="sm" onClick={() => toggleTableView('genero')}>{showTable.genero ? 'Ver Gráfico' : 'Ver Tabla'}</Button>
                </div>
              </CardHeader>
              <CardContent className="h-[300px]">
                {loading ? (
                  <Skeleton className="h-full w-full" />
                ) : (
                  <ResponsiveContainer width="100%" height="100%" role="figure" aria-label="Gráfico de pastel mostrando la distribución de registros por género">
                    <PieChart>
                      <Pie data={formatDemografiaData(demografia?.genero)} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} label>
                        {formatDemografiaData(demografia?.genero).map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip />
                      <Legend />
                    </PieChart>
                  </ResponsiveContainer>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <div className="flex justify-between items-center">
                  <CardTitle>Distribución por Estrato</CardTitle>
                  <Button variant="outline" size="sm" onClick={() => toggleTableView('estrato')}>{showTable.estrato ? 'Ver Gráfico' : 'Ver Tabla'}</Button>
                </div>
              </CardHeader>
              <CardContent className="h-[300px]">
                {loading ? (
                  <Skeleton className="h-full w-full" />
                ) : (
                  <ResponsiveContainer width="100%" height="100%" role="figure" aria-label="Gráfico de pastel mostrando la distribución de registros por estrato socioeconómico">
                    <PieChart>
                      <Pie data={formatDemografiaData(demografia?.estrato)} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} label>
                        {formatDemografiaData(demografia?.estrato).map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip />
                      <Legend />
                    </PieChart>
                  </ResponsiveContainer>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <div className="flex justify-between items-center">
                  <CardTitle>Distribución por Profesión</CardTitle>
                  <Button variant="outline" size="sm" onClick={() => toggleTableView('profesion')}>{showTable.profesion ? 'Ver Gráfico' : 'Ver Tabla'}</Button>
                </div>
              </CardHeader>
              <CardContent className="h-[300px]">
                {loading ? (
                  <Skeleton className="h-full w-full" />
                ) : (
                  <ResponsiveContainer width="100%" height="100%" role="figure" aria-label="Gráfico de barras mostrando la distribución de registros por profesión">
                    <BarChart data={formatDemografiaData(demografia?.profesion)} layout="vertical">
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis type="number" allowDecimals={false} />
                      <YAxis type="category" dataKey="name" width={100} />
                      <Tooltip />
                      <Bar dataKey="value" name="Cantidad" fill="#10b981" />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <div className="flex justify-between items-center">
                  <CardTitle>Distribución por Edad</CardTitle>
                  <Button variant="outline" size="sm" onClick={() => toggleTableView('edad')}>{showTable.edad ? 'Ver Gráfico' : 'Ver Tabla'}</Button>
                </div>
              </CardHeader>
              <CardContent className="h-[300px]">
                {loading ? (
                  <Skeleton className="h-full w-full" />
                ) : (
                  <ResponsiveContainer width="100%" height="100%" role="figure" aria-label="Gráfico de barras mostrando la distribución de registros por rangos de edad">
                    <BarChart data={formatEdadData(demografia?.edad)}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="name" />
                      <YAxis allowDecimals={false} />
                      <Tooltip />
                      <Bar dataKey="value" name="Cantidad" fill="#34d399" />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </CardContent>
            </Card>
          </div>
        </motion.div>
      </div>
    </>
  );
};

export default Dashboard;