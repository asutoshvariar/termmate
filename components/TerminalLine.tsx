
import React from 'react';
import { TerminalEntry } from '../types';

interface TerminalLineProps {
  entry: TerminalEntry;
  vmName: string;
}

export const TerminalLine: React.FC<TerminalLineProps> = ({ entry, vmName }) => {
  const promptColor = 'text-[#91E8B2]';

  if (entry.type === 'input') {
    return (
      <div className="flex gap-2">
        <span className={promptColor}>learner@{vmName}:~$</span>
        <span className={`${promptColor} flex-1`}>{entry.content}</span>
      </div>
    );
  }

  if (entry.type === 'system') {
    const linkRegex = /(https?:\/\/[^\s]+)/g;
    const parts = entry.content.split(linkRegex);

    return (
        <p className="text-gray-300 whitespace-pre-wrap">
            {parts.map((part, i) => {
                if (part.match(linkRegex)) {
                    return (
                        <span key={i} className="text-blue-400 underline">
                            {part}
                        </span>
                    );
                }
                return part;
            })}
        </p>
    );
  }

  return <p className={`${promptColor} whitespace-pre-wrap`}>{entry.content}</p>;
};