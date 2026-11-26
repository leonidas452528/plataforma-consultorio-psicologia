import React from 'react';
import { Helmet } from 'react-helmet-async';
import { motion } from 'framer-motion';
import { GraduationCap, Award, Users, Instagram, Linkedin, Mail } from 'lucide-react';

const About = () => {
  const education = [
    {
      degree: 'Doctorado en Psicología Clínica',
      institution: 'Universidad Nacional Autónoma',
      year: '2018'
    },
    {
      degree: 'Maestría en Terapia Cognitivo-Conductual',
      institution: 'Instituto de Psicología Aplicada',
      year: '2015'
    },
    {
      degree: 'Licenciatura en Psicología',
      institution: 'Universidad Central',
      year: '2013'
    }
  ];

  const experience = [
    {
      position: 'Directora de Salud Mental',
      company: 'Centro de Bienestar Integral',
      period: '2020 - Presente',
      description: 'Liderando un equipo multidisciplinario en el tratamiento de trastornos de ansiedad y depresión'
    },
    {
      position: 'Psicóloga Clínica Senior',
      company: 'Hospital General Metropolitano',
      period: '2018 - 2020',
      description: 'Especialización en terapia individual y grupal para adultos y adolescentes'
    },
    {
      position: 'Terapeuta Cognitivo-Conductual',
      company: 'Clínica de Salud Mental',
      period: '2015 - 2018',
      description: 'Tratamiento especializado en trastornos de ansiedad, depresión y trauma'
    }
  ];

  const socialLinks = [
    { icon: Instagram, url: '#', label: 'Instagram' },
    { icon: Linkedin, url: '#', label: 'LinkedIn' },
    { icon: Mail, url: '#', label: 'Email' }
  ];

  return (
    <>
      <Helmet>
        <title>Acerca de Mí - Dra. Sandra Torres</title>
        <meta name="description" content="Conoce a la Dra. Dra. Sandra Torres, especialista en salud mental con más de 10 años de experiencia en terapia cognitivo-conductual y bienestar emocional." />
        <meta property="og:title" content="Acerca de Mí - Dra.  Sandra Torres" />
        <meta property="og:description" content="Conoce a la Dra. Sandra Torres, especialista en salud mental con más de 10 años de experiencia en terapia cognitivo-conductual y bienestar emocional." />
      </Helmet>

      <div className="pt-16 min-h-screen">
        {/* Hero Section */}
        <section className="py-20 px-4">
          <div className="max-w-6xl mx-auto">
            <div className="grid lg:grid-cols-2 gap-12 items-center">
              <motion.div
                initial={{ opacity: 0, x: -50 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.8 }}
                className="space-y-8"
              >
                <div>
                  <motion.h1
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.2 }}
                    className="text-5xl font-bold gradient-text mb-4"
                  >
                    Dra. Sandra Torres
                  </motion.h1>
                  <motion.p
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.4 }}
                    className="text-xl text-emerald-600 font-medium"
                  >
                    Especialista en Salud Mental y Bienestar Emocional
                  </motion.p>
                </div>

                <motion.p
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.6 }}
                  className="text-lg text-gray-700 leading-relaxed"
                >
                  Mi misión es acompañarte en tu camino hacia el bienestar emocional y mental. 
                  Creo firmemente que cada persona tiene la capacidad de sanar y crecer, y mi 
                  enfoque se centra en crear un espacio seguro donde puedas explorar, entender 
                  y transformar tus experiencias.
                </motion.p>

                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.8 }}
                  className="flex space-x-4"
                >
                  {socialLinks.map((social, index) => (
                    <a
                      key={index}
                      href={social.url}
                      className="w-12 h-12 bg-emerald-100 rounded-full flex items-center justify-center text-emerald-600 hover:bg-emerald-200 transition-colors duration-300"
                      aria-label={social.label}
                    >
                      <social.icon className="h-6 w-6" />
                    </a>
                  ))}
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
                    className="w-full max-w-md mx-auto rounded-3xl shadow-2xl"
                    alt="Dra. Sandra Torres, especialista en salud mental"
                   src="https://images.unsplash.com/photo-1675270714610-11a5cadcc7b3" />
                </div>
              </motion.div>
            </div>
          </div>
        </section>

        {/* Specialization Section */}
        <section className="py-20 px-4 bg-gradient-to-r from-emerald-50 to-blue-50">
          <div className="max-w-4xl mx-auto text-center">
            <motion.div
              initial={{ opacity: 0, y: 50 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8 }}
              className="space-y-8"
            >
              <h2 className="text-4xl font-bold text-gray-800">Mi Especialización</h2>
              <div className="glass-effect rounded-3xl p-8">
                <p className="text-lg text-gray-700 leading-relaxed">
                  Me especializo en <strong>Terapia Cognitivo-Conductual</strong> y <strong>Psicología Positiva</strong>, 
                  con un enfoque particular en el tratamiento de trastornos de ansiedad, depresión, 
                  estrés postraumático y desarrollo personal. Mi metodología integra técnicas 
                  basadas en evidencia científica con un enfoque humanista que honra la 
                  singularidad de cada persona.
                </p>
              </div>
            </motion.div>
          </div>
        </section>

        {/* Education Section */}
        <section className="py-20 px-4">
          <div className="max-w-6xl mx-auto">
            <motion.div
              initial={{ opacity: 0, y: 50 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8 }}
              className="text-center mb-16"
            >
              <h2 className="text-4xl font-bold text-gray-800 mb-4">Formación Académica</h2>
              <p className="text-xl text-gray-600">Educación continua y especializada</p>
            </motion.div>

            <div className="grid md:grid-cols-3 gap-8">
              {education.map((edu, index) => (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, y: 50 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.6, delay: index * 0.1 }}
                  className="glass-effect rounded-2xl p-6 text-center hover:shadow-xl transition-all duration-300"
                >
                  <div className="w-16 h-16 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <GraduationCap className="h-8 w-8 text-emerald-600" />
                  </div>
                  <h3 className="text-lg font-semibold text-gray-800 mb-2">{edu.degree}</h3>
                  <p className="text-gray-600 mb-2">{edu.institution}</p>
                  <span className="text-emerald-600 font-medium">{edu.year}</span>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* Experience Section */}
        <section className="py-20 px-4 bg-gradient-to-r from-blue-50 to-emerald-50">
          <div className="max-w-6xl mx-auto">
            <motion.div
              initial={{ opacity: 0, y: 50 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8 }}
              className="text-center mb-16"
            >
              <h2 className="text-4xl font-bold text-gray-800 mb-4">Experiencia Profesional</h2>
              <p className="text-xl text-gray-600">Más de 10 años dedicados al cuidado de la salud mental</p>
            </motion.div>

            <div className="space-y-8">
              {experience.map((exp, index) => (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, x: index % 2 === 0 ? -50 : 50 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.6, delay: index * 0.1 }}
                  className="glass-effect rounded-2xl p-8 hover:shadow-xl transition-all duration-300"
                >
                  <div className="flex items-start space-x-4">
                    <div className="w-12 h-12 bg-emerald-100 rounded-full flex items-center justify-center flex-shrink-0">
                      <Award className="h-6 w-6 text-emerald-600" />
                    </div>
                    <div className="flex-1">
                      <h3 className="text-xl font-semibold text-gray-800 mb-1">{exp.position}</h3>
                      <p className="text-emerald-600 font-medium mb-2">{exp.company}</p>
                      <p className="text-gray-500 text-sm mb-3">{exp.period}</p>
                      <p className="text-gray-700">{exp.description}</p>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        </section>
      </div>
    </>
  );
};

export default About;