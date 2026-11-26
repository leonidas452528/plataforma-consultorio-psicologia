import React from 'react';
import { Helmet } from 'react-helmet-async';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Heart, Brain, Users, Shield } from 'lucide-react';

const Home = () => {
  const features = [
    {
      icon: Heart,
      title: 'Cuidado Personalizado',
      description: 'Atención individualizada adaptada a tus necesidades específicas'
    },
    {
      icon: Brain,
      title: 'Enfoque Integral',
      description: 'Tratamiento holístico que considera todos los aspectos de tu bienestar'
    },
    {
      icon: Users,
      title: 'Ambiente Seguro',
      description: 'Espacio confidencial y acogedor para tu proceso de sanación'
    },
    {
      icon: Shield,
      title: 'Profesionalismo',
      description: 'Años de experiencia y formación especializada en salud mental'
    }
  ];

  return (
    <>
      <Helmet>
        <title>Dra. Sandra Torres - Especialista en Salud Mental</title>
        <meta name="description" content="Especialista en salud mental con enfoque personalizado. Terapia profesional en un ambiente seguro y acogedor para tu bienestar emocional." />
        <meta property="og:title" content="Dra. Sandra Torres - Especialista en Salud Mental" />
        <meta property="og:description" content="Especialista en salud mental con enfoque personalizado. Terapia profesional en un ambiente seguro y acogedor para tu bienestar emocional." />
      </Helmet>

      <div className="pt-16">
        {/* Hero Section */}
        <section className="min-h-screen flex items-center justify-center px-4 relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-br from-emerald-50/50 to-blue-50/50"></div>
          
          <div className="max-w-6xl mx-auto grid lg:grid-cols-2 gap-12 items-center relative z-10">
            <motion.div
              initial={{ opacity: 0, x: -50 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.8 }}
              className="space-y-8"
            >
              <div className="space-y-4">
                <motion.h1
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.2 }}
                  className="text-5xl lg:text-6xl font-bold gradient-text"
                >
                  Tu Bienestar Mental es Nuestra Prioridad
                </motion.h1>
                
                <motion.p
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.4 }}
                  className="text-xl text-gray-600 leading-relaxed"
                >
                  Acompañamiento profesional y personalizado en tu camino hacia el equilibrio emocional y mental.
                </motion.p>
              </div>

              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.6 }}
                className="flex flex-col sm:flex-row gap-4"
              >
                <Link to="/actividad">
                  <Button className="bg-emerald-600 hover:bg-emerald-700 text-white px-8 py-3 text-lg rounded-full pulse-glow">
                    Comenzar Evaluación
                  </Button>
                </Link>
                <Link to="/acerca-de">
                  <Button variant="outline" className="border-emerald-600 text-emerald-600 hover:bg-emerald-50 px-8 py-3 text-lg rounded-full">
                    Conocer a la Doctora
                  </Button>
                </Link>
              </motion.div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, x: 50 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.8, delay: 0.2 }}
              className="relative"
            >
              <div className="floating-animation">
                <img  
                  className="w-full max-w-lg mx-auto rounded-3xl shadow-2xl"
                  alt="Doctora especialista en salud mental en consulta"
                 src="https://images.unsplash.com/photo-1675270714610-11a5cadcc7b3" />
              </div>
            </motion.div>
          </div>
        </section>

        {/* Features Section */}
        <section className="py-20 px-4">
          <div className="max-w-6xl mx-auto">
            <motion.div
              initial={{ opacity: 0, y: 50 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8 }}
              className="text-center mb-16"
            >
              <h2 className="text-4xl font-bold text-gray-800 mb-4">
                ¿Por Qué Elegir Nuestro Enfoque?
              </h2>
              <p className="text-xl text-gray-600 max-w-3xl mx-auto">
                Combinamos experiencia profesional con un trato humano y personalizado
              </p>
            </motion.div>

            <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
              {features.map((feature, index) => (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, y: 50 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.6, delay: index * 0.1 }}
                  className="glass-effect rounded-2xl p-6 text-center hover:shadow-xl transition-all duration-300"
                >
                  <div className="w-16 h-16 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <feature.icon className="h-8 w-8 text-emerald-600" />
                  </div>
                  <h3 className="text-xl font-semibold text-gray-800 mb-2">{feature.title}</h3>
                  <p className="text-gray-600">{feature.description}</p>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* CTA Section */}
        <section className="py-20 px-4 bg-gradient-to-r from-emerald-50 to-blue-50">
          <div className="max-w-4xl mx-auto text-center">
            <motion.div
              initial={{ opacity: 0, y: 50 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8 }}
              className="space-y-8"
            >
              <h2 className="text-4xl font-bold text-gray-800">
                Da el Primer Paso Hacia tu Bienestar
              </h2>
              <p className="text-xl text-gray-600">
                Estoy aquí para acompañarte en tu proceso de crecimiento personal y sanación emocional
              </p>
              <Link to="/actividad">
                <Button className="bg-emerald-600 hover:bg-emerald-700 text-white px-12 py-4 text-xl rounded-full pulse-glow">
                  Iniciar Evaluación Gratuita
                </Button>
              </Link>
            </motion.div>
          </div>
        </section>
      </div>
    </>
  );
};

export default Home;