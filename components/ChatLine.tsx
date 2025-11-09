import React from 'react';
import { ChatMessage } from '../types';
import { Icon } from './Icon';

interface ChatLineProps {
    message: ChatMessage;
    onPlayAudio: (audio: string) => void;
    isPlaying: boolean;
}

export const ChatLine: React.FC<ChatLineProps> = ({ message, onPlayAudio, isPlaying }) => {
    const isUser = message.author === 'user';
    return (
        <div className={`flex gap-3 my-4 text-sm ${isUser ? 'justify-end' : ''}`}>
            {!isUser && (
                <div className="w-8 h-8 rounded-full bg-black/20 flex-shrink-0 flex items-center justify-center">
                   <Icon icon="computer" className="h-5 w-5 text-white" />
                </div>
            )}
            <div className={`p-3 rounded-lg max-w-md ${isUser ? 'bg-[#2e4756] text-white' : 'bg-black/30 text-[#91E8B2]'}`}>
                <p className="whitespace-pre-wrap">{message.content}</p>
                {!isUser && message.audio && (
                     <button 
                        onClick={() => onPlayAudio(message.audio!)} 
                        className="mt-2 p-1 rounded-full text-gray-300 hover:bg-white/10 disabled:opacity-50"
                        disabled={isPlaying}
                        aria-label="Play audio response"
                    >
                        <Icon icon={isPlaying ? 'volume-on' : 'volume-off'} />
                    </button>
                )}
            </div>
             {isUser && (
                <div className="w-8 h-8 rounded-full bg-slate-600 flex-shrink-0 flex items-center justify-center">
                    <Icon icon="user" className="h-5 w-5 text-white" />
                </div>
            )}
        </div>
    );
};