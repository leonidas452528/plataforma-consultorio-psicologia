import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Search, Send, ExternalLink, Phone } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { API_URL } from '@/lib/api';

const WaIcon = () => (
  <svg className="h-5 w-5" viewBox="0 0 24 24" fill="currentColor">
    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
  </svg>
);

const WhatsAppPanel = ({ token }) => {
  const [pacientes, setPacientes] = useState([]);
  const [busqueda, setBusqueda] = useState('');
  const [mensajeBase, setMensajeBase] = useState(
    'Hola, le escribe la Dra. Sandra Torres. '
  );
  const [seleccionado, setSeleccionado] = useState(null);
  const [mensajePersonal, setMensajePersonal] = useState('');

  useEffect(() => {
    const cargar = async () => {
      try {
        const res = await fetch(`${API_URL}/api/pacientes`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        const data = await res.json();
        const lista = Array.isArray(data) ? data : data.data || [];
        setPacientes(lista.filter(p => p.telefono));
      } catch { /* silencioso */ }
    };
    cargar();
  }, [token]);

  const filtrados = pacientes.filter(p =>
    [p.nombreCompleto, p.telefono, p.email]
      .some(v => v?.toLowerCase().includes(busqueda.toLowerCase()))
  );

  const abrirChat = (paciente, mensaje) => {
    const num = paciente.telefono.replace(/\D/g, '');
    const full = num.startsWith('57') ? num : `57${num}`;
    const texto = encodeURIComponent(mensaje || mensajeBase);
    window.open(`https://wa.me/${full}?text=${texto}`, '_blank');
  };

  const abrirWhatsappWeb = () => {
    window.open('https://web.whatsapp.com', '_blank');
  };

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">

      {/* Acceso rápido a WhatsApp Web */}
      <Card className="border-green-300 bg-gradient-to-r from-green-50 to-emerald-50">
        <CardContent className="pt-4 pb-4 flex items-center justify-between flex-wrap gap-4">
          <div className="flex items-center gap-3">
            <div className="bg-green-500 p-2.5 rounded-full text-white">
              <WaIcon />
            </div>
            <div>
              <p className="font-semibold text-green-800">WhatsApp Web</p>
              <p className="text-xs text-green-600">Abre WhatsApp Web en una nueva pestaña para ver todos tus chats</p>
            </div>
          </div>
          <Button onClick={abrirWhatsappWeb} className="bg-green-600 hover:bg-green-700 flex items-center gap-2">
            <ExternalLink className="h-4 w-4" />
            Abrir WhatsApp Web
          </Button>
        </CardContent>
      </Card>

      {/* Mensaje base personalizable */}
      <Card className="border-gray-200">
        <CardHeader className="py-3">
          <CardTitle className="text-sm font-medium text-gray-700">Mensaje predeterminado</CardTitle>
        </CardHeader>
        <CardContent className="pt-0">
          <textarea
            value={mensajeBase}
            onChange={e => setMensajeBase(e.target.value)}
            rows={2}
            className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500"
            placeholder="Escribe el mensaje predeterminado..."
          />
          <p className="text-xs text-gray-400 mt-1">Se usará como texto inicial al contactar un paciente. Puedes editarlo antes de enviar.</p>
        </CardContent>
      </Card>

      {/* Lista de pacientes con teléfono */}
      <Card className="border-green-200">
        <CardHeader className="flex flex-row items-center justify-between flex-wrap gap-3">
          <CardTitle className="flex items-center gap-2 text-green-800">
            <Phone className="h-5 w-5" />
            Contactos ({filtrados.length} con teléfono)
          </CardTitle>
          <div className="relative">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
            <input
              type="text"
              placeholder="Buscar paciente…"
              value={busqueda}
              onChange={e => setBusqueda(e.target.value)}
              className="pl-9 pr-4 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 w-52"
            />
          </div>
        </CardHeader>

        <CardContent className="p-0">
          {filtrados.length === 0 && (
            <p className="text-center text-gray-400 py-8 text-sm">No hay pacientes con teléfono registrado.</p>
          )}

          <div className="divide-y divide-gray-100">
            {filtrados.map(p => (
              <div key={p.id}>
                <div className="flex items-center justify-between px-4 py-3 hover:bg-green-50 transition gap-4">
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-gray-800 text-sm">{p.nombreCompleto}</p>
                    <p className="text-xs text-gray-500">{p.telefono}</p>
                    {p.motivoConsulta && (
                      <p className="text-xs text-gray-400 truncate mt-0.5">{p.motivoConsulta}</p>
                    )}
                  </div>
                  <div className="flex gap-2 flex-shrink-0">
                    <Button
                      size="sm"
                      onClick={() => abrirChat(p, mensajeBase)}
                      className="bg-green-600 hover:bg-green-700 flex items-center gap-1.5 text-xs"
                    >
                      <WaIcon />
                      Escribir
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setSeleccionado(seleccionado?.id === p.id ? null : p);
                        setMensajePersonal(mensajeBase);
                      }}
                      className="border-green-300 text-green-700 text-xs"
                    >
                      <Send className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>

                {/* Panel de mensaje personalizado */}
                {seleccionado?.id === p.id && (
                  <div className="px-4 pb-4 bg-green-50 border-t border-green-100">
                    <p className="text-xs font-medium text-green-700 mt-3 mb-2">
                      Mensaje personalizado para {p.nombreCompleto}:
                    </p>
                    <textarea
                      value={mensajePersonal}
                      onChange={e => setMensajePersonal(e.target.value)}
                      rows={3}
                      className="w-full px-3 py-2 text-sm border border-green-300 rounded-lg focus:ring-2 focus:ring-green-500 bg-white"
                    />
                    <div className="flex justify-end gap-2 mt-2">
                      <Button size="sm" variant="outline" onClick={() => setSeleccionado(null)}
                        className="text-xs">Cancelar</Button>
                      <Button size="sm" onClick={() => { abrirChat(p, mensajePersonal); setSeleccionado(null); }}
                        className="bg-green-600 hover:bg-green-700 text-xs flex items-center gap-1.5">
                        <WaIcon /> Enviar por WhatsApp
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
};

export default WhatsAppPanel;
