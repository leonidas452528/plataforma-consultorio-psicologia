import { useState } from 'react';
import { API_URL as BASE_URL } from '@/lib/api';

const API_URL = `${BASE_URL}/api/chatbot`;

export const useChat = ({ userData } = {}) => {
  const [messages, setMessages] = useState([
    {
      from: 'bot',
      text: userData
        ? `¡Hola ${userData.nombreCompleto}! Soy el asistente virtual de la Dra. Sandra. Veo que te sientes un poco mal. ¿Cómo puedo ayudarte?`
        : '¡Hola! Soy el asistente virtual de la Dra. Sandra. ¿Cómo puedo ayudarte hoy?',
    },
  ]);
  const [isLoading, setIsLoading] = useState(false);

  const sendMessage = async (messageText) => {
    if (!messageText.trim()) return;

    const userMessage = { from: 'user', text: messageText };
    // Agrega el mensaje del usuario y prepara el historial para la API
    const currentMessages = [...messages, userMessage];
    setMessages(currentMessages);
    setIsLoading(true);

    const history = currentMessages.map((msg) => ({
      role: msg.from === 'bot' ? 'model' : 'user',
      parts: [{ text: msg.text }],
    }));

    try {
      const response = await fetch(API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: messageText,
          history: history.slice(0, -1), // El historial no debe incluir el mensaje actual
        }),
      });

      if (!response.ok) {
        throw new Error('La respuesta del servidor no fue exitosa.');
      }

      const data = await response.json();
      const botMessage = { from: 'bot', text: data.reply };
      setMessages((prev) => [...prev, botMessage]);
    } catch (error) {
      console.error("Error al contactar al chatbot:", error);
      const errorMessage = { from: 'bot', text: 'Lo siento, estoy teniendo problemas para conectarme. Por favor, intenta de nuevo más tarde.' };
      setMessages((prev) => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  return { messages, isLoading, sendMessage };
};