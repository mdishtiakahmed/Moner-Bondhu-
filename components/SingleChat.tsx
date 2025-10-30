
import React, { useState, useEffect, useRef } from 'react';
import { Chat } from "@google/genai";
import useLocalStorage from '../hooks/useLocalStorage';
import { startSingleChat } from '../services/geminiService';
import { Message, Role } from '../types';
import ChatMessage from './ChatMessage';

interface SingleChatProps {
  onBack: () => void;
}

const SingleChat: React.FC<SingleChatProps> = ({ onBack }) => {
  const [messages, setMessages] = useLocalStorage<Message[]>('singleChatHistory', []);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const chatRef = useRef<Chat | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    chatRef.current = startSingleChat();
    if (messages.length === 0) {
        setIsLoading(true);
        setTimeout(() => {
            setMessages([{ role: Role.Model, text: "Hello! I'm Moner Bondhu, your personal guide for emotional well-being. How are you feeling today?" }]);
            setIsLoading(false);
        }, 1000);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;

    const userMessage: Message = { role: Role.User, text: input };
    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);

    try {
      if (chatRef.current) {
        const response = await chatRef.current.sendMessage({ message: input });
        const modelMessage: Message = { role: Role.Model, text: response.text };
        setMessages(prev => [...prev, modelMessage]);
      }
    } catch (error) {
      console.error("Failed to send message:", error);
      const errorMessage: Message = { role: Role.Model, text: "Sorry, I encountered an error. Please try again." };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-full bg-white dark:bg-gray-800 rounded-lg shadow-2xl overflow-hidden">
      <header className="flex items-center justify-between p-4 border-b border-gray-200 dark:border-gray-700">
         <button onClick={onBack} className="text-teal-500 hover:text-teal-600 transition-colors">&larr; Back</button>
        <h1 className="text-xl font-bold text-teal-500">Personal Support</h1>
        <div className="w-16"></div>
      </header>
      <main className="flex-1 overflow-y-auto p-6 space-y-4">
        {messages.map((msg, index) => (
          <ChatMessage key={index} message={msg} />
        ))}
        {isLoading && <ChatMessage message={{ role: Role.Model, text: '...' }} isLoading={true} />}
        <div ref={messagesEndRef} />
      </main>
      <footer className="p-4 border-t border-gray-200 dark:border-gray-700">
        <form onSubmit={handleSubmit} className="flex items-center space-x-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Type your message..."
            className="flex-1 p-3 bg-gray-100 dark:bg-gray-700 rounded-full focus:outline-none focus:ring-2 focus:ring-teal-500"
            disabled={isLoading}
          />
          <button
            type="submit"
            disabled={isLoading || !input.trim()}
            className="p-3 bg-teal-500 text-white rounded-full disabled:bg-gray-400 disabled:cursor-not-allowed hover:bg-teal-600 transition-colors"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
          </button>
        </form>
      </footer>
    </div>
  );
};

export default SingleChat;
