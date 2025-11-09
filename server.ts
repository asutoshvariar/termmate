import 'dotenv/config';
import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import { Client } from 'ssh2';
import fs from 'fs';
import path from 'path';
import os from 'os';

const app = express();

// Enable CORS for Express
app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') {
    return res.sendStatus(200);
  }
  next();
});

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: {
    origin: ["http://localhost:3000", "http://127.0.0.1:3000"],
    methods: ["GET", "POST"],
    credentials: true
  },
  allowEIO3: true,
  transports: ['websocket', 'polling'],
  pingTimeout: 60000,
  pingInterval: 25000
});

// Log when Socket.io is ready
io.engine.on("connection_error", (err) => {
  console.error("Socket.io connection error:", err);
});

// SSH Configuration from environment variables
const SSH_CONFIG = {
  host: process.env.SSH_HOST || "34.132.229.22",
  port: Number(process.env.SSH_PORT) || 22,
  username: process.env.SSH_USERNAME || "Asutosh",
  // Resolve the private key path from environment or default location
  privateKey: (() => {
    let keyPath: string;
    
    if (process.env.SSH_PRIVATE_KEY_PATH) {
      // Use explicit path from environment
      keyPath = process.env.SSH_PRIVATE_KEY_PATH;
    } else if (process.env.SSH_PRIVATE_KEY) {
      // Use key content directly from environment
      return Buffer.from(process.env.SSH_PRIVATE_KEY);
    } else {
      // Default to ~/.ssh/gcp_id_ed25519
      const homeDir = os.homedir();
      keyPath = path.join(homeDir, '.ssh', 'gcp_id_ed25519');
    }
    
    try {
      return fs.readFileSync(keyPath);
    } catch (error) {
      console.error(`Failed to read private key from ${keyPath}:`, error);
      return null;
    }
  })()
};

io.on('connection', (socket) => {
  console.log('Client connected:', socket.id);
  
  const ssh = new Client();
  let stream: any = null;
  let isConnected = false;
  
  // Cleanup function
  const cleanup = () => {
    if (stream && !stream.destroyed) {
      try {
        stream.end();
      } catch (e) {
        console.error('Error closing stream:', e);
      }
    }
    if (ssh && isConnected) {
      try {
        ssh.end();
      } catch (e) {
        console.error('Error closing SSH:', e);
      }
    }
  };
  
  ssh
    .on('ready', () => {
      console.log('SSH connection established');
      isConnected = true;
      socket.emit('data', '\r\n*** SSH CONNECTION ESTABLISHED ***\r\n');
      
      ssh.shell((err, sshStream) => {
        if (err) {
          console.error('SSH shell error:', err);
          socket.emit('data', `\r\n*** SSH SHELL ERROR: ${err.message} ***\r\n`);
          return;
        }
        
        stream = sshStream;
        
        // Forward data from client to SSH stream
        const inputHandler = (data: string) => {
          if (stream && !stream.destroyed) {
            try {
              stream.write(data);
            } catch (e) {
              console.error('Error writing to stream:', e);
            }
          }
        };
        socket.on('input', inputHandler);
        
        // Forward data from SSH stream to client
        stream.on('data', (d: Buffer) => {
          if (socket.connected) {
            socket.emit('data', d.toString('utf8'));
          }
        });
        
        stream.on('close', () => {
          console.log('SSH stream closed');
          socket.off('input', inputHandler);
          cleanup();
        });
        
        stream.stderr.on('data', (d: Buffer) => {
          if (socket.connected) {
            socket.emit('data', d.toString('utf8'));
          }
        });
      });
    })
    .on('close', () => {
      console.log('SSH connection closed');
      isConnected = false;
      if (socket.connected) {
        socket.emit('data', '\r\n*** SSH CONNECTION CLOSED ***\r\n');
      }
    })
    .on('error', (err) => {
      console.error('SSH connection error:', err);
      isConnected = false;
      if (socket.connected) {
        socket.emit('data', `\r\n*** SSH CONNECTION ERROR: ${err.message} ***\r\n`);
        if (err.message.includes('ENOENT') || err.message.includes('key')) {
          socket.emit('data', '\r\n*** Check your SSH private key path and permissions ***\r\n');
        }
      }
      // Don't exit - keep server running
    });
  
  // Connect to SSH server
  if (!SSH_CONFIG.privateKey) {
    const defaultPath = path.join(os.homedir(), '.ssh', 'gcp_id_ed25519');
    socket.emit('data', '\r\n*** ERROR: Private key not found. Please check your SSH key path. ***\r\n');
    socket.emit('data', `\r\n*** Expected path: ${defaultPath} ***\r\n`);
    socket.emit('data', `\r\n*** Or set SSH_PRIVATE_KEY_PATH in .env.local ***\r\n`);
    return;
  }
  
  console.log(`Attempting SSH connection to ${SSH_CONFIG.host}:${SSH_CONFIG.port} as ${SSH_CONFIG.username}`);
  try {
    ssh.connect({
      host: SSH_CONFIG.host,
      port: SSH_CONFIG.port,
      username: SSH_CONFIG.username,
      privateKey: SSH_CONFIG.privateKey,
      readyTimeout: 20000,
    });
  } catch (err: any) {
    console.error('Error initiating SSH connection:', err);
    socket.emit('data', `\r\n*** Error initiating SSH connection: ${err.message} ***\r\n`);
  }
  
  socket.on('disconnect', () => {
    console.log('Client disconnected:', socket.id);
    cleanup();
  });
});

// Handle uncaught errors to prevent server crash
process.on('uncaughtException', (err) => {
  console.error('Uncaught Exception:', err);
  // Don't exit - keep server running
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('Unhandled Rejection at:', promise, 'reason:', reason);
  // Don't exit - keep server running
});

// SSH Proxy Server Port (different from React dev server on 3000)
const PORT = Number(process.env.SSH_SERVER_PORT) || 3002;

httpServer.listen(PORT, () => {
  console.log(`\n========================================`);
  console.log(`SSH Proxy Server`);
  console.log(`========================================`);
  console.log(`Port: ${PORT} (React dev server uses port 3000)`);
  console.log(`Server accessible at http://localhost:${PORT}`);
  console.log(`Health check: http://localhost:${PORT}/health`);
  console.log(`\nSSH Configuration:`);
  console.log(`  Host: ${SSH_CONFIG.host}`);
  console.log(`  Port: ${SSH_CONFIG.port}`);
  console.log(`  Username: ${SSH_CONFIG.username}`);
  console.log(`  Key: ${process.env.SSH_PRIVATE_KEY_PATH || process.env.SSH_PRIVATE_KEY ? 'From .env.local' : 'Default location (~/.ssh/gcp_id_ed25519)'}`);
  console.log(`\nSocket.io ready. Waiting for client connections...`);
  console.log(`========================================\n`);
}).on('error', (err: any) => {
  if (err.code === 'EADDRINUSE') {
    console.error(`Port ${PORT} is already in use. Please stop the other process or use a different port.`);
  } else {
    console.error('Server error:', err);
  }
  process.exit(1);
});

