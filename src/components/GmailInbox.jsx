import React, { useState, useEffect, useCallback } from 'react';
import DOMPurify from 'dompurify';
import { motion } from 'framer-motion';
import { Mail, RefreshCw, AlertCircle, ChevronRight, ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

const GMAIL_API = 'https://gmail.googleapis.com/gmail/v1/users/me';

const GmailInbox = () => {
  const [mensajes, setMensajes] = useState([]);
  const [seleccionado, setSeleccionado] = useState(null);
  const [loading, setLoading] = useState(false);
  const [loadingDetalle, setLoadingDetalle] = useState(false);
  const [error, setError] = useState(null);

  const accessToken = localStorage.getItem('google_access_token');

  const cargarMensajes = useCallback(async () => {
    if (!accessToken) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(
        `${GMAIL_API}/messages?labelIds=INBOX&maxResults=20&q=newer_than:30d`,
        { headers: { Authorization: `Bearer ${accessToken}` } }
      );
      if (res.status === 401) {
        localStorage.removeItem('google_access_token');
        setError('Acceso expirado. Ve al tab Calendarios y reconecta tu cuenta.');
        return;
      }
      if (!res.ok) throw new Error();
      const data = await res.json();
      const ids = data.messages || [];

      // Cargar metadatos de cada mensaje en paralelo (máx 20)
      const detalles = await Promise.all(
        ids.map(({ id }) =>
          fetch(`${GMAIL_API}/messages/${id}?format=metadata&metadataHeaders=From&metadataHeaders=Subject&metadataHeaders=Date`, {
            headers: { Authorization: `Bearer ${accessToken}` }
          }).then(r => r.json())
        )
      );
      setMensajes(detalles);
    } catch {
      setError('No se pudo cargar la bandeja de entrada.');
    } finally {
      setLoading(false);
    }
  }, [accessToken]);

  useEffect(() => { cargarMensajes(); }, [cargarMensajes]);

  const verDetalle = async (id) => {
    setLoadingDetalle(true);
    try {
      const res = await fetch(`${GMAIL_API}/messages/${id}?format=full`, {
        headers: { Authorization: `Bearer ${accessToken}` }
      });
      const data = await res.json();
      setSeleccionado(data);
    } catch {
      setSeleccionado(null);
    } finally {
      setLoadingDetalle(false);
    }
  };

  const getHeader = (msg, name) =>
    msg.payload?.headers?.find(h => h.name.toLowerCase() === name.toLowerCase())?.value || '';

  const getBody = (msg) => {
    const parts = msg.payload?.parts || [];
    const html = parts.find(p => p.mimeType === 'text/html');
    const plain = parts.find(p => p.mimeType === 'text/plain');
    const part = html || plain || msg.payload;
    if (!part?.body?.data) return '<p class="text-gray-400 italic">Sin contenido</p>';
    try {
      return atob(part.body.data.replace(/-/g, '+').replace(/_/g, '/'));
    } catch {
      return '<p class="text-gray-400 italic">No se pudo decodificar el mensaje.</p>';
    }
  };

  const formatFecha = (header) => {
    if (!header) return '';
    try { return new Date(header).toLocaleString('es-CO', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }); }
    catch { return header; }
  };

  const esNoLeido = (msg) => msg.labelIds?.includes('UNREAD');

  if (!accessToken) {
    return (
      <Card className="border-amber-200">
        <CardContent className="pt-6">
          <div className="flex items-start gap-3 bg-amber-50 border border-amber-300 rounded-lg p-4 text-sm">
            <AlertCircle className="h-5 w-5 text-amber-500 flex-shrink-0 mt-0.5" />
            <p className="text-amber-700">Ve al tab <strong>Calendarios</strong> y conecta tu cuenta de Google para ver Gmail.</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
      <Card className="border-blue-200">
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="flex items-center gap-2 text-blue-800">
            <Mail className="h-5 w-5" />
            Bandeja de Entrada
            {mensajes.filter(esNoLeido).length > 0 && (
              <span className="bg-blue-600 text-white text-xs px-2 py-0.5 rounded-full">
                {mensajes.filter(esNoLeido).length} nuevos
              </span>
            )}
          </CardTitle>
          <Button variant="outline" size="sm" onClick={cargarMensajes} disabled={loading}
            className="border-blue-300 text-blue-700">
            <RefreshCw className={`h-4 w-4 mr-1 ${loading ? 'animate-spin' : ''}`} />
            Actualizar
          </Button>
        </CardHeader>

        <CardContent className="p-0">
          {error && (
            <div className="flex items-center gap-2 text-red-600 bg-red-50 border-b border-red-200 p-4 text-sm">
              <AlertCircle className="h-4 w-4 flex-shrink-0" />
              {error}
            </div>
          )}

          {loading && <p className="text-center text-gray-400 py-8">Cargando mensajes…</p>}

          {/* Vista detalle */}
          {seleccionado && !loadingDetalle && (
            <div className="p-4">
              <button onClick={() => setSeleccionado(null)}
                className="flex items-center gap-1 text-blue-600 text-sm mb-4 hover:underline">
                <ArrowLeft className="h-4 w-4" /> Volver a la bandeja
              </button>
              <h3 className="font-semibold text-gray-800 mb-1">{getHeader(seleccionado, 'Subject')}</h3>
              <p className="text-xs text-gray-500 mb-4">
                De: {getHeader(seleccionado, 'From')} · {formatFecha(getHeader(seleccionado, 'Date'))}
              </p>
              <div className="border rounded-lg p-4 bg-white text-sm overflow-auto max-h-96"
                dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(getBody(seleccionado)) }} />
            </div>
          )}

          {loadingDetalle && <p className="text-center text-gray-400 py-8">Cargando mensaje…</p>}

          {/* Lista de mensajes */}
          {!seleccionado && !loadingDetalle && !loading && (
            <div className="divide-y divide-gray-100">
              {mensajes.length === 0 && !error && (
                <p className="text-center text-gray-400 py-8">No hay mensajes recientes.</p>
              )}
              {mensajes.map(msg => (
                <button key={msg.id} onClick={() => verDetalle(msg.id)}
                  className={`w-full text-left px-4 py-3 hover:bg-blue-50 transition flex items-start justify-between gap-4 ${esNoLeido(msg) ? 'bg-blue-50/60' : ''}`}>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      {esNoLeido(msg) && <span className="w-2 h-2 rounded-full bg-blue-600 flex-shrink-0" />}
                      <p className={`text-sm truncate ${esNoLeido(msg) ? 'font-semibold text-gray-900' : 'text-gray-700'}`}>
                        {getHeader(msg, 'From').replace(/<.*>/, '').trim() || getHeader(msg, 'From')}
                      </p>
                    </div>
                    <p className={`text-sm truncate mt-0.5 ${esNoLeido(msg) ? 'font-medium text-gray-800' : 'text-gray-600'}`}>
                      {getHeader(msg, 'Subject') || '(Sin asunto)'}
                    </p>
                    {msg.snippet && (
                      <p className="text-xs text-gray-400 truncate mt-0.5">{msg.snippet}</p>
                    )}
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <span className="text-xs text-gray-400">{formatFecha(getHeader(msg, 'Date'))}</span>
                    <ChevronRight className="h-4 w-4 text-gray-300" />
                  </div>
                </button>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </motion.div>
  );
};

export default GmailInbox;
