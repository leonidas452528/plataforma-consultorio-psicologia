import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Lock, AlertCircle } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/components/ui/use-toast';
import { API_URL } from '@/lib/api';

const CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID;

const AdminLogin = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const buttonRef = useRef(null);
  const [gisReady, setGisReady] = useState(false);

  useEffect(() => {
    if (!CLIENT_ID) return;

    const scriptId = 'google-gis';
    if (document.getElementById(scriptId)) {
      initGIS();
      return;
    }

    const script = document.createElement('script');
    script.id = scriptId;
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.onload = initGIS;
    document.head.appendChild(script);
  }, []);

  const initGIS = () => {
    if (!window.google) return;
    window.google.accounts.id.initialize({
      client_id: CLIENT_ID,
      callback: handleCredential,
      ux_mode: 'popup',
    });
    window.google.accounts.id.renderButton(buttonRef.current, {
      theme: 'outline',
      size: 'large',
      width: 320,
      text: 'continue_with',
      locale: 'es',
    });
    setGisReady(true);
  };

  const handleCredential = async ({ credential }) => {
    try {
      const response = await fetch(`${API_URL}/api/auth/google-login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ credential }),
      });

      const data = await response.json();

      if (response.ok) {
        localStorage.setItem('admin_token', data.access_token);
        localStorage.setItem('google_user', JSON.stringify({ name: data.usuario, email: data.email }));
        toast({ title: `Bienvenido, ${data.usuario}`, description: 'Sesión iniciada correctamente' });
        navigate('/dashboard-admin');
      } else {
        toast({ title: 'Acceso denegado', description: data.error || 'No se pudo verificar la cuenta', variant: 'destructive' });
      }
    } catch {
      toast({ title: 'Error de conexión', description: 'No se pudo conectar al servidor', variant: 'destructive' });
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-emerald-50 to-cyan-50 flex items-center justify-center pt-20 px-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.3 }}
        className="w-full max-w-md"
      >
        <Card className="border-emerald-200 shadow-xl">
          <CardHeader className="bg-gradient-to-r from-emerald-600 to-cyan-600 text-white rounded-t-lg">
            <div className="flex items-center gap-3">
              <Lock className="h-6 w-6" />
              <CardTitle>Acceso Admin</CardTitle>
            </div>
          </CardHeader>

          <CardContent className="pt-8 pb-8 flex flex-col items-center gap-6">
            {!CLIENT_ID ? (
              <div className="flex items-start gap-3 bg-amber-50 border border-amber-300 rounded-lg p-4 text-sm w-full">
                <AlertCircle className="h-5 w-5 text-amber-500 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-amber-800 mb-1">Configuración pendiente</p>
                  <p className="text-amber-700">
                    Agrega <code className="bg-amber-100 px-1 rounded">VITE_GOOGLE_CLIENT_ID</code> en
                    el <code className="bg-amber-100 px-1 rounded">.env</code> del frontend y reinicia el servidor.
                  </p>
                </div>
              </div>
            ) : (
              <>
                <p className="text-gray-500 text-sm text-center">
                  Inicia sesión con cualquier cuenta de Google para acceder al panel.
                </p>
                <div ref={buttonRef} className="flex justify-center" />
                {!gisReady && (
                  <p className="text-xs text-gray-400">Cargando Google Sign-In…</p>
                )}
              </>
            )}

            <p className="text-center text-xs text-gray-400">
              Panel de administración — Dra. Sandra Torres
            </p>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
};

export default AdminLogin;
