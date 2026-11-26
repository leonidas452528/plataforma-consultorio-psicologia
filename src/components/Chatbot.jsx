import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { MessageSquare, X, Send, Bot } from 'lucide-react';
import { useChat } from '../hooks/useChat';

// Componente para el indicador de "escribiendo..."
const TypingIndicator = () => (
	<motion.div
		initial={{ opacity: 0, y: 10 }}
		animate={{ opacity: 1, y: 0 }}
		className="flex items-center space-x-2 p-3"
	>
		<Bot className="h-6 w-6 text-emerald-600" />
		<div className="flex items-center space-x-1">
			<span className="h-2 w-2 bg-emerald-400 rounded-full animate-bounce [animation-delay:-0.3s]"></span>
			<span className="h-2 w-2 bg-emerald-400 rounded-full animate-bounce [animation-delay:-0.15s]"></span>
			<span className="h-2 w-2 bg-emerald-400 rounded-full animate-bounce"></span>
		</div>
	</motion.div>
);

const Chatbot = ({ isEmbedded = false, userData = null }) => {
	const [isOpen, setIsOpen] = useState(false);
	const [inputValue, setInputValue] = useState('');
	const { messages, isLoading, sendMessage } = useChat({ userData });
	const messagesEndRef = useRef(null);

	const scrollToBottom = () => {
		messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
	};

	useEffect(scrollToBottom, [messages, isLoading]); // El scroll sigue siendo una responsabilidad del componente UI

	const handleSendMessage = async (e) => {
		e.preventDefault();
		if (!inputValue.trim() || isLoading) return;
		
		sendMessage(inputValue);
		setInputValue('');
	};

	// Si el chatbot está incrustado (en el modal), renderizamos una versión contenida.
	if (isEmbedded) {
		return (
			<div className="h-full w-full flex flex-col bg-gray-50">
				{/* Mensajes */}
				<div className="flex-1 p-4 overflow-y-auto">
					{messages.map((msg, index) => (
						<div key={index} className={`flex mb-3 ${msg.from === 'bot' ? 'justify-start' : 'justify-end'}`}>
							<div className={`max-w-[85%] p-3 rounded-2xl ${msg.from === 'bot' ? 'bg-emerald-100 text-gray-800 rounded-bl-none' : 'bg-blue-500 text-white rounded-br-none'}`}>
								{msg.text}
							</div>
						</div>
					))}
					{isLoading && <TypingIndicator />}
					<div ref={messagesEndRef} />
				</div>

				{/* Input */}
				<form onSubmit={handleSendMessage} className="p-3 border-t flex items-center bg-white">
					<input
						type="text"
						value={inputValue}
						onChange={(e) => setInputValue(e.target.value)}
						placeholder="Escribe un mensaje..."
						className="flex-1 border rounded-full px-4 py-2 focus:outline-none focus:ring-2 focus:ring-emerald-500"
						disabled={isLoading}
					/>
					<button
						type="submit"
						className="ml-2 bg-emerald-600 text-white p-2 rounded-full hover:bg-emerald-700 disabled:bg-gray-400"
						disabled={isLoading || !inputValue.trim()}
						aria-label="Enviar mensaje"
					>
						<Send size={20} />
					</button>
				</form>
			</div>
		);
	}

	// Si no está incrustado, renderizamos el botón flotante y la ventana de chat.
	return (
		<>
			{!isEmbedded && (
				<motion.button
					whileHover={{ scale: 1.1 }}
					whileTap={{ scale: 0.9 }}
					onClick={() => setIsOpen(!isOpen)}
					className="fixed bottom-6 right-6 bg-emerald-600 text-white p-4 rounded-full shadow-lg z-50"
					aria-label="Abrir chat"
				>
					{isOpen ? <X size={28} /> : <MessageSquare size={28} />}
				</motion.button>
			)}

			{/* Ventana del Chat */}
			<AnimatePresence>
				{(isOpen || isEmbedded) && (
					<motion.div
						initial={{ opacity: 0, y: 50, scale: 0.9 }}
						animate={{ opacity: 1, y: 0, scale: 1 }}
						exit={{ opacity: 0, y: 50, scale: 0.9 }}
						transition={{ duration: 0.2, ease: 'easeOut' }}
						className="fixed bottom-24 right-6 w-80 h-[450px] bg-white rounded-2xl shadow-2xl flex flex-col z-50 border"
					>
						{!isEmbedded && (
						<header className="bg-emerald-600 text-white p-4 rounded-t-2xl flex items-center">
							<Bot className="mr-2" />
							<h3 className="font-bold">Asistente Virtual</h3>
						</header>
						)}
						{/* Mensajes */}
						<div className="flex-1 p-4 overflow-y-auto bg-gray-50">
							{messages.map((msg, index) => (
								<div key={index} className={`flex mb-3 ${msg.from === 'bot' ? 'justify-start' : 'justify-end'}`}>
									<div className={`max-w-[85%] p-3 rounded-2xl ${msg.from === 'bot' ? 'bg-emerald-100 text-gray-800 rounded-bl-none' : 'bg-blue-500 text-white rounded-br-none'}`}>
										{msg.text}
									</div>
								</div>
							))}
							{isLoading && <TypingIndicator />}
							<div ref={messagesEndRef} />
						</div>

						{/* Input */}
						<form onSubmit={handleSendMessage} className="p-3 border-t flex items-center">
							<input
								type="text"
								value={inputValue}
								onChange={(e) => setInputValue(e.target.value)}
								placeholder="Escribe un mensaje..."
								className="flex-1 border rounded-full px-4 py-2 focus:outline-none focus:ring-2 focus:ring-emerald-500"
								disabled={isLoading}
							/>
							<button
								type="submit"
								className="ml-2 bg-emerald-600 text-white p-2 rounded-full hover:bg-emerald-700 disabled:bg-gray-400"
								disabled={isLoading || !inputValue.trim()}
								aria-label="Enviar mensaje"
							>
								<Send size={20} />
							</button>
						</form>
					</motion.div>
				)}
			</AnimatePresence>
		</>
	);
};

export default Chatbot;