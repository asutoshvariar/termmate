import React, { useEffect, useRef } from 'react';
import { Terminal as XTerm } from '@xterm/xterm';
import { FitAddon } from '@xterm/addon-fit';
import { io, Socket } from 'socket.io-client';
import '@xterm/xterm/css/xterm.css';

interface TerminalProps {
  className?: string;
}

export const Terminal: React.FC<TerminalProps> = ({ className = '' }) => {
  const terminalRef = useRef<HTMLDivElement>(null);
  const terminalInstanceRef = useRef<XTerm | null>(null);
  const socketRef = useRef<Socket | null>(null);
  const fitAddonRef = useRef<FitAddon | null>(null);

  useEffect(() => {
    if (!terminalRef.current) return;

    // Initialize Xterm.js terminal
    const terminal = new XTerm({
      theme: {
        background: '#1a2b34',
        foreground: '#ffffff',
        cursor: '#91E8B2',
        selection: '#3a7c89',
      },
      fontSize: 14,
      fontFamily: "'Fira Code', monospace",
      cursorBlink: true,
      cursorStyle: 'block',
    });

    // Add fit addon for responsive sizing
    const fitAddon = new FitAddon();
    terminal.loadAddon(fitAddon);
    fitAddonRef.current = fitAddon;

    terminal.open(terminalRef.current);
    fitAddon.fit();

    terminalInstanceRef.current = terminal;

    // Write initial message
    terminal.write('Terminal initialized. Waiting for server...\r\n');

    // Wait a bit for server to be ready, then connect
    const connectToServer = () => {
      terminal.write('Connecting to server...\r\n');
      
      // Connect to Socket.io server (SSH proxy on port 3002)
      const socket = io('http://localhost:3002', {
        transports: ['websocket', 'polling'],
        reconnection: true,
        reconnectionDelay: 2000,
        reconnectionAttempts: 15,
        timeout: 20000,
        forceNew: true,
      });

      socketRef.current = socket;

      // Connection status handlers
      socket.on('connect', () => {
        console.log('Socket.io connected');
        terminal.write('\r\n*** Connected to server. Establishing SSH connection... ***\r\n');
      });

      socket.on('disconnect', (reason) => {
        console.log('Socket.io disconnected:', reason);
        terminal.write(`\r\n*** Socket.io disconnected: ${reason} ***\r\n`);
      });

      socket.on('connect_error', (error) => {
        console.error('Socket.io connection error:', error);
        // Only show error after a few attempts to avoid spam
        if (socket.recovered) {
          terminal.write(`\r\n*** Retrying connection... ***\r\n`);
        }
      });

      // Handle incoming data from server
      socket.on('data', (data: string) => {
        terminal.write(data);
      });

      // Handle terminal input
      terminal.onData((data: string) => {
        if (socket.connected) {
          socket.emit('input', data);
        } else {
          terminal.write('\r\n*** Not connected to server (port 3002). Please wait... ***\r\n');
        }
      });

      return socket;
    };

    // Wait 2 seconds for server to start, then connect
    const connectionTimeout = setTimeout(() => {
      connectToServer();
    }, 2000);

    // Handle resize
    const handleResize = () => {
      fitAddon.fit();
    };
    window.addEventListener('resize', handleResize);

    // Cleanup
    return () => {
      window.removeEventListener('resize', handleResize);
      clearTimeout(connectionTimeout);
      if (socketRef.current) {
        socketRef.current.disconnect();
      }
      terminal.dispose();
    };
  }, []);

  return (
    <div 
      ref={terminalRef} 
      className={`w-full h-full ${className}`}
      style={{ padding: '8px' }}
    />
  );
};
