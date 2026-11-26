import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Users, TrendingUp, Calendar, FileText, LogOut, Mail,
  BarChart2, MessageCircle
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useToast } from '@/components/ui/use-toast';
import GmailInbox from '@/components/GmailInbox';
import CalendarSelector from '@/components/CalendarSelector';
import CitasManager from '@/components/CitasManager';
import PacientesList from '@/components/PacientesList';
import WhatsAppPanel from '@/components/WhatsAppPanel';
import ReportesUnificado from '@/components/ReportesUnificado';
import { API_URL } from '@/lib/api';


const AdminDashboard = () => {
  const [estadisticas, setEstadisticas] = useState(null);
  const [loading, setLoading] = useState(true);
  const [tabActivo, setTabActivo] = useState('citas');
  const navigate = useNavigate();
  const { toast } = useToast();

  const token = localStorage.getItem('admin_token');

  // Escuchar evento para abrir tab de WhatsApp desde CitasManager
  useEffect(() => {
    const handler = () => setTabActivo('whatsapp');
    window.addEventListener('open-whatsapp-tab', handler);
    return () => window.removeEventListener('open-whatsapp-tab', handler);
  }, []);

  useEffect(() => {
    if (!token) { navigate('/admin-login'); return; }
    cargarDatos();
  }, [token]);

  const cargarDatos = async () => {
    try {
      const res = await fetch(`${API_URL}/api/dashboard/estadisticas`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.status === 401) {
        localStorage.removeItem('admin_token');
        navigate('/admin-login');
        return;
      }
      const data = await res.json();
      setEstadisticas(data);
    } catch (error) {
      toast({ title: 'Error cargando datos', description: error.message, variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('admin_token');
    localStorage.removeItem('google_access_token');
    localStorage.removeItem('google_user');
    navigate('/admin-login');
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="text-emerald-600 text-lg">Cargando panel...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-green-50 to-cyan-50 pt-24 pb-12">
      <div className="max-w-7xl mx-auto px-4 md:px-8">
        {/* Header */}
        <div className="flex justify-between items-center mb-8 flex-wrap gap-3">
          <div>
            <h1 className="text-3xl font-bold text-gray-800">Panel Administrativo</h1>
            {localStorage.getItem('google_user') && (
              <p className="text-sm text-gray-500 mt-1">
                {JSON.parse(localStorage.getItem('google_user')).email}
              </p>
            )}
          </div>
          <Button onClick={handleLogout} variant="outline" className="border-red-300 text-red-600 hover:bg-red-50">
            <LogOut className="mr-2 h-4 w-4" />
            Cerrar Sesión
          </Button>
        </div>

        {/* KPIs */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
            <Card className="bg-gradient-to-br from-emerald-50 to-emerald-100 border-emerald-300">
              <CardHeader className="pb-2">
                <CardTitle className="text-xs font-medium text-emerald-800 flex items-center gap-2">
                  <Users className="h-4 w-4" />Pacientes Totales
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-emerald-600">{estadisticas?.total_pacientes ?? 0}</div>
                <p className="text-xs text-emerald-600 mt-1">+{estadisticas?.nuevos_pacientes_mes ?? 0} este mes</p>
              </CardContent>
            </Card>
          </motion.div>
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
            <Card className="bg-gradient-to-br from-cyan-50 to-cyan-100 border-cyan-300">
              <CardHeader className="pb-2">
                <CardTitle className="text-xs font-medium text-cyan-800 flex items-center gap-2">
                  <TrendingUp className="h-4 w-4" />Visitas Totales
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-cyan-600">{estadisticas?.total_visitas ?? 0}</div>
              </CardContent>
            </Card>
          </motion.div>
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
            <Card className="bg-gradient-to-br from-yellow-50 to-yellow-100 border-yellow-300">
              <CardHeader className="pb-2">
                <CardTitle className="text-xs font-medium text-yellow-800 flex items-center gap-2">
                  <Calendar className="h-4 w-4" />Citas Pendientes
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-yellow-600">{estadisticas?.citas_pendientes ?? 0}</div>
              </CardContent>
            </Card>
          </motion.div>
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
            <Card className="bg-gradient-to-br from-blue-50 to-blue-100 border-blue-300">
              <CardHeader className="pb-2">
                <CardTitle className="text-xs font-medium text-blue-800 flex items-center gap-2">
                  <FileText className="h-4 w-4" />Citas Completadas
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-blue-600">{estadisticas?.citas_completadas ?? 0}</div>
                <p className="text-xs text-blue-600 mt-1">{estadisticas?.tasa_completacion ?? 0}% completación</p>
              </CardContent>
            </Card>
          </motion.div>
        </div>

        {/* Tabs */}
        <Tabs value={tabActivo} onValueChange={setTabActivo} className="space-y-4">
          <TabsList className="bg-emerald-100 flex-wrap h-auto gap-1 p-1">
            {[
              { value: 'citas', icon: Calendar, label: 'Citas' },
              { value: 'pacientes', icon: Users, label: 'Pacientes' },
              { value: 'reportes', icon: BarChart2, label: 'Reportes' },
              { value: 'gmail', icon: Mail, label: 'Gmail' },
              { value: 'whatsapp', icon: MessageCircle, label: 'WhatsApp' },
              { value: 'calendarios', icon: Calendar, label: 'Calendarios' },
            ].map(({ value, icon: Icon, label }) => (
              <TabsTrigger key={value} value={value}
                className="data-[state=active]:bg-emerald-600 data-[state=active]:text-white flex items-center gap-1.5 text-xs">
                <Icon className="h-3.5 w-3.5" />{label}
              </TabsTrigger>
            ))}
          </TabsList>

          <TabsContent value="citas"><CitasManager /></TabsContent>

          <TabsContent value="pacientes"><PacientesList token={token} /></TabsContent>

          <TabsContent value="reportes"><ReportesUnificado token={token} /></TabsContent>

          <TabsContent value="gmail">
            <GmailInbox />
          </TabsContent>

          <TabsContent value="whatsapp">
            <WhatsAppPanel token={token} />
          </TabsContent>

          <TabsContent value="calendarios"><CalendarSelector /></TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

export default AdminDashboard;
