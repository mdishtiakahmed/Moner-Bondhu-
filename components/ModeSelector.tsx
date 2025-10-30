
import React from 'react';
import { ChatMode } from '../types';

interface ModeSelectorProps {
  onModeSelect: (mode: ChatMode) => void;
}

const ModeSelector: React.FC<ModeSelectorProps> = ({ onModeSelect }) => {
  return (
    <div className="flex flex-col items-center justify-center h-full p-4 animate-fade-in">
      <div className="text-center">
        <h1 className="text-4xl md:text-5xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-teal-400 to-blue-500">
          Moner Bondhu
        </h1>
        <p className="mt-2 text-lg text-gray-600 dark:text-gray-400">
          আপনার মানসিক স্বাস্থ্যের বিশ্বস্ত সঙ্গী
        </p>
        <p className="mt-6 max-w-2xl text-base text-gray-500 dark:text-gray-300">
          Choose a session type to begin. Your conversations are saved securely in your browser.
        </p>
      </div>

      <div className="mt-12 grid grid-cols-1 md:grid-cols-2 gap-6 w-full max-w-2xl">
        <button
          onClick={() => onModeSelect(ChatMode.Single)}
          className="p-6 bg-white dark:bg-gray-800 rounded-lg shadow-lg hover:shadow-xl transform hover:-translate-y-1 transition-all duration-300 ease-in-out text-left"
        >
          <h2 className="text-xl font-semibold text-teal-500">Personal Support</h2>
          <p className="mt-2 text-gray-600 dark:text-gray-400">
            A one-on-one confidential session to discuss your thoughts and feelings.
          </p>
        </button>
        <button
          onClick={() => onModeSelect(ChatMode.Couples)}
          className="p-6 bg-white dark:bg-gray-800 rounded-lg shadow-lg hover:shadow-xl transform hover:-translate-y-1 transition-all duration-300 ease-in-out text-left"
        >
          <h2 className="text-xl font-semibold text-blue-500">Couples Counseling</h2>
          <p className="mt-2 text-gray-600 dark:text-gray-400">
            A mediated session for you and your partner to improve communication and resolve conflicts.
          </p>
        </button>
      </div>
    </div>
  );
};

export default ModeSelector;
