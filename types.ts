import { Tool } from '@google/genai';

export interface AgentConfig {
  id: string;
  name: string;
  role: string;
  description: string;
  voiceName: string;
  systemInstruction: string;
  tone: 'professional' | 'urgent';
  tools?: Tool[];
}

export enum ConnectionState {
  DISCONNECTED = 'DISCONNECTED',
  CONNECTING = 'CONNECTING',
  CONNECTED = 'CONNECTED',
  ERROR = 'ERROR',
}

export interface AudioVolume {
  input: number;
  output: number;
}
