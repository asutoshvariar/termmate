import React from 'react';
import { Terminal } from './Terminal';

export const TerminalWindow: React.FC = () => {
    return (
        <div className="flex flex-col h-full bg-[#1a2b34] text-white font-mono">
            <Terminal className="h-full" />
        </div>
    );
};