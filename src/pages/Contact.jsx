import React, { useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { toast } from '@/components/ui/use-toast';
import { MapPin, Phone, Mail, Clock, Calendar, MessageCircle } from 'lucide-react';
import { AppointmentModal } from '@/components/AppointmentModal';
const Contact = () => {
  const contactInfo = [
    {
      icon: Phone,
      title: 'Teléfono',
      info: '+1 (555) 123-4567',
      description: 'Llamadas de lunes a viernes'
    },
    {
      icon: Mail,
      title: 'Correo Electrónico',
      info: 'dra.gonzalez@saludmental.com',
      description: 'Respuesta en 24 horas'
    },
    {
      icon: MapPin,
      title: 'Ubicación',
      info: 'Av. Principal 123, Centro Médico',
      description: 'Ciudad, País'
    },
    {
      icon: Clock,
      title: 'Horarios',
      info: 'Lun - Vie: 9:00 AM - 6:00 PM',
      description: 'Sáb: 9:00 AM - 2:00 PM'
    }
  ];

  const [showAppointmentModal, setShowAppointmentModal] = useState(false);

  const handleScheduleAppointment = () => {
    setShowAppointmentModal(true);
  };
  const handleQuickConsult = () => {
    // Aquí podrías abrir el chatbot flotante si lo deseas
    toast({ title: "Consulta Rápida", description: "Usa el asistente virtual en la esquina inferior derecha." });
  };

  return (
    <>
      <Helmet>
        <title>Contacto - Dra. Sandra Torres</title>
        <meta name="description" content="Ponte en contacto con la Dra. Sandra Torres. Información de ubicación, horarios y formas de comunicación para agendar tu cita de salud mental." />
        <meta property="og:title" content="Contacto - Dra. Sandra Torres" />
        <meta property="og:description" content="Ponte en contacto con la Dra. Sandra Torres. Información de ubicación, horarios y formas de comunicación para agendar tu cita de salud mental." />
      </Helmet>
      {showAppointmentModal && (
        <AppointmentModal onClose={() => setShowAppointmentModal(false)} />
      )}

      <div className="pt-16 min-h-screen">
        {/* Hero Section */}
        <section className="py-20 px-4">
          <div className="max-w-6xl mx-auto">
            <motion.div
              initial={{ opacity: 0, y: 50 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8 }}
              className="text-center mb-16"
            >
              <h1 className="text-5xl font-bold gradient-text mb-4">
                Ponte en Contacto
              </h1>
              <p className="text-xl text-gray-600 max-w-3xl mx-auto">
                Estoy aquí para ayudarte. Agenda tu cita o resuelve tus dudas
              </p>
            </motion.div>

            <div className="grid lg:grid-cols-2 gap-12">
              {/* Contact Information */}
              <motion.div
                initial={{ opacity: 0, x: -50 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.8, delay: 0.2 }}
                className="space-y-8"
              >
                <div>
                  <h2 className="text-3xl font-bold text-gray-800 mb-6">
                    Información de Contacto
                  </h2>
                  <div className="space-y-6">
                    {contactInfo.map((item, index) => (
                      <motion.div
                        key={index}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.4 + index * 0.1 }}
                        className="flex items-start space-x-4"
                      >
                        <div className="w-12 h-12 bg-emerald-100 rounded-full flex items-center justify-center flex-shrink-0">
                          <item.icon className="h-6 w-6 text-emerald-600" />
                        </div>
                        <div>
                          <h3 className="text-lg font-semibold text-gray-800">{item.title}</h3>
                          <p className="text-emerald-600 font-medium">{item.info}</p>
                          <p className="text-gray-600 text-sm">{item.description}</p>
                        </div>
                      </motion.div>
                    ))}
                  </div>
                </div>

                {/* Quick Actions */}
                <div className="space-y-4">
                  <h3 className="text-2xl font-bold text-gray-800">Acciones Rápidas</h3>
                  <div className="space-y-3">
                    <Button
                      onClick={handleScheduleAppointment}
                      className="w-full bg-emerald-600 hover:bg-emerald-700 text-white py-3 rounded-xl flex items-center justify-center space-x-2"
                    >
                      <Calendar className="h-5 w-5" />
                      <span>Agendar Cita</span>
                    </Button>
                    <Button
                      onClick={handleQuickConsult}
                      variant="outline"
                      className="w-full border-emerald-600 text-emerald-600 hover:bg-emerald-50 py-3 rounded-xl flex items-center justify-center space-x-2"
                    >
                      <MessageCircle className="h-5 w-5" />
                      <span>Consulta Rápida</span>
                    </Button>
                  </div>
                </div>
              </motion.div>

              {/* Map and Location */}
              <motion.div
                initial={{ opacity: 0, x: 50 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.8, delay: 0.4 }}
                className="space-y-8"
              >
                <Card className="glass-effect rounded-3xl p-8 shadow-2xl">
                  <h3 className="text-2xl font-bold text-gray-800 mb-6">Ubicación</h3>
                  
                  {/* Map Placeholder */}
                  <div className="w-full h-64 bg-gradient-to-br from-emerald-100 to-blue-100 rounded-2xl flex items-center justify-center mb-6">
                    <div className="text-center">
                      <MapPin className="h-12 w-12 text-emerald-600 mx-auto mb-2" />
                      <p className="text-gray-600">Mapa Interactivo</p>
                      <p className="text-sm text-gray-500">Centro Médico - Av. Principal 123</p>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <div>
                      <h4 className="font-semibold text-gray-800">Dirección Completa:</h4>
                      <p className="text-gray-600">
                        Av. Principal 123, Piso 5, Oficina 502<br />
                        Centro Médico Integral<br />
                        Ciudad, País 12345
                      </p>
                    </div>

                    <div>
                      <h4 className="font-semibold text-gray-800">Transporte Público:</h4>
                      <p className="text-gray-600">
                        Metro: Estación Centro Médico (Línea Verde)<br />
                        Autobús: Rutas 15, 23, 45
                      </p>
                    </div>

                    <div>
                      <h4 className="font-semibold text-gray-800">Estacionamiento:</h4>
                      <p className="text-gray-600">
                        Disponible en el edificio<br />
                        Primeras 2 horas gratuitas
                      </p>
                    </div>
                  </div>
                </Card>

                {/* Emergency Contact */}
                <Card className="glass-effect rounded-3xl p-6 shadow-xl border-2 border-red-200">
                  <h3 className="text-xl font-bold text-red-700 mb-4">Contacto de Emergencia</h3>
                  <p className="text-gray-700 mb-4">
                    Si estás experimentando una crisis de salud mental, por favor contacta:
                  </p>
                  <div className="space-y-2 text-sm">
                    <p><strong>Línea de Crisis 24/7:</strong> 1-800-CRISIS</p>
                    <p><strong>Emergencias:</strong> 911</p>
                    <p><strong>Chat de Crisis:</strong> crisis-chat.org</p>
                  </div>
                </Card>
              </motion.div>
            </div>
          </div>
        </section>

        {/* FAQ Section */}
        <section className="py-20 px-4 bg-gradient-to-r from-emerald-50 to-blue-50">
          <div className="max-w-4xl mx-auto">
            <motion.div
              initial={{ opacity: 0, y: 50 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8 }}
              className="text-center mb-12"
            >
              <h2 className="text-4xl font-bold text-gray-800 mb-4">Preguntas Frecuentes</h2>
              <p className="text-xl text-gray-600">Resolvemos tus dudas más comunes</p>
            </motion.div>

            <div className="space-y-6">
              {[
                {
                  question: '¿Cómo puedo agendar mi primera cita?',
                  answer: 'Puedes llamarnos directamente o usar nuestro sistema de citas en línea. La primera consulta incluye una evaluación inicial completa.'
                },
                {
                  question: '¿Qué debo esperar en mi primera sesión?',
                  answer: 'La primera sesión es una evaluación donde conoceremos tu historia, objetivos y diseñaremos un plan de tratamiento personalizado.'
                },
                {
                  question: '¿Manejan seguros médicos?',
                  answer: 'Trabajamos con la mayoría de seguros médicos. Te recomendamos verificar tu cobertura antes de la cita.'
                },
                {
                  question: '¿Ofrecen terapia en línea?',
                  answer: 'Sí, ofrecemos sesiones virtuales seguras para mayor comodidad y accesibilidad.'
                }
              ].map((faq, index) => (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.6, delay: index * 0.1 }}
                >
                  <Card className="glass-effect rounded-2xl p-6 hover:shadow-xl transition-all duration-300">
                    <h3 className="text-lg font-semibold text-gray-800 mb-3">{faq.question}</h3>
                    <p className="text-gray-600">{faq.answer}</p>
                  </Card>
                </motion.div>
              ))}
            </div>
          </div>
        </section>
      </div>
    </>
  );
};

export default Contact;