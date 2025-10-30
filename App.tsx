
import React, { useState, useCallback } from 'react';
import SingleChat from './components/SingleChat';
import CouplesChat from './components/CouplesChat';
import ModeSelector from './components/ModeSelector';
import { ChatMode } from './types';

const App: React.FC = () => {
  const [mode, setMode] = useState<ChatMode>(ChatMode.Selector);

  const handleModeSelect = useCallback((selectedMode: ChatMode) => {
    setMode(selectedMode);
  }, []);

  const handleBack = useCallback(() => {
    setMode(ChatMode.Selector);
  }, []);

  const renderContent = () => {
    switch (mode) {
      case ChatMode.Single:
        return <SingleChat onBack={handleBack} />;
      case ChatMode.Couples:
        return <CouplesChat onBack={handleBack} />;
      case ChatMode.Selector:
      default:
        return <ModeSelector onModeSelect={handleModeSelect} />;
    }
  };

  return (
    <div className="bg-gray-50 dark:bg-gray-900 text-gray-800 dark:text-gray-200 min-h-screen flex flex-col items-center justify-center font-sans">
      <div className="w-full h-screen max-w-4xl mx-auto flex flex-col">
        {renderContent()}
      </div>
    </div>
  );
};

export default App;
