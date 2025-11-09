
export interface TerminalEntry {
  type: 'input' | 'output' | 'system';
  content: string;
}

export interface ChatMessage {
    author: 'user' | 'model';
    content: string;
    audio?: string; // base64 audio
}
