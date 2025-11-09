import React from 'react';
import { Icon } from './Icon';

interface TitleBarProps {
  title: string;
}

export const TitleBar: React.FC<TitleBarProps> = ({ title }) => {
  return (
    <div className="flex items-center justify-center h-8 px-3 bg-black/30 rounded-t-lg text-sm text-[#91E8B2] font-mono border-b border-black/20 flex-shrink-0">
      <div className="flex items-center gap-2">
        <Icon icon="computer" className="h-4 w-4" />
        <span>{title}</span>
      </div>
    </div>
  );
};