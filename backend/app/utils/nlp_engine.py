"""Motor NLP ligero para clasificación de intenciones del chatbot"""

from difflib import SequenceMatcher


class NLPEngine:
    def __init__(self):
        self.intenciones = {
            'cita': {
                'palabras_clave': ['cita', 'consulta', 'agendar', 'reservar', 'horario', 'disponible', 'cuando'],
                'respuesta': 'Para agendar una cita, por favor completa el formulario en la página principal o llama al teléfono de contacto.'
            },
            'informacion': {
                'palabras_clave': ['quien', 'dra', 'doctor', 'especialidad', 'experiencia', 'acerca', 'psicologa'],
                'respuesta': 'La Dra. Sandra Torres es psicóloga especialista con amplia experiencia en el área clínica. Estoy aquí para ayudarte a agendar tu consulta.'
            },
            'ubicacion': {
                'palabras_clave': ['donde', 'ubicacion', 'direccion', 'telefono', 'horario', 'contacto'],
                'respuesta': 'Puedes encontrar la información de contacto y ubicación en la sección de Contacto de nuestra página web.'
            },
            'sintomas': {
                'palabras_clave': ['duele', 'dolor', 'sintoma', 'enfermo', 'siento', 'tengo', 'fiebre', 'ansiedad', 'depresion', 'triste', 'estres'],
                'respuesta': 'Entiendo que estás pasando por un momento difícil. Te recomiendo agendar una cita con la Dra. Sandra para una evaluación profesional. ¿Te ayudo con eso?'
            },
            'medicamentos': {
                'palabras_clave': ['medicamento', 'pastilla', 'receta', 'prescripcion', 'medicina'],
                'respuesta': 'La información sobre medicamentos debe consultarse directamente con la doctora en una cita. No podemos recomendar medicamentos sin diagnóstico profesional.'
            },
            'saludo': {
                'palabras_clave': ['hola', 'buenos', 'hey', 'buenas', 'que tal', 'como esta'],
                'respuesta': '¡Hola! Bienvenido al consultorio de la Dra. Sandra Torres. ¿En qué puedo ayudarte hoy?'
            },
            'precio': {
                'palabras_clave': ['precio', 'costo', 'cuanto', 'valor', 'tarifa', 'cobran', 'pago'],
                'respuesta': 'Para información sobre tarifas y costos de las consultas, te recomiendo contactar directamente al consultorio a través del formulario de contacto.'
            }
        }
        self.respuesta_default = (
            'No entiendo muy bien tu pregunta. ¿Podrías reformularla? '
            'Puedo ayudarte con información sobre citas, el consultorio, síntomas, o cualquier duda general.'
        )

    def _limpiar_texto(self, texto):
        return texto.lower().strip().replace('¿', '').replace('?', '').replace('!', '').replace('¡', '')

    def _calcular_similitud(self, texto, referencias):
        texto_limpio = self._limpiar_texto(texto)
        max_similitud = 0
        for ref in referencias:
            similitud = SequenceMatcher(None, texto_limpio, self._limpiar_texto(ref)).ratio()
            if similitud > max_similitud:
                max_similitud = similitud
        return max_similitud

    def clasificar_intencion(self, mensaje):
        mensaje_limpio = self._limpiar_texto(mensaje)
        puntuaciones = {}

        for intencion, datos in self.intenciones.items():
            puntuacion = sum(1 for palabra in datos['palabras_clave'] if palabra in mensaje_limpio)
            puntuaciones[intencion] = puntuacion

        if max(puntuaciones.values()) == 0:
            for intencion, datos in self.intenciones.items():
                puntuaciones[intencion] = self._calcular_similitud(mensaje, datos['palabras_clave']) * 100

        intencion_detectada = max(puntuaciones, key=puntuaciones.get)
        confianza = puntuaciones[intencion_detectada]

        return {
            'intencion': intencion_detectada,
            'confianza': confianza,
            'respuesta': (
                self.intenciones[intencion_detectada]['respuesta']
                if confianza > 0.3 else self.respuesta_default
            )
        }

    def generar_respuesta(self, mensaje):
        resultado = self.clasificar_intencion(mensaje)
        if resultado['confianza'] < 0.2:
            return self.respuesta_default
        return resultado['respuesta']


# Instancia global
nlp_engine = NLPEngine()
