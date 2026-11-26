import React, { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import {
  Calendar, RefreshCw, Trash2, Edit2, Check, X,
  AlertCircle, Clock, User, Link, ChevronDown, ChevronUp, CheckCircle2,
  CreditCard, BadgeCheck, XCircle, HelpCircle
} from 'lucide-react';
import { API_URL } from '@/lib/api';

const WaIcon = () => (
  <svg className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor">
    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
  </svg>
);
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/components/ui/use-toast';

const GOOGLE_API = 'https://www.googleapis.com/calendar/v3/calendars';

const PAGO_BADGE = {
  aprobado:  { label: 'Pagado',    cls: 'bg-emerald-100 text-emerald-800', Icon: BadgeCheck },
  pendiente: { label: 'Pendiente', cls: 'bg-yellow-100 text-yellow-800',   Icon: Clock },
  rechazado: { label: 'Rechazado', cls: 'bg-red-100 text-red-700',         Icon: XCircle },
  fallido:   { label: 'Fallido',   cls: 'bg-red-100 text-red-700',         Icon: XCircle },
  expirado:  { label: 'Expirado',  cls: 'bg-gray-100 text-gray-500',       Icon: HelpCircle },
};

const CitasManager = () => {
  const [citas, setCitas] = useState([]);
  const [loading, setLoading] = useState(false);
  const [editando, setEditando] = useState(null); // { id, summary, start, end, description }
  const [bookingLink, setBookingLink] = useState(localStorage.getItem('booking_link') || '');
  const [mostrarConfig, setMostrarConfig] = useState(!localStorage.getItem('google_calendar_id'));

  // Citas con pago de BD
  const [citasPago, setCitasPago] = useState([]);
  const [loadingPago, setLoadingPago] = useState(false);
  const [filtroPago, setFiltroPago] = useState('aprobado');

  const { toast } = useToast();

  const accessToken = localStorage.getItem('google_access_token');
  const calendarId = localStorage.getItem('google_calendar_id');
  const jwtToken = localStorage.getItem('admin_token');

  const cargarCitas = useCallback(async () => {
    if (!accessToken || !calendarId) return;
    setLoading(true);
    try {
      const ahora = new Date().toISOString();
      const en3meses = new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString();
      const url = `${GOOGLE_API}/${encodeURIComponent(calendarId)}/events` +
        `?timeMin=${ahora}&timeMax=${en3meses}&singleEvents=true&orderBy=startTime&maxResults=50`;
      const res = await fetch(url, {
        headers: { Authorization: `Bearer ${accessToken}` }
      });
      if (res.status === 401) {
        localStorage.removeItem('google_access_token');
        toast({ title: 'Acceso expirado', description: 'Ve al tab Calendarios y haz clic en "Conectar Google Calendar" para renovar.', variant: 'destructive' });
        return;
      }
      const data = await res.json();
      setCitas(data.items || []);
    } catch {
      toast({ title: 'Error', description: 'No se pudieron cargar las citas.', variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  }, [accessToken, calendarId]);

  useEffect(() => { cargarCitas(); }, [cargarCitas]);

  const cargarCitasPago = useCallback(async () => {
    if (!jwtToken) return;
    setLoadingPago(true);
    try {
      const params = filtroPago ? `?estado_pago=${filtroPago}&per_page=30` : '?per_page=30';
      const res = await fetch(`${API_URL}/api/pagos/citas${params}`, {
        headers: { Authorization: `Bearer ${jwtToken}` }
      });
      const data = await res.json();
      if (data.success) setCitasPago(data.data);
    } catch {
      // silencioso
    } finally {
      setLoadingPago(false);
    }
  }, [jwtToken, filtroPago]);

  useEffect(() => { cargarCitasPago(); }, [cargarCitasPago]);

  const eliminarCita = async (eventId, titulo) => {
    if (!confirm(`¿Cancelar la cita "${titulo}"?`)) return;
    try {
      const res = await fetch(
        `${GOOGLE_API}/${encodeURIComponent(calendarId)}/events/${eventId}`,
        { method: 'DELETE', headers: { Authorization: `Bearer ${accessToken}` } }
      );
      if (res.status === 204 || res.ok) {
        setCitas(prev => prev.filter(c => c.id !== eventId));
        toast({ title: 'Cita cancelada', description: `"${titulo}" fue eliminada del calendario.` });
      } else {
        throw new Error();
      }
    } catch {
      toast({ title: 'Error', description: 'No se pudo cancelar la cita.', variant: 'destructive' });
    }
  };

  const guardarEdicion = async () => {
    if (!editando) return;
    try {
      const body = {
        summary: editando.summary,
        description: editando.description,
        start: { dateTime: editando.start, timeZone: 'America/Bogota' },
        end: { dateTime: editando.end, timeZone: 'America/Bogota' },
      };
      const res = await fetch(
        `${GOOGLE_API}/${encodeURIComponent(calendarId)}/events/${editando.id}`,
        {
          method: 'PATCH',
          headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        }
      );
      if (!res.ok) throw new Error();
      const updated = await res.json();
      setCitas(prev => prev.map(c => c.id === updated.id ? updated : c));
      setEditando(null);
      toast({ title: 'Cita actualizada', description: 'Los cambios fueron guardados.' });
    } catch {
      toast({ title: 'Error', description: 'No se pudo actualizar la cita.', variant: 'destructive' });
    }
  };

  const marcarCompletada = async (eventId, titulo) => {
    try {
      const tituloLimpio = titulo.replace(/^✓\s*/, '');
      const res = await fetch(
        `${GOOGLE_API}/${encodeURIComponent(calendarId)}/events/${eventId}`,
        {
          method: 'PATCH',
          headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({ colorId: '2', summary: `✓ ${tituloLimpio}` }),
        }
      );
      if (!res.ok) throw new Error();
      const updated = await res.json();
      setCitas(prev => prev.map(c => c.id === updated.id ? updated : c));
      toast({ title: 'Cita completada', description: `"${tituloLimpio}" marcada como completada.` });
    } catch {
      toast({ title: 'Error', description: 'No se pudo marcar la cita.', variant: 'destructive' });
    }
  };

  const abrirWhatsappCita = (cita) => {
    const email = cita.attendees?.[0]?.email || '';
    const telMatch = email.match(/^(\d+)@/);
    if (telMatch) {
      const num = telMatch[1].startsWith('57') ? telMatch[1] : `57${telMatch[1]}`;
      window.open(`https://wa.me/${num}`, '_blank');
    } else {
      window.dispatchEvent(new CustomEvent('open-whatsapp-tab'));
    }
  };

  const guardarBookingLink = () => {
    localStorage.setItem('booking_link', bookingLink);
    toast({ title: 'Link guardado', description: 'El enlace de reservas fue guardado.' });
  };

  const formatFecha = (event) => {
    const dt = event.start?.dateTime || event.start?.date;
    if (!dt) return 'Sin fecha';
    return new Date(dt).toLocaleString('es-CO', {
      weekday: 'short', day: '2-digit', month: 'short',
      hour: '2-digit', minute: '2-digit'
    });
  };

  const toInputDatetime = (iso) => {
    if (!iso) return '';
    return iso.slice(0, 16); // "YYYY-MM-DDTHH:MM"
  };

  const estado = (event) => {
    const start = new Date(event.start?.dateTime || event.start?.date);
    const now = new Date();
    if (start < now) return { label: 'Pasada', cls: 'bg-gray-100 text-gray-600' };
    const diff = (start - now) / 3600000;
    if (diff < 24) return { label: 'Hoy', cls: 'bg-yellow-100 text-yellow-800' };
    return { label: 'Pendiente', cls: 'bg-emerald-100 text-emerald-800' };
  };

  if (!accessToken) {
    return (
      <Card className="border-amber-200">
        <CardContent className="pt-6">
          <div className="flex items-start gap-3 bg-amber-50 border border-amber-300 rounded-lg p-4 text-sm">
            <AlertCircle className="h-5 w-5 text-amber-500 flex-shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-amber-800 mb-1">Acceso no autorizado</p>
              <p className="text-amber-700">Ve al tab <strong>Calendarios</strong>, conecta tu cuenta de Google y selecciona un calendario.</p>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!calendarId) {
    return (
      <Card className="border-blue-200">
        <CardContent className="pt-6">
          <div className="flex items-start gap-3 bg-blue-50 border border-blue-200 rounded-lg p-4 text-sm">
            <Calendar className="h-5 w-5 text-blue-500 flex-shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-blue-800 mb-1">Ningún calendario seleccionado</p>
              <p className="text-blue-700">Ve al tab <strong>Calendarios</strong>, selecciona el calendario donde están tus citas de reservas.</p>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">

      {/* Config: booking link */}
      <Card className="border-gray-200">
        <CardHeader
          className="cursor-pointer flex flex-row items-center justify-between py-3"
          onClick={() => setMostrarConfig(v => !v)}
        >
          <CardTitle className="text-sm font-medium text-gray-700 flex items-center gap-2">
            <Link className="h-4 w-4" />
            Configuración del enlace de reservas
          </CardTitle>
          {mostrarConfig ? <ChevronUp className="h-4 w-4 text-gray-400" /> : <ChevronDown className="h-4 w-4 text-gray-400" />}
        </CardHeader>
        {mostrarConfig && (
          <CardContent className="pt-0 space-y-3">
            <p className="text-xs text-gray-500">
              Pega el link de tu página de reservas de Google Calendar. Se mostrará como opción para los pacientes.
            </p>
            <div className="flex gap-2">
              <input
                type="url"
                value={bookingLink}
                onChange={e => setBookingLink(e.target.value)}
                placeholder="https://calendar.app.google/..."
                className="flex-1 px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500"
              />
              <Button onClick={guardarBookingLink} size="sm" className="bg-emerald-600 hover:bg-emerald-700">
                Guardar
              </Button>
            </div>
            {bookingLink && (
              <a href={bookingLink} target="_blank" rel="noreferrer"
                className="inline-flex items-center gap-1 text-xs text-blue-600 hover:underline">
                <Link className="h-3 w-3" /> Ver página de reservas
              </a>
            )}
          </CardContent>
        )}
      </Card>

      {/* Panel de citas con estado de pago */}
      <Card className="border-blue-200">
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="flex items-center gap-2 text-base">
            <CreditCard className="h-5 w-5 text-blue-600" />
            Citas por Pago ePayco
          </CardTitle>
          <div className="flex items-center gap-2">
            <select
              value={filtroPago}
              onChange={e => setFiltroPago(e.target.value)}
              className="text-xs border border-gray-300 rounded-lg px-2 py-1.5 focus:ring-2 focus:ring-blue-500"
            >
              <option value="">Todas</option>
              <option value="aprobado">Pagadas</option>
              <option value="pendiente">Pendientes</option>
              <option value="rechazado">Rechazadas</option>
              <option value="expirado">Expiradas</option>
            </select>
            <Button variant="outline" size="sm" onClick={cargarCitasPago} disabled={loadingPago}
              className="border-blue-300 text-blue-700">
              <RefreshCw className={`h-4 w-4 ${loadingPago ? 'animate-spin' : ''}`} />
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {loadingPago && <p className="text-center text-gray-400 py-6">Cargando…</p>}
          {!loadingPago && citasPago.length === 0 && (
            <p className="text-center text-gray-400 py-6 text-sm">No hay citas con ese estado de pago.</p>
          )}
          {!loadingPago && citasPago.length > 0 && (
            <div className="space-y-2">
              {citasPago.map(c => {
                const badge = PAGO_BADGE[c.estado_pago] || PAGO_BADGE.pendiente;
                const BadgeIcon = badge.Icon;
                const fecha = c.fecha_cita
                  ? new Date(c.fecha_cita).toLocaleString('es-CO', { weekday: 'short', day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })
                  : 'Sin fecha';
                return (
                  <div key={c.cita_id} className="flex items-center justify-between border border-gray-100 rounded-lg px-4 py-3 hover:bg-gray-50">
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-sm text-gray-800 truncate">{c.paciente.nombreCompleto}</p>
                      <p className="text-xs text-gray-500 truncate">{c.paciente.email}</p>
                      {c.paciente.telefono && (
                        <p className="text-xs text-gray-500">{c.paciente.telefono}</p>
                      )}
                      <div className="flex items-center gap-1 mt-0.5 text-xs text-gray-400">
                        <Clock className="h-3 w-3" /> {fecha}
                      </div>
                    </div>
                    <div className="flex flex-col items-end gap-1 ml-4 flex-shrink-0">
                      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${badge.cls}`}>
                        <BadgeIcon className="h-3 w-3" /> {badge.label}
                      </span>
                      {c.monto && (
                        <span className="text-xs text-gray-500">
                          {new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', minimumFractionDigits: 0 }).format(c.monto)}
                        </span>
                      )}
                      {c.metodo_pago && (
                        <span className="text-xs text-gray-400">{c.metodo_pago}</span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Tabla de citas */}
      <Card className="border-emerald-200">
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <Calendar className="h-5 w-5 text-emerald-600" />
            Citas Pendientes ({citas.filter(c => new Date(c.start?.dateTime || c.start?.date) >= new Date()).length})
          </CardTitle>
          <Button variant="outline" size="sm" onClick={cargarCitas} disabled={loading}
            className="border-emerald-300 text-emerald-700">
            <RefreshCw className={`h-4 w-4 mr-1 ${loading ? 'animate-spin' : ''}`} />
            Actualizar
          </Button>
        </CardHeader>

        <CardContent>
          {loading && <p className="text-center text-gray-400 py-8">Cargando citas…</p>}

          {!loading && citas.length === 0 && (
            <div className="text-center py-8 text-gray-400">
              <Calendar className="h-12 w-12 mx-auto mb-3 opacity-30" />
              <p>No hay citas próximas en este calendario.</p>
              {bookingLink && (
                <a href={bookingLink} target="_blank" rel="noreferrer"
                  className="mt-2 inline-flex items-center gap-1 text-sm text-blue-600 hover:underline">
                  <Link className="h-3 w-3" /> Compartir enlace de reservas
                </a>
              )}
            </div>
          )}

          {!loading && citas.length > 0 && (
            <div className="space-y-3">
              {citas.map(cita => {
                const est = estado(cita);
                const isEdit = editando?.id === cita.id;
                return (
                  <div key={cita.id}
                    className={`border rounded-lg p-4 transition ${isEdit ? 'border-emerald-400 bg-emerald-50' : 'border-gray-200 hover:border-emerald-200'}`}>

                    {isEdit ? (
                      /* Modo edición */
                      <div className="space-y-3">
                        <div>
                          <label className="text-xs font-medium text-gray-600">Título</label>
                          <input
                            value={editando.summary}
                            onChange={e => setEditando(p => ({ ...p, summary: e.target.value }))}
                            className="w-full mt-1 px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500"
                          />
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <label className="text-xs font-medium text-gray-600">Inicio</label>
                            <input type="datetime-local"
                              value={toInputDatetime(editando.start)}
                              onChange={e => setEditando(p => ({ ...p, start: e.target.value + ':00' }))}
                              className="w-full mt-1 px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500"
                            />
                          </div>
                          <div>
                            <label className="text-xs font-medium text-gray-600">Fin</label>
                            <input type="datetime-local"
                              value={toInputDatetime(editando.end)}
                              onChange={e => setEditando(p => ({ ...p, end: e.target.value + ':00' }))}
                              className="w-full mt-1 px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500"
                            />
                          </div>
                        </div>
                        <div>
                          <label className="text-xs font-medium text-gray-600">Descripción / Notas</label>
                          <textarea
                            value={editando.description}
                            onChange={e => setEditando(p => ({ ...p, description: e.target.value }))}
                            rows={2}
                            className="w-full mt-1 px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500"
                          />
                        </div>
                        <div className="flex gap-2 justify-end">
                          <Button size="sm" variant="outline" onClick={() => setEditando(null)}>
                            <X className="h-4 w-4 mr-1" /> Cancelar
                          </Button>
                          <Button size="sm" className="bg-emerald-600 hover:bg-emerald-700" onClick={guardarEdicion}>
                            <Check className="h-4 w-4 mr-1" /> Guardar
                          </Button>
                        </div>
                      </div>
                    ) : (
                      /* Modo vista */
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <p className="font-semibold text-gray-800 text-sm">{cita.summary || '(Sin título)'}</p>
                            <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${est.cls}`}>{est.label}</span>
                          </div>
                          <div className="flex items-center gap-1 mt-1 text-xs text-gray-500">
                            <Clock className="h-3 w-3" />
                            {formatFecha(cita)}
                            {cita.end?.dateTime && (
                              <span>→ {new Date(cita.end.dateTime).toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' })}</span>
                            )}
                          </div>
                          {cita.attendees?.length > 0 && (
                            <div className="flex items-center gap-1 mt-1 text-xs text-gray-500">
                              <User className="h-3 w-3" />
                              {cita.attendees.map(a => a.email).join(', ')}
                            </div>
                          )}
                          {cita.description && (
                            <p className="mt-1 text-xs text-gray-400 truncate">{cita.description}</p>
                          )}
                        </div>
                        <div className="flex gap-1 flex-shrink-0">
                          <button
                            onClick={() => abrirWhatsappCita(cita)}
                            className="p-2 rounded-lg text-green-600 hover:bg-green-50 transition"
                            title="Contactar por WhatsApp"
                          >
                            <WaIcon />
                          </button>
                          <button
                            onClick={() => marcarCompletada(cita.id, cita.summary || '')}
                            className={`p-2 rounded-lg transition ${cita.summary?.startsWith('✓') ? 'text-emerald-600 bg-emerald-50' : 'text-gray-400 hover:bg-emerald-50 hover:text-emerald-600'}`}
                            title="Marcar como completada"
                          >
                            <CheckCircle2 className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => setEditando({
                              id: cita.id,
                              summary: cita.summary || '',
                              start: cita.start?.dateTime || '',
                              end: cita.end?.dateTime || '',
                              description: cita.description || '',
                            })}
                            className="p-2 rounded-lg text-blue-500 hover:bg-blue-50 transition"
                            title="Editar"
                          >
                            <Edit2 className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => eliminarCita(cita.id, cita.summary)}
                            className="p-2 rounded-lg text-red-400 hover:bg-red-50 transition"
                            title="Cancelar cita"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </motion.div>
  );
};

export default CitasManager;
