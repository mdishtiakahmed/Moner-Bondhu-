
import React from 'react';
import { Message, Role } from '../types';
import BotIcon from './icons/BotIcon';
import UserIcon from './icons/UserIcon';
import PartnerAIcon from './icons/PartnerAIcon';
import PartnerBIcon from './icons/PartnerBIcon';

interface ChatMessageProps {
  message: Message;
  isLoading?: boolean;
}

const ChatMessage: React.FC<ChatMessageProps> = ({ message, isLoading = false }) => {
  const isModel = message.role === Role.Model;
  const isUser = message.role === Role.User;
  const isPartnerA = message.role === Role.PartnerA;
  const isPartnerB = message.role === Role.PartnerB;

  const alignment = isModel ? 'justify-start' : 'justify-end';
  const bubbleColor = 
    isModel ? 'bg-gray-200 dark:bg-gray-700' :
    isUser ? 'bg-teal-500 text-white' :
    isPartnerA ? 'bg-red-400 text-white' :
    'bg-purple-400 text-white';

  const messageOrder = isModel ? 'flex-row' : 'flex-row-reverse';

  const Icon = 
    isModel ? BotIcon :
    isUser ? UserIcon :
    isPartnerA ? PartnerAIcon :
    PartnerBIcon;

  return (
    <div className={`flex items-end gap-3 ${alignment}`}>
      <div className={`flex items-start gap-3 ${messageOrder}`}>
        <div className="w-8 h-8 rounded-full flex-shrink-0 mt-1">
          <Icon />
        </div>
        <div
          className={`px-4 py-3 rounded-2xl max-w-md md:max-w-lg ${bubbleColor} ${isModel ? 'rounded-bl-none' : 'rounded-br-none'}`}
        >
          {isLoading ? (
            <div className="flex space-x-1">
              <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0s' }}></span>
              <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></span>
              <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></span>
            </div>
          ) : (
             <p className="whitespace-pre-wrap">{message.text}</p>
          )}
        </div>
      </div>
    </div>
  );
};

export default ChatMessage;
