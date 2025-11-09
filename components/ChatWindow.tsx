import React, { useState, useRef, useEffect } from 'react';
import { ChatMessage } from '../types';
import { ChatLine } from './ChatLine';
import { generateContentFromAudioWithSpeech } from '../services/geminiService';
import { useAudioPlayer } from '../hooks/useAudioPlayer';
import { Icon } from './Icon';


export const ChatWindow: React.FC = () => {
    const [messages, setMessages] = useState<ChatMessage[]>([
        { author: 'model', content: "Hello! I'm TermMate. Click the microphone to ask me a question about the Linux terminal." }
    ]);
    const [isLoading, setIsLoading] = useState(false);
    const [isRecording, setIsRecording] = useState(false);
    const { isPlaying, playAudio } = useAudioPlayer();
    
    const mediaRecorderRef = useRef<MediaRecorder | null>(null);
    const audioChunksRef = useRef<Blob[]>([]);
    const messagesEndRef = useRef<HTMLDivElement>(null);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }

    useEffect(() => {
        scrollToBottom();
    }, [messages]);

    const handleStartRecording = async () => {
        if (isRecording) return;
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            const mediaRecorder = new MediaRecorder(stream, { mimeType: 'audio/webm' });
            mediaRecorderRef.current = mediaRecorder;
            audioChunksRef.current = [];

            mediaRecorder.ondataavailable = (event) => {
                audioChunksRef.current.push(event.data);
            };

            mediaRecorder.onstop = async () => {
                setIsLoading(true);
                const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
                
                try {
                    const { transcription, text, audio } = await generateContentFromAudioWithSpeech(audioBlob);

                    const userMessage: ChatMessage = { author: 'user', content: transcription };
                    setMessages(prev => [...prev, userMessage]);
                    
                    const modelMessage: ChatMessage = { author: 'model', content: text, audio };
                    setMessages(prev => [...prev, modelMessage]);

                    if (audio) {
                        playAudio(audio);
                    }

                } catch (error) {
                    console.error("Error processing audio:", error);
                    const errorMessage: ChatMessage = { author: 'model', content: 'Sorry, I had trouble processing your audio.' };
                    setMessages(prev => [...prev, errorMessage]);
                } finally {
                    setIsLoading(false);
                     // Clean up stream tracks
                    stream.getTracks().forEach(track => track.stop());
                }
            };

            mediaRecorder.start();
            setIsRecording(true);
        } catch (error) {
            console.error("Error accessing microphone:", error);
            const errorMessage: ChatMessage = { author: 'model', content: 'Could not access the microphone. Please check your browser permissions.' };
            setMessages(prev => [...prev, errorMessage]);
        }
    };

    const handleStopRecording = () => {
        if (mediaRecorderRef.current && isRecording) {
            mediaRecorderRef.current.stop();
            setIsRecording(false);
        }
    };

    const MicButton = () => {
      const buttonClasses = "w-16 h-16 rounded-full flex items-center justify-center transition-all duration-200 ease-in-out text-white disabled:opacity-50";

      if (isRecording) {
        return (
          <button onClick={handleStopRecording} className={`${buttonClasses} bg-red-600 animate-pulse`}>
            <Icon icon="microphone" className="w-8 h-8"/>
            <span className="sr-only">Stop Recording</span>
          </button>
        )
      }

      return (
        <button onClick={handleStartRecording} disabled={isLoading || isPlaying} className={`${buttonClasses} bg-teal-600 hover:bg-teal-700`}>
          <Icon icon="microphone" className="w-8 h-8"/>
          <span className="sr-only">Start Recording</span>
        </button>
      )
    }

    return (
        <div className="flex flex-col h-full bg-transparent text-white font-mono p-4">
            <div className="flex-1 overflow-y-auto pr-2">
                {messages.map((msg, index) => (
                    <ChatLine key={index} message={msg} onPlayAudio={playAudio} isPlaying={isPlaying} />
                ))}
                 {isLoading && (
                    <div className="flex gap-3 my-4 text-sm">
                        <div className="w-8 h-8 rounded-full bg-black/20 flex-shrink-0 flex items-center justify-center">
                            <Icon icon="computer" className="h-5 w-5 text-white" />
                        </div>
                        <div className="p-3 rounded-lg max-w-sm bg-black/30 text-[#91E8B2] flex items-center justify-center">
                            <div className="flex items-center gap-2">
                                <span className="text-sm">Thinking...</span>
                                <div className="w-2 h-2 bg-[#91E8B2] rounded-full animate-pulse [animation-delay:-0.3s]"></div>
                                <div className="w-2 h-2 bg-[#91E8B2] rounded-full animate-pulse [animation-delay:-0.15s]"></div>
                                <div className="w-2 h-2 bg-[#91E8B2] rounded-full animate-pulse"></div>
                            </div>
                        </div>
                    </div>
                )}
                <div ref={messagesEndRef} />
            </div>
            <div className="mt-4 flex flex-col items-center justify-center gap-2">
                <MicButton />
                 <p className="text-xs text-gray-400 h-4">
                    {isRecording ? "Recording..." : isLoading ? "Processing..." : isPlaying ? "Playing..." : "Click the mic to speak"}
                </p>
            </div>
        </div>
    );
};