import React from 'react';
import { Icon } from './Icon';

export const StatusBar: React.FC = () => {
  return (
    <div className="flex items-center justify-between h-6 px-3 bg-black/30 rounded-b-lg text-xs text-gray-400 border-t border-black/20 flex-shrink-0">
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-1.5">
          <Icon icon="wifi" className="text-green-400" />
          <span>Google Cloud: Connected</span>
        </div>
      </div>
      <div className="flex items-center gap-1.5">
         <Icon icon="speaker-wave" className="text-cyan-400" />
         <span>AI Voice: Ready</span>
      </div>
    </div>
  );
};