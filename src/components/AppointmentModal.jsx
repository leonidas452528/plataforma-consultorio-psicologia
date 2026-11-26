import React, { useState, useEffect, useRef, useCallback } from 'react';
import { DayPicker } from 'react-day-picker';
import 'react-day-picker/dist/style.css';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { toast } from '@/components/ui/use-toast';
import { Button } from "@/components/ui/button";
import { CalendarDays, Loader2, X, CreditCard, CheckCircle2, Clock, ShieldCheck } from 'lucide-react';
import { API_URL } from '@/lib/api';

const API_BASE_URL = `${API_URL}/api`;
const EPAYCO_PUBLIC_KEY = import.meta.env.VITE_EPAYCO_PUBLIC_KEY;
const CONSULTA_PRECIO = parseInt(import.meta.env.VITE_CONSULTA_PRECIO || '150000', 10);
const HCAPTCHA_SITEKEY = import.meta.env.VITE_HCAPTCHA_SITEKEY || '10000000-ffff-ffff-ffff-000000000001';

export const AppointmentModal = ({ userData, onClose }) => {
  const [selectedDay, setSelectedDay] = useState(undefined);
  const [availableSlots, setAvailableSlots] = useState([]);
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [isLoading, setIsLoading] = useState(false);

  // Payment states
  const [paymentStep, setPaymentStep] = useState('select'); // select | processing | polling | success
  const [citaId, setCitaId] = useState(null);
  const pollIntervalRef = useRef(null);

  // hCaptcha
  const [captchaToken, setCaptchaToken] = useState(null);
  const captchaContainerRef = useRef(null);
  const captchaWidgetIdRef = useRef(null);

  // Mini-form for users without userData (coming from Contact page)
  const [miniForm, setMiniForm] = useState({ nombreCompleto: '', email: '', telefono: '' });

  // Cleanup polling on unmount
  useEffect(() => {
    return () => {
      if (pollIntervalRef.current) clearInterval(pollIntervalRef.current);
    };
  }, []);

  // Render hCaptcha widget when a slot is selected
  useEffect(() => {
    if (!selectedSlot || !captchaContainerRef.current) return;
    if (!window.hcaptcha) return;

    // Reset token on new slot selection
    setCaptchaToken(null);

    if (captchaWidgetIdRef.current !== null) {
      window.hcaptcha.reset(captchaWidgetIdRef.current);
      return;
    }

    captchaWidgetIdRef.current = window.hcaptcha.render(captchaContainerRef.current, {
      sitekey: HCAPTCHA_SITEKEY,
      theme: 'light',
      size: 'normal',
      callback: (token) => setCaptchaToken(token),
      'expired-callback': () => setCaptchaToken(null),
      'error-callback': () => {
        setCaptchaToken(null);
        toast({ title: 'Error CAPTCHA', description: 'Recarga la página e inténtalo de nuevo.', variant: 'destructive' });
      },
    });
  }, [selectedSlot]);

  // Reset captcha when slot changes
  useEffect(() => {
    if (captchaWidgetIdRef.current !== null && window.hcaptcha) {
      window.hcaptcha.reset(captchaWidgetIdRef.current);
      setCaptchaToken(null);
    }
  }, [selectedSlot]);

  // Fetch availability when day is selected
  useEffect(() => {
    if (!selectedDay) {
      setAvailableSlots([]);
      return;
    }

    const fetchAvailability = async () => {
      setIsLoading(true);
      setAvailableSlots([]);
      setSelectedSlot(null);
      const dateStr = format(selectedDay, 'yyyy-MM-dd');

      try {
        const response = await fetch(`${API_BASE_URL}/calendar/availability?date=${dateStr}`);
        const data = await response.json();

        if (data.success) {
          setAvailableSlots(data.available_slots);
        } else {
          throw new Error(data.error || 'No se pudo obtener la disponibilidad.');
        }
      } catch (error) {
        console.error("Error fetching availability:", error);
        toast({
          title: "Error de Conexión",
          description: "No se pudo cargar la disponibilidad. Inténtalo de nuevo.",
          variant: "destructive",
        });
      } finally {
        setIsLoading(false);
      }
    };

    fetchAvailability();
  }, [selectedDay]);

  // Get effective user data (from props or mini-form)
  const getEffectiveUserData = () => {
    if (userData && userData.nombreCompleto && userData.email) return userData;
    return miniForm;
  };

  const isMiniFormValid = () => {
    const d = getEffectiveUserData();
    return d.nombreCompleto?.trim() && d.email?.trim();
  };

  // Poll payment status
  const startPolling = useCallback((cId) => {
    if (pollIntervalRef.current) clearInterval(pollIntervalRef.current);

    let attempts = 0;
    const maxAttempts = 60; // 5 min max (every 5s)

    pollIntervalRef.current = setInterval(async () => {
      attempts++;
      if (attempts > maxAttempts) {
        clearInterval(pollIntervalRef.current);
        setPaymentStep('failed');
        return;
      }

      try {
        const res = await fetch(`${API_BASE_URL}/pagos/estado/${cId}`);
        const data = await res.json();

        if (data.estado_pago === 'aprobado') {
          clearInterval(pollIntervalRef.current);
          // Cerrar el overlay de ePayco si sigue abierto
          document.querySelectorAll(
            '#epayco-checkout, .epayco-overlay, iframe[src*="epayco"], iframe[src*="checkout.epayco"]'
          ).forEach(el => el.remove());
          setPaymentStep('success');
          toast({
            title: "¡Pago Exitoso!",
            description: `Tu cita ha sido confirmada para el ${format(selectedDay, 'PPP', { locale: es })} a las ${selectedSlot}.`,
          });
        } else if (data.estado_pago === 'rechazado' || data.estado_pago === 'fallido') {
          clearInterval(pollIntervalRef.current);
          setCitaId(null);
          setPaymentStep('select');
          toast({
            title: "Pago no aprobado",
            description: "Tu pago fue rechazado. Verifica los datos de tu tarjeta e inténtalo de nuevo.",
            variant: "destructive",
          });
        }
        // 'pendiente' → keep polling
      } catch {
        // Network error, keep polling
      }
    }, 5000);
  }, [selectedDay, selectedSlot]);

  // Open ePayco checkout
  const handlePayAndBook = async () => {
    if (!selectedDay || !selectedSlot) return;
    const effectiveData = getEffectiveUserData();
    if (!effectiveData.nombreCompleto?.trim() || !effectiveData.email?.trim()) {
      toast({ title: "Datos requeridos", description: "Por favor completa tu nombre y email.", variant: "destructive" });
      return;
    }
    if (!captchaToken) {
      toast({ title: "Verificación requerida", description: "Por favor completa el CAPTCHA antes de continuar.", variant: "destructive" });
      return;
    }

    setPaymentStep('processing');

    try {
      // Step 1: Create pending cita in backend (with captcha token)
      const res = await fetch(`${API_BASE_URL}/pagos/crear`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...effectiveData,
          date: format(selectedDay, 'yyyy-MM-dd'),
          slot: selectedSlot,
          calendar_id: localStorage.getItem('google_calendar_id') || undefined,
          captcha_token: captchaToken,
        }),
      });

      const result = await res.json();

      if (!result.success) {
        throw new Error(result.error || 'Error al crear la cita.');
      }

      const newCitaId = result.cita_id;
      setCitaId(newCitaId);

      // Step 2: Open ePayco checkout
      if (!window.ePayco) {
        throw new Error('SDK de ePayco no cargado. Recarga la página.');
      }

      const handler = window.ePayco.checkout.configure({
        key: EPAYCO_PUBLIC_KEY,
        test: import.meta.env.VITE_EPAYCO_TEST !== 'false',
      });

      handler.open({
        name: result.descripcion || 'Consulta Psicología - Dra. Sandra Torres',
        description: `Cita: ${format(selectedDay, 'PPP', { locale: es })} a las ${selectedSlot}`,
        invoice: String(newCitaId),
        currency: result.moneda || 'COP',
        amount: String(result.monto),
        tax_base: '0',
        tax: '0',
        country: 'co',
        lang: 'es',
        response: `${API_URL}/api/pagos/respuesta`,
        confirmation: `${API_URL}/api/pagos/confirmacion`,
        name_billing: effectiveData.nombreCompleto,
        email_billing: effectiveData.email,
        mobilephone_billing: effectiveData.telefono || '',
      });

      // Step 3: Start polling for payment status
      setPaymentStep('polling');
      startPolling(newCitaId);

    } catch (error) {
      console.error("Error en proceso de pago:", error);
      setPaymentStep('select');
      toast({
        title: "Error",
        description: error.message || "No se pudo iniciar el pago. Inténtalo de nuevo.",
        variant: "destructive",
      });
    }
  };

  const handleRetry = () => {
    if (pollIntervalRef.current) clearInterval(pollIntervalRef.current);
    setCitaId(null);
    setCaptchaToken(null);
    if (captchaWidgetIdRef.current !== null && window.hcaptcha) {
      window.hcaptcha.reset(captchaWidgetIdRef.current);
    }
    setPaymentStep('select');
  };

  const formatPrice = (amount) => {
    return new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', minimumFractionDigits: 0 }).format(amount);
  };

  // Payment result screens
  if (paymentStep === 'success') {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-60 backdrop-blur-sm">
        <div className="bg-white rounded-2xl shadow-2xl p-8 max-w-md w-full m-4 text-center">
          <CheckCircle2 className="mx-auto h-16 w-16 text-emerald-500 mb-4" />
          <h2 className="text-2xl font-bold text-gray-800 mb-2">¡Pago Exitoso!</h2>
          <p className="text-gray-600 mb-2">Tu cita ha sido confirmada.</p>
          <p className="text-sm text-gray-500 mb-1">
            {selectedDay && format(selectedDay, 'PPP', { locale: es })} a las {selectedSlot}
          </p>
          <p className="text-sm text-gray-500 mb-6">
            Monto: {formatPrice(CONSULTA_PRECIO)}
          </p>
          <Button onClick={onClose} className="bg-emerald-600 hover:bg-emerald-700 w-full">
            Cerrar
          </Button>
        </div>
      </div>
    );
  }

  if (paymentStep === 'polling' || paymentStep === 'processing') {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-60 backdrop-blur-sm">
        <div className="bg-white rounded-2xl shadow-2xl p-8 max-w-md w-full m-4 text-center">
          <Clock className="mx-auto h-16 w-16 text-amber-500 mb-4 animate-pulse" />
          <h2 className="text-2xl font-bold text-gray-800 mb-2">
            {paymentStep === 'processing' ? 'Iniciando pago...' : 'Esperando confirmación...'}
          </h2>
          <p className="text-gray-600 mb-4">
            {paymentStep === 'processing'
              ? 'Preparando la pasarela de pago.'
              : 'Completa el pago en la ventana de ePayco. Esta pantalla se actualizará automáticamente.'}
          </p>
          <Loader2 className="mx-auto h-8 w-8 animate-spin text-emerald-600" />
          {paymentStep === 'polling' && (
            <button onClick={handleRetry} className="mt-6 text-sm text-gray-400 hover:text-gray-600 underline">
              Cancelar y volver
            </button>
          )}
        </div>
      </div>
    );
  }

  // Main selection UI
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-60 backdrop-blur-sm">
      <div className="bg-white rounded-2xl shadow-2xl p-6 max-w-4xl w-full relative m-4 grid md:grid-cols-2 gap-6">
        <button onClick={onClose} className="absolute top-4 right-4 text-gray-500 hover:text-gray-800">
          <X size={24} />
        </button>

        {/* Calendar column */}
        <div className="flex flex-col items-center">
          <h3 className="text-xl font-bold text-gray-800 mb-4">1. Selecciona un día</h3>
          <DayPicker
            mode="single"
            selected={selectedDay}
            onSelect={setSelectedDay}
            locale={es}
            fromDate={new Date()}
            disabled={{ dayOfWeek: [0, 6] }}
            className="border rounded-lg p-2"
          />
        </div>

        {/* Slots + Payment column */}
        <div className="flex flex-col">
          <h3 className="text-xl font-bold text-gray-800 mb-4">2. Elige un horario disponible</h3>

          <Button asChild variant="outline" className="mb-4 border-emerald-600 text-emerald-700 hover:bg-emerald-50 hover:text-emerald-800">
            <a href="https://calendar.app.google/kVwu5PdaiqCV8736A" target="_blank" rel="noopener noreferrer" className="flex items-center gap-2">
              <CalendarDays size={16} /> Ver calendario completo
            </a>
          </Button>

          {isLoading && <div className="flex items-center justify-center h-full"><Loader2 className="h-8 w-8 animate-spin text-emerald-600" /></div>}

          {!isLoading && selectedDay && availableSlots.length > 0 && (
            <div className="grid grid-cols-3 gap-2 overflow-y-auto max-h-64 pr-2">
              {availableSlots.map(slot => (
                <Button
                  key={slot}
                  variant={selectedSlot === slot ? 'default' : 'outline'}
                  onClick={() => setSelectedSlot(slot)}
                  className={`w-full ${selectedSlot === slot ? 'bg-emerald-600' : ''}`}
                >
                  {slot}
                </Button>
              ))}
            </div>
          )}

          {!isLoading && selectedDay && availableSlots.length === 0 && (
            <p className="text-center text-gray-500 mt-8">No hay horarios disponibles para este día. Por favor, elige otra fecha.</p>
          )}

          {!selectedDay && <p className="text-center text-gray-500 mt-8">Selecciona un día en el calendario para ver los horarios.</p>}

          {selectedSlot && (
            <div className="mt-auto pt-4 border-t">
              {/* Mini-form if no userData */}
              {(!userData || !userData.nombreCompleto || !userData.email) && (
                <div className="space-y-2 mb-4">
                  <p className="text-sm font-medium text-gray-700">Datos para la cita:</p>
                  <input
                    type="text"
                    placeholder="Nombre completo *"
                    value={miniForm.nombreCompleto}
                    onChange={(e) => setMiniForm(prev => ({ ...prev, nombreCompleto: e.target.value }))}
                    className="w-full px-3 py-2 border rounded text-sm"
                  />
                  <input
                    type="email"
                    placeholder="Email *"
                    value={miniForm.email}
                    onChange={(e) => setMiniForm(prev => ({ ...prev, email: e.target.value }))}
                    className="w-full px-3 py-2 border rounded text-sm"
                  />
                  <input
                    type="tel"
                    placeholder="Teléfono (opcional)"
                    value={miniForm.telefono}
                    onChange={(e) => setMiniForm(prev => ({ ...prev, telefono: e.target.value }))}
                    className="w-full px-3 py-2 border rounded text-sm"
                  />
                </div>
              )}

              <p className="font-semibold text-center mb-3">
                {format(selectedDay, 'PPP', { locale: es })} a las {selectedSlot}
              </p>

              {/* hCaptcha widget */}
              <div className="flex justify-center mb-3">
                <div ref={captchaContainerRef} />
              </div>

              {captchaToken && (
                <div className="flex items-center justify-center gap-1 text-xs text-emerald-600 mb-2">
                  <ShieldCheck className="h-3.5 w-3.5" /> Verificación completada
                </div>
              )}

              <Button
                onClick={handlePayAndBook}
                disabled={!isMiniFormValid() || !captchaToken}
                className="w-full bg-emerald-600 hover:bg-emerald-700 text-base py-5 disabled:opacity-50"
              >
                <CreditCard className="mr-2 h-5 w-5" />
                Pagar y Agendar ({formatPrice(CONSULTA_PRECIO)})
              </Button>
              <p className="text-xs text-center text-gray-400 mt-2">
                Pago seguro procesado por ePayco
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
