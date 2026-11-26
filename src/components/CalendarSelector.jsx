import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Calendar, CheckCircle, RefreshCw, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

const CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID;

const CalendarSelector = () => {
  const [calendarios, setCalendarios] = useState([]);
  const [seleccionado, setSeleccionado] = useState(
    localStorage.getItem('google_calendar_id') || ''
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [accessToken, setAccessToken] = useState(localStorage.getItem('google_access_token'));

  useEffect(() => {
    if (accessToken) cargarCalendarios();
  }, [accessToken]);

  const solicitarPermiso = () => {
    if (!window.google || !CLIENT_ID) return;
    const tokenClient = window.google.accounts.oauth2.initTokenClient({
      client_id: CLIENT_ID,
      scope: [
        'https://www.googleapis.com/auth/calendar.events',
        'https://www.googleapis.com/auth/gmail.readonly',
      ].join(' '),
      callback: (tokenResponse) => {
        if (tokenResponse.access_token) {
          localStorage.setItem('google_access_token', tokenResponse.access_token);
          setAccessToken(tokenResponse.access_token);
          cargarCalendarios(tokenResponse.access_token);
        }
      },
    });
    tokenClient.requestAccessToken({ prompt: 'consent' });
  };

  const cargarCalendarios = async (token) => {
    const tkn = token || accessToken;
    if (!tkn) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(
        'https://www.googleapis.com/calendar/v3/users/me/calendarList',
        { headers: { Authorization: `Bearer ${tkn}` } }
      );
      if (res.status === 401) {
        // Token expirado — limpiar y pedir nuevo
        localStorage.removeItem('google_access_token');
        setAccessToken(null);
        setError('El acceso expiró. Haz clic en "Conectar Google Calendar" para renovarlo.');
        return;
      }
      if (!res.ok) throw new Error(`Error ${res.status}`);
      const data = await res.json();
      setCalendarios(data.items || []);
    } catch (e) {
      setError('No se pudieron cargar los calendarios.');
    } finally {
      setLoading(false);
    }
  };

  const seleccionarCalendario = (calId) => {
    setSeleccionado(calId);
    localStorage.setItem('google_calendar_id', calId);
  };

  if (!accessToken) {
    return (
      <Card className="border-blue-200">
        <CardContent className="pt-6 flex flex-col items-center gap-4">
          <div className="flex items-start gap-3 bg-blue-50 border border-blue-200 rounded-lg p-4 text-sm w-full">
            <Calendar className="h-5 w-5 text-blue-500 flex-shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-blue-800 mb-1">Autoriza acceso a Calendar y Gmail</p>
              <p className="text-blue-700">
                Haz clic en el botón para conectar tu cuenta de Google y ver tus calendarios disponibles.
              </p>
            </div>
          </div>
          <Button onClick={solicitarPermiso} className="bg-blue-600 hover:bg-blue-700 flex items-center gap-2">
            <Calendar className="h-4 w-4" />
            Conectar Google Calendar
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
      <Card className="border-blue-200">
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="flex items-center gap-2 text-blue-800">
            <Calendar className="h-5 w-5" />
            Seleccionar Calendario
          </CardTitle>
          <Button
            variant="outline"
            size="sm"
            onClick={cargarCalendarios}
            disabled={loading}
            className="border-blue-300 text-blue-700"
          >
            <RefreshCw className={`h-4 w-4 mr-1 ${loading ? 'animate-spin' : ''}`} />
            Actualizar
          </Button>
        </CardHeader>

        <CardContent>
          {error && (
            <div className="flex items-center gap-2 text-red-600 bg-red-50 border border-red-200 rounded-lg p-3 text-sm mb-4">
              <AlertCircle className="h-4 w-4 flex-shrink-0" />
              {error}
            </div>
          )}

          {loading && (
            <p className="text-gray-500 text-sm text-center py-4">Cargando calendarios…</p>
          )}

          {!loading && calendarios.length === 0 && !error && (
            <p className="text-gray-500 text-sm text-center py-4">No se encontraron calendarios.</p>
          )}

          <div className="space-y-2">
            {calendarios.map((cal) => (
              <button
                key={cal.id}
                onClick={() => seleccionarCalendario(cal.id)}
                className={`w-full flex items-center justify-between p-3 rounded-lg border transition text-left ${
                  seleccionado === cal.id
                    ? 'border-blue-500 bg-blue-50'
                    : 'border-gray-200 hover:border-blue-300 hover:bg-blue-50/50'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div
                    className="w-3 h-3 rounded-full flex-shrink-0"
                    style={{ backgroundColor: cal.backgroundColor || '#4285f4' }}
                  />
                  <div>
                    <p className="font-medium text-gray-800 text-sm">{cal.summary}</p>
                    {cal.description && (
                      <p className="text-xs text-gray-500">{cal.description}</p>
                    )}
                    <p className="text-xs text-gray-400">{cal.id}</p>
                  </div>
                </div>
                {seleccionado === cal.id && (
                  <CheckCircle className="h-5 w-5 text-blue-600 flex-shrink-0" />
                )}
              </button>
            ))}
          </div>

          {seleccionado && (
            <div className="mt-4 flex items-center gap-2 bg-emerald-50 border border-emerald-300 rounded-lg p-3 text-sm text-emerald-800">
              <CheckCircle className="h-4 w-4 flex-shrink-0" />
              Calendario activo guardado. Las citas se crearán en este calendario.
            </div>
          )}
        </CardContent>
      </Card>
    </motion.div>
  );
};

export default CalendarSelector;
