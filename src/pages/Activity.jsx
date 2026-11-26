import React, { useState, useRef, useEffect } from 'react';
import { Helmet } from 'react-helmet-async';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card } from '@/components/ui/card';
import { toast } from '@/components/ui/use-toast';
import { User, Phone, Mail, Calendar, FileText, CheckCircle, Download } from 'lucide-react';
// --- Diario de Gratitud: Slider horizontal ---
import { AppointmentModal } from '@/components/AppointmentModal';
import { API_URL } from '@/lib/api';

const gratitudSteps = [
  {
    title: '1. Elige un formato',
    text: 'Puedes usar un cuaderno, una app, o notas digitales. Lo importante es que sea cómodo para ti.',
  img: 'https://images.unsplash.com/photo-1515378791036-0648a3ef77b2?auto=format&fit=crop&w=400&q=80'
  },
  {
    title: '2. Establece un momento del día',
    text: 'Busca un momento específico, como antes de dormir, para escribir en tu diario.',
  img: 'https://images.unsplash.com/photo-1464983953574-0892a716854b?auto=format&fit=crop&w=400&q=80'
  },
  {
    title: '3. Comienza con tres cosas',
    text: 'Escribe tres cosas por las que estés agradecido/a hoy. Pueden ser grandes o pequeñas.',
  img: 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=400&q=80'
  },
  {
    title: '4. Sé específico/a',
    text: 'Por ejemplo: "Estoy agradecido por la cena que compartí con mi familia" en vez de "Estoy agradecido por mi familia".',
  img: 'https://images.unsplash.com/photo-1519125323398-675f0ddb6308?auto=format&fit=crop&w=400&q=80'
  },
  {
    title: '5. Añade detalles',
    text: 'Profundiza en tu reflexión, describe por qué eso es importante para ti.',
  img: 'https://images.unsplash.com/photo-1465101046530-73398c7f28ca?auto=format&fit=crop&w=400&q=80'
  },
  {
    title: '6. Sé constante pero flexible',
    text: 'Intenta escribir a diario, pero no te castigues si algún día no puedes hacerlo.',
  img: 'https://images.unsplash.com/photo-1503676382389-4809596d5290?auto=format&fit=crop&w=400&q=80'
  }
];

function GratitudSlider({ onClose }) {
  const [slide, setSlide] = useState(0);
  const prevSlide = useRef(slide);
  const [animDirection, setAnimDirection] = useState(0); // -1: izquierda, 1: derecha

  const handlePrev = () => {
    setAnimDirection(-1);
    setSlide(s => Math.max(0, s - 1));
  };
  const handleNext = () => {
    setAnimDirection(1);
    setSlide(s => Math.min(gratitudSteps.length - 1, s + 1));
  };

  useEffect(() => {
    prevSlide.current = slide;
  }, [slide]);

  return (
    <div className="flex flex-col items-center gap-6">
      <h3 className="text-3xl font-extrabold text-emerald-700 mb-2 drop-shadow">Diario de Gratitud</h3>
      <p className="text-lg text-gray-700 text-center max-w-2xl mx-auto mb-2">Llevar un diario de gratitud puede ayudarte a mejorar tu bienestar emocional. Usa las flechas para ver los pasos recomendados:</p>
      <div className="relative w-full max-w-lg flex items-center justify-center">
        <button
          className="absolute left-0 top-1/2 -translate-y-1/2 bg-emerald-100 hover:bg-emerald-200 text-emerald-700 shadow-lg rounded-full p-1 text-xl opacity-60 hover:opacity-90 disabled:opacity-30 transition"
          style={{width: 38, height: 38}}
          onClick={handlePrev}
          disabled={slide === 0}
          aria-label="Anterior"
        >
          &#8592;
        </button>
        <div className="w-full px-4 py-8 bg-gradient-to-br from-emerald-50 via-white to-emerald-100 rounded-3xl shadow-2xl border flex flex-col items-center min-h-[260px] overflow-hidden relative" role="region" aria-live="polite">
          <AnimatePresence initial={false} custom={animDirection}>
            <motion.div
              key={slide}
              custom={animDirection}
              variants={{
                enter: (direction) => ({ x: direction > 0 ? '100%' : '-100%', opacity: 0 }),
                center: { x: '0%', opacity: 1 },
                exit: (direction) => ({ x: direction < 0 ? '100%' : '-100%', opacity: 0 }),
              }}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ duration: 0.3, ease: 'easeInOut' }}
              className="absolute inset-0 flex flex-col items-center justify-center p-4"
            >
              <img src={gratitudSteps[slide].img} alt={gratitudSteps[slide].title} className="w-28 h-28 object-cover rounded-2xl mb-4 shadow-md border border-emerald-100" loading="lazy" />
              <h4 className="text-2xl font-bold mb-2 text-emerald-800 drop-shadow-sm">{gratitudSteps[slide].title}</h4>
              <p className="text-gray-700 text-center text-lg">{gratitudSteps[slide].text}</p>
            </motion.div>
          </AnimatePresence>
        </div>
        <button
          className="absolute right-0 top-1/2 -translate-y-1/2 bg-emerald-100 hover:bg-emerald-200 text-emerald-700 shadow-lg rounded-full p-1 text-xl opacity-60 hover:opacity-90 disabled:opacity-30 transition"
          style={{width: 38, height: 38}}
          onClick={handleNext}
          disabled={slide === gratitudSteps.length - 1}
          aria-label="Siguiente"
        >
          &#8594;
        </button>
      </div>
      <div className="flex gap-2 mt-2">
        {gratitudSteps.map((_, idx) => (
          <span
            key={idx}
            className={`inline-block w-3 h-3 rounded-full transition-all duration-300 border-2 ${idx === slide ? 'bg-emerald-500 border-emerald-700 scale-125 shadow' : 'bg-gray-200 border-gray-300'}`}
          ></span>
        ))}
      </div>
      <Button variant="outline" className="border-emerald-400 text-emerald-700 hover:bg-emerald-50 mt-4 font-semibold" onClick={onClose}>
        Volver
      </Button>
    </div>
  );
}

// --- Trivia interactiva sobre salud mental ---

const triviaQuestions = [
  {
    question: '¿Cuál es el porcentaje estimado de personas que viven con un trastorno mental a nivel mundial?',
    options: ['5%', '10%', '20%', '30%'],
    answer: 2,
    explanation: 'Según la OMS, aproximadamente 1 de cada 5 personas (20%) vive con un trastorno mental.'
  },
  {
    question: '¿Qué actividad ayuda a mejorar el bienestar emocional?',
    options: ['Dormir menos', 'Aislarse', 'Practicar gratitud', 'Evitar hablar de emociones'],
    answer: 2,
    explanation: 'Practicar gratitud es una estrategia recomendada para el bienestar emocional.'
  },
  {
    question: '¿Cuál de los siguientes NO es un profesional de la salud mental?',
    options: ['Psicólogo', 'Psiquiatra', 'Ingeniero', 'Terapeuta ocupacional'],
    answer: 2,
    explanation: 'Ingeniero no es un profesional de la salud mental.'
  }
];

function TriviaGame() {
  const [step, setStep] = useState(0);
  const [score, setScore] = useState(0);
  const [selected, setSelected] = useState(null);
  const [showResult, setShowResult] = useState(false);
  const [answers, setAnswers] = useState([]);

  const handleOption = (idx) => {
    setSelected(idx);
  };

  const handleNext = () => {
    if (selected === null) return;
    const correct = triviaQuestions[step].answer === selected;
    setScore((s) => s + (correct ? 1 : 0));
    setAnswers((a) => [...a, { selected, correct }]);
    setSelected(null);
    if (step + 1 < triviaQuestions.length) {
      setStep(step + 1);
    } else {
      setShowResult(true);
    }
  };

  const handleRestart = () => {
    setStep(0);
    setScore(0);
    setSelected(null);
    setShowResult(false);
    setAnswers([]);
  };

  if (showResult) {
    return (
      <div className="space-y-4">
        <h4 className="text-xl font-bold">¡Trivia finalizada!</h4>
        <p className="text-lg">
          Puntaje: {score} / {triviaQuestions.length}
        </p>
        <div className="overflow-x-auto">
          <table className="min-w-full text-left border mt-2">
            <thead>
              <tr>
                <th className="px-2 py-1 border">Pregunta</th>
                <th className="px-2 py-1 border">Tu respuesta</th>
                <th className="px-2 py-1 border">Correcta</th>
              </tr>
            </thead>
            <tbody>
              {triviaQuestions.map((q, i) => (
                <tr key={i}>
                  <td className="px-2 py-1 border">{q.question}</td>
                  <td className="px-2 py-1 border">
                    {q.options[answers[i]?.selected] || "-"}
                  </td>
                  <td className="px-2 py-1 border">{q.options[q.answer]}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Button
          className="bg-green-600 hover:bg-green-700 text-white rounded-xl"
          onClick={handleRestart}
        >
          Jugar de nuevo
        </Button>
      </div>
    );
  }

  const q = triviaQuestions[step];
  return (
    <div className="space-y-4">
      <h4 className="text-lg font-semibold">{q.question}</h4>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
        {q.options.map((opt, idx) => (
          <Button
            key={idx}
            className={`w-full ${
              selected === idx
                ? "bg-green-500 text-white"
                : "bg-gray-200 text-gray-800"
            }`}
            onClick={() => handleOption(idx)}
          >
            {opt}
          </Button>
        ))}
      </div>
      {selected !== null && (
        <div className="text-sm text-gray-600 mt-2">{q.explanation}</div>
      )}
      <Button
        className="bg-blue-600 hover:bg-blue-700 text-white rounded-xl mt-2"
        onClick={handleNext}
      >
        {step + 1 === triviaQuestions.length ? "Finalizar" : "Siguiente"}
      </Button>
    </div>

  );
}

// --- Fin trivia interactiva ---

const Activity = () => {
  const [currentStep, setCurrentStep] = useState('form');
  const [formData, setFormData] = useState(() => {
    try {
      const storedData = localStorage.getItem('userData');
      return storedData ? JSON.parse(storedData) : {
        nombreCompleto: '',
        edad: '',
        telefono: '',
        email: '',
        motivoConsulta: '',
        genero: '',
        profesion: '',
        facultad: '',
        semestre: '',
        estrato: ''
      };
    } catch (error) {
      console.error("Error al leer de localStorage:", error);
      return {
        nombreCompleto: '',
        edad: '',
        telefono: '',
        email: '',
        motivoConsulta: '',
        genero: '',
        profesion: '',
        facultad: '',
        semestre: '',
        estrato: ''
      };
    }
  });

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    console.log("Iniciando envío de formulario...");
    console.log("Datos a enviar:", formData);
    if (!formData.nombreCompleto || !formData.edad || !formData.telefono || !formData.email) {
      toast({
        title: "Campos requeridos",
        description: "Por favor completa todos los campos obligatorios",
        variant: "destructive"
      });
      return;
    }

    try {
      const response = await fetch(`${API_URL}/api/submit`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(formData),
      });

      if (!response.ok) {
        throw new Error('Error al enviar los datos al servidor.');
      }

      const result = await response.json();
      if (result.success) {
        console.log("Respuesta del servidor:", result.message);
        // Guardar en localStorage solo si el backend tuvo éxito
        localStorage.setItem('userData', JSON.stringify(formData));
        toast({
          title: "¡Información guardada!",
          description: "Tus datos han sido registrados correctamente"
        });
        setCurrentStep('evaluation');
      } else {
        throw new Error(result.error || 'Error desconocido del servidor.');
      }
    } catch (error) {
      console.error("Error en handleSubmit:", error);
      toast({
        title: "Error al guardar",
        description: "No se pudieron guardar tus datos. Inténtalo de nuevo.",
        variant: "destructive"
      });
    }
  };

  // Redirección a video de respiración profunda
  const handleRespiracionProfunda = () => {
    window.open('https://www.youtube.com/watch?v=8vkYJf8DOsc', '_blank');
  };

  // Estado para el mentalState seleccionado
  const [mentalState, setMentalState] = useState(null);
  const [showTriviaModal, setShowTriviaModal] = useState(false);
  const [showAppointmentModal, setShowAppointmentModal] = useState(false);

  const handleDownloadData = () => {
    try {
      const userData = localStorage.getItem('userData');
      if (userData) {
        const blob = new Blob([userData], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'mis-datos-dra-maria-gonzalez.json';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        toast({
          title: "¡Descarga completada!",
          description: "Tus datos han sido descargados exitosamente."
        });
      } else {
        toast({
          title: "No hay datos para descargar",
          description: "Por favor, completa el formulario primero.",
          variant: "destructive"
        });
      }
    } catch (error) {
      toast({
        title: "Error al descargar",
        description: "Hubo un problema al intentar descargar tus datos.",
        variant: "destructive"
      });
      console.error("Error al descargar datos:", error);
    }
  };

  return (
    <>
      <Helmet>
        <title>Evaluación y Actividades - Dra. Sandra Torres</title>
        <meta name="description" content="Inicia tu proceso de evaluación psicológica con la Dra. Sandra Torres. Formulario seguro y confidencial para comenzar tu camino hacia el bienestar." />
        <meta property="og:title" content="Evaluación y Actividades - Dra. Sandra Torres" />
        <meta property="og:description" content="Inicia tu proceso de evaluación psicológica con la Dra. Sandra Torres. Formulario seguro y confidencial para comenzar tu camino hacia el bienestar." />
      </Helmet>

      <div className="pt-16 min-h-screen">
        <section className="py-20 px-4">
          <div className="max-w-4xl mx-auto">
            <motion.div
              initial={{ opacity: 0, y: 50 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8 }}
              className="text-center mb-12"
            >
              <h1 className="text-5xl font-bold gradient-text mb-4">
                Evaluación e Intervenciones
              </h1>
              <p className="text-xl text-gray-600 max-w-3xl mx-auto">
                Comienza tu proceso de bienestar emocional con una evaluación personalizada
              </p>
            </motion.div>

            {currentStep === 'form' && (
              <motion.div
                initial={{ opacity: 0, y: 50 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.2 }}
              >
                <Card className="glass-effect rounded-3xl p-8 shadow-2xl">
                  <div className="text-center mb-8">
                    <h2 className="text-3xl font-bold text-gray-800 mb-4">
                      Datos del Usuario
                    </h2>
                    <p className="text-gray-600">
                      Por favor completa la siguiente información para personalizar tu experiencia
                    </p>
                  </div>

                  <form onSubmit={handleSubmit} className="space-y-6">
                    <div className="grid md:grid-cols-2 gap-6">
                      {/* Nombre Completo */}
                      <div className="space-y-2">
                        <Label htmlFor="nombreCompleto" className="text-gray-700 font-medium">
                          Nombre Completo *
                        </Label>
                        <div className="relative">
                          <User className="absolute left-3 top-3 h-5 w-5 text-gray-400" />
                          <Input
                            id="nombreCompleto"
                            name="nombreCompleto"
                            value={formData.nombreCompleto}
                            onChange={handleInputChange}
                            placeholder="Tu nombre completo"
                            className="pl-10 h-12 rounded-xl border-gray-200 focus:border-emerald-500"
                            required
                          />
                        </div>
                      </div>

                      {/* Edad */}
                      <div className="space-y-2">
                        <Label htmlFor="edad" className="text-gray-700 font-medium">
                          Edad *
                        </Label>
                        <div className="relative">
                          <Calendar className="absolute left-3 top-3 h-5 w-5 text-gray-400" />
                          <Input
                            id="edad"
                            name="edad"
                            type="number"
                            value={formData.edad}
                            onChange={handleInputChange}
                            placeholder="Tu edad"
                            className="pl-10 h-12 rounded-xl border-gray-200 focus:border-emerald-500"
                            required
                          />
                        </div>
                      </div>

                      {/* Género */}
                      <div className="space-y-2">
                        <Label htmlFor="genero" className="text-gray-700 font-medium">
                          Género *
                        </Label>
                        <select
                          id="genero"
                          name="genero"
                          value={formData.genero}
                          onChange={handleInputChange}
                          className="h-12 rounded-xl border-gray-200 focus:border-emerald-500 w-full px-3"
                          required
                        >
                          <option value="">Selecciona tu género</option>
                          <option value="hombre">Hombre</option>
                          <option value="mujer">Mujer</option>
                          <option value="otro">Otro</option>
                        </select>
                      </div>

                      {/* Profesión */}
                      <div className="space-y-2">
                        <Label htmlFor="profesion" className="text-gray-700 font-medium">
                          Profesión *
                        </Label>
                        <select
                          id="profesion"
                          name="profesion"
                          value={formData.profesion}
                          onChange={handleInputChange}
                          className="h-12 rounded-xl border-gray-200 focus:border-emerald-500 w-full px-3"
                          required
                        >
                          <option value="">Selecciona tu profesión</option>
                          <option value="medico">Médico</option>
                          <option value="estudiante">Estudiante</option>
                          <option value="ingeniero">Ingeniero</option>
                          <option value="abogado">Abogado</option>
                          <option value="psicologo">Psicólogo</option>
                          <option value="enfermero">Enfermero</option>
                          <option value="docente">Docente</option>
                          <option value="administrador">Administrador</option>
                          <option value="contador">Contador</option>
                          <option value="otro">Otro</option>
                        </select>
                      </div>

                      {/* Teléfono */}
                      <div className="space-y-2">
                        <Label htmlFor="telefono" className="text-gray-700 font-medium">
                          Teléfono *
                        </Label>
                        <div className="relative">
                          <Phone className="absolute left-3 top-3 h-5 w-5 text-gray-400" />
                          <Input
                            id="telefono"
                            name="telefono"
                            type="tel"
                            value={formData.telefono}
                            onChange={handleInputChange}
                            placeholder="Tu número de teléfono"
                            className="pl-10 h-12 rounded-xl border-gray-200 focus:border-emerald-500"
                            required
                          />
                        </div>
                      </div>

                      {/* Correo Electrónico */}
                      <div className="space-y-2">
                        <Label htmlFor="email" className="text-gray-700 font-medium">
                          Correo Electrónico *
                        </Label>
                        <div className="relative">
                          <Mail className="absolute left-3 top-3 h-5 w-5 text-gray-400" />
                          <Input
                            id="email"
                            name="email"
                            type="email"
                            value={formData.email}
                            onChange={handleInputChange}
                            placeholder="tu@email.com"
                            className="pl-10 h-12 rounded-xl border-gray-200 focus:border-emerald-500"
                            required
                          />
                        </div>
                      </div>

                      {/* Estrato */}
                      <div className="space-y-2">
                        <Label htmlFor="estrato" className="text-gray-700 font-medium">
                          Estrato *
                        </Label>
                        <select
                          id="estrato"
                          name="estrato"
                          value={formData.estrato}
                          onChange={handleInputChange}
                          className="h-12 rounded-xl border-gray-200 focus:border-emerald-500 w-full px-3"
                          required
                        >
                          <option value="">Selecciona tu estrato</option>
                          <option value="1">1</option>
                          <option value="2">2</option>
                          <option value="3">3</option>
                          <option value="4">4</option>
                          <option value="5">5</option>
                          <option value="6">6</option>
                        </select>
                      </div>
                    </div>

                    {/* Si la profesión es estudiante, mostrar facultad y semestre */}
                    {formData.profesion === 'estudiante' && (
                      <div className="grid md:grid-cols-2 gap-6">
                        <div className="space-y-2">
                          <Label htmlFor="facultad" className="text-gray-700 font-medium">
                            Facultad *
                          </Label>
                          <select
                            id="facultad"
                            name="facultad"
                            value={formData.facultad}
                            onChange={handleInputChange}
                            className="h-12 rounded-xl border-gray-200 focus:border-emerald-500 w-full px-3"
                            required
                          >
                            <option value="">Selecciona tu facultad</option>
                            <option value="medicina">Medicina</option>
                            <option value="ingenieria_sistemas">Ingeniería en Sistemas</option>
                            <option value="ingenieria_industrial">Ingeniería Industrial</option>
                            <option value="derecho">Derecho</option>
                            <option value="psicologia">Psicología</option>
                            <option value="enfermeria">Enfermería</option>
                            <option value="administracion">Administración</option>
                            <option value="contaduria">Contaduría</option>
                            <option value="otra">Otra</option>
                          </select>
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="semestre" className="text-gray-700 font-medium">
                            Semestre *
                          </Label>
                          <Input
                            id="semestre"
                            name="semestre"
                            type="number"
                            min="1"
                            max="12"
                            value={formData.semestre}
                            onChange={handleInputChange}
                            placeholder="Ej: 1, 2, 3..."
                            className="h-12 rounded-xl border-gray-200 focus:border-emerald-500 px-3"
                            required
                          />
                        </div>
                      </div>
                    )}

                    <div className="space-y-2">
                      <Label htmlFor="motivoConsulta" className="text-gray-700 font-medium">
                        Motivo de Consulta (Opcional)
                      </Label>
                      <div className="relative">
                        <FileText className="absolute left-3 top-3 h-5 w-5 text-gray-400" />
                        <Textarea
                          id="motivoConsulta"
                          name="motivoConsulta"
                          value={formData.motivoConsulta}
                          onChange={handleInputChange}
                          placeholder="Cuéntanos brevemente qué te trae aquí..."
                          className="pl-10 pt-3 min-h-[120px] rounded-xl border-gray-200 focus:border-emerald-500 resize-none"
                        />
                      </div>
                    </div>

                    <div className="text-center pt-6">
                      <Button
                        type="submit"
                        className="bg-emerald-600 hover:bg-emerald-700 text-white px-12 py-4 text-lg rounded-full pulse-glow"
                      >
                        Continuar con la Evaluación
                      </Button>
                    </div>
                  </form>
                </Card>
              </motion.div>
            )}

            {currentStep === 'evaluation' && (
              <motion.div
                initial={{ opacity: 0, y: 50 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6 }}
                className="text-center space-y-8"
              >
                <Card className="glass-effect rounded-3xl p-8 shadow-2xl">
                  <div className="space-y-6">
                    <div className="w-20 h-20 bg-emerald-100 rounded-full flex items-center justify-center mx-auto">
                      <CheckCircle className="h-10 w-10 text-emerald-600" />
                    </div>
                    <div>
                      <h2 className="text-3xl font-bold text-gray-800 mb-4">
                        ¡Información Registrada Exitosamente!
                      </h2>
                      <p className="text-lg text-gray-600 mb-8">
                        Hola {formData.nombreCompleto}, gracias por confiar en nosotros. 
                        Ahora puedes realizar una autoevaluación de tu estado mental y acceder a actividades personalizadas.
                      </p>
                    </div>

                    {/* Selección de estado mental */}
                    {!mentalState && (
                      <div className="space-y-4">
                        <h3 className="text-xl font-semibold text-gray-800 mb-2">Selecciona tu estado mental actual:</h3>
                        <div className="grid md:grid-cols-2 gap-4">
                          <Button className="bg-red-600 hover:bg-red-700 text-white rounded-xl" onClick={() => setMentalState('muy_negativo')}>
                            Muy Negativo
                          </Button>
                          <Button className="bg-orange-500 hover:bg-orange-600 text-white rounded-xl" onClick={() => setMentalState('negativo')}>
                            Negativo
                          </Button>
                          <Button className="bg-gray-400 hover:bg-gray-500 text-white rounded-xl" onClick={() => setMentalState('neutro')}>
                            Neutro
                          </Button>
                          <Button className="bg-green-600 hover:bg-green-700 text-white rounded-xl" onClick={() => setMentalState('positivo')}>
                            Positivo
                          </Button>
                        </div>
                      </div>
                    )}

                    {/* Estado Mental Muy Negativo */}
                    {mentalState === 'muy_negativo' && (
                      <div className="space-y-6">
                        <h3 className="text-2xl font-bold text-red-700">Estado Mental Muy Negativo</h3>
                        <p className="text-lg text-gray-700">
                          Sabemos que puedes estar pasando por un momento difícil. No estás solo/a. Te recomendamos agendar una cita para recibir apoyo profesional.
                        </p>
                        <Button className="bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl" onClick={() => setShowAppointmentModal(true)}>
                          Agendar Cita
                        </Button>
                        <Button variant="outline" className="border-gray-400 text-gray-600 hover:bg-gray-100" onClick={() => setMentalState(null)}>
                          Volver
                        </Button>
                        {showAppointmentModal && (
                          <AppointmentModal userData={formData} onClose={() => setShowAppointmentModal(false)} />
                        )}
                      </div>
                    )}
                    
                    {/* Estado Mental Negativo */}
                    {mentalState === 'negativo' && (
                      <div className="space-y-6">
                        <h3 className="text-2xl font-bold text-orange-700">Estado Mental Negativo</h3>
                        <p className="text-lg text-gray-700">
                          Entendemos que te sientas así. A veces, un simple ejercicio de respiración puede marcar una gran diferencia. Te sugerimos probar esta técnica de respiración profunda.
                        </p>
                        <Button className="bg-purple-600 hover:bg-purple-700 text-white rounded-xl" onClick={handleRespiracionProfunda}>
                          Ver ejercicio de respiración profunda
                        </Button>
                        <Button variant="outline" className="border-gray-400 text-gray-600 hover:bg-gray-100" onClick={() => setMentalState(null)}>
                          Volver
                        </Button>
                      </div>
                    )}
                    
                    {/* Estado Mental Neutro - Diario de Gratitud con Slider */}
                    {mentalState === 'neutro' && (
                      <GratitudSlider onClose={() => setMentalState(null)} />
                    )}




                  

                    {/* Estado Mental Positivo */}
                    {mentalState === 'positivo' && (
                      <div className="space-y-6">
                        <h3 className="text-2xl font-bold text-green-700">Trivia Interactiva</h3>
                        <p className="text-lg text-gray-700">¡Pon a prueba tus conocimientos sobre salud mental! Responde la siguiente trivia y compite en la tabla de clasificación.</p>
                        <Button className="bg-green-600 hover:bg-green-700 text-white rounded-xl" onClick={() => setShowTriviaModal(true)}>
                          Iniciar Trivia
                        </Button>
                        <Button variant="outline" onClick={() => setMentalState(null)}>
                          Volver
                        </Button>
                        {/* Modal de trivia */}
                        {showTriviaModal && (
                          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
                            <div className="bg-white rounded-2xl shadow-2xl p-6 max-w-lg w-full relative">
                              <button className="absolute top-2 right-4 text-2xl" onClick={() => setShowTriviaModal(false)}>&times;</button>
                              <TriviaGame />
                            </div>
                          </div>
                        )}
                      </div>
                    )}

                    <div className="pt-6 flex flex-col sm:flex-row gap-4 justify-center">
                      <Button
                        onClick={() => setCurrentStep('form')}
                        variant="outline"
                        className="border-emerald-600 text-emerald-600 hover:bg-emerald-50 px-8 py-3 rounded-full"
                      >
                        Editar Información Personal
                      </Button>
                      <Button
                        onClick={handleDownloadData}
                        className="bg-blue-500 hover:bg-blue-600 text-white px-8 py-3 rounded-full flex items-center justify-center space-x-2"
                      >
                        <Download className="h-5 w-5" />
                        <span>Descargar Mis Datos</span>
                      </Button>
                    </div>
                  </div>
                </Card>
              </motion.div>
            )}

          </div>
        </section>
      </div>
    </>
  );
}

export default Activity;
