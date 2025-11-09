import React from 'react';
import { TitleBar } from './components/TitleBar';
import { StatusBar } from './components/StatusBar';
import { ChatWindow } from './components/ChatWindow';
import { TerminalWindow } from './components/TerminalWindow';
import { VM_INSTANCE_NAME } from './config';

function App() {
  return (
    <div className="w-full min-h-screen flex items-center justify-center p-4 bg-cover bg-center" style={{backgroundImage: 'linear-gradient(to bottom right, #3a7c89, #2e4756)'}}>
      <div className="w-full max-w-6xl h-[80vh] max-h-[800px] flex flex-col md:flex-row gap-4">
        
        {/* Left Panel: Terminal */}
        <div 
          className="flex-1 h-full shadow-lg shadow-black/40 rounded-lg flex flex-col border border-black/50 overflow-hidden bg-[#2D2D2D]"
        >
          <TitleBar title={`Terminal - learner@${VM_INSTANCE_NAME}`} />
          <div className="flex-grow overflow-hidden">
              <TerminalWindow />
          </div>
          <StatusBar />
        </div>

        {/* Right Panel: Chat */}
        <div 
          className="flex-1 h-full shadow-lg shadow-black/40 rounded-lg flex flex-col border border-black/50 overflow-hidden bg-[#2D2D2D]"
        >
          <TitleBar title="TermMate AI" />
          <div className="flex-grow overflow-hidden">
              <ChatWindow />
          </div>
          <StatusBar />
        </div>

      </div>
    </div>
  );
}

export default App;