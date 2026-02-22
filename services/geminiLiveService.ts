import { GoogleGenAI, LiveServerMessage, Modality } from '@google/genai';
import { AgentConfig, ConnectionState } from '../types';
import { createBlob, decode, decodeAudioData } from './audioUtils';

export class GeminiLiveService {
  private ai: GoogleGenAI;
  private inputAudioContext: AudioContext | null = null;
  private outputAudioContext: AudioContext | null = null;
  private mediaStream: MediaStream | null = null;
  private scriptProcessor: ScriptProcessorNode | null = null;
  private sourceNode: MediaStreamAudioSourceNode | null = null;
  private nextStartTime = 0;
  private sources = new Set<AudioBufferSourceNode>();
  private session: Promise<any> | null = null; 

  constructor() {
    this.ai = new GoogleGenAI({ apiKey: process.env.API_KEY || '' });
  }

  async connect(
    agent: AgentConfig,
    onStateChange: (state: ConnectionState) => void,
    onVolumeChange: (vol: number, isInput: boolean) => void
  ) {
    if (!process.env.API_KEY) {
      console.error("API Key missing");
      onStateChange(ConnectionState.ERROR);
      return;
    }

    try {
      onStateChange(ConnectionState.CONNECTING);

      this.inputAudioContext = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
      this.outputAudioContext = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
      
      this.mediaStream = await navigator.mediaDevices.getUserMedia({ audio: true });

      const config: any = {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: { prebuiltVoiceConfig: { voiceName: agent.voiceName } },
        },
        // Ensure systemInstruction is passed as a Content object to satisfy Live API requirements
        systemInstruction: { parts: [{ text: agent.systemInstruction }] },
      };

      if (agent.tools && agent.tools.length > 0) {
        config.tools = agent.tools;
      }
      
      const sessionPromise = this.ai.live.connect({
        model: 'gemini-2.5-flash-native-audio-preview-12-2025',
        config,
        callbacks: {
          onopen: () => {
            console.log("Session Opened");
            onStateChange(ConnectionState.CONNECTED);
            this.startInputStreaming(sessionPromise, onVolumeChange);
          },
          onmessage: async (message: LiveServerMessage) => {
            await this.handleServerMessage(message, onVolumeChange, sessionPromise);
          },
          onclose: (e) => {
            console.log("Session Closed", e);
            onStateChange(ConnectionState.DISCONNECTED);
            this.disconnect();
          },
          onerror: (err) => {
            console.error("Session Error", err);
            onStateChange(ConnectionState.ERROR);
            this.disconnect();
          }
        }
      });
      
      this.session = sessionPromise;

    } catch (error) {
      console.error("Connection failed", error);
      onStateChange(ConnectionState.ERROR);
      this.disconnect();
    }
  }

  private startInputStreaming(sessionPromise: Promise<any>, onVolumeChange: (vol: number, isInput: boolean) => void) {
    if (!this.inputAudioContext || !this.mediaStream) return;

    this.sourceNode = this.inputAudioContext.createMediaStreamSource(this.mediaStream);
    this.scriptProcessor = this.inputAudioContext.createScriptProcessor(4096, 1, 1);

    this.scriptProcessor.onaudioprocess = (e) => {
      // Prevent sending data if disconnected
      if (!this.session) return;

      const inputData = e.inputBuffer.getChannelData(0);
      
      // Calculate volume for visualizer
      let sum = 0;
      for (let i = 0; i < inputData.length; i++) {
        sum += inputData[i] * inputData[i];
      }
      const rms = Math.sqrt(sum / inputData.length);
      onVolumeChange(rms * 5, true); 

      const pcmBlob = createBlob(inputData);
      sessionPromise.then((session) => {
        session.sendRealtimeInput({ media: pcmBlob });
      }).catch(err => {
        // Suppress errors from closed sessions
      });
    };

    this.sourceNode.connect(this.scriptProcessor);
    this.scriptProcessor.connect(this.inputAudioContext.destination);
  }

  private async handleServerMessage(message: LiveServerMessage, onVolumeChange: (vol: number, isInput: boolean) => void, sessionPromise: Promise<any>) {
    try {
      // Handle Tool Calls
      if (message.toolCall) {
        console.log("Tool call received", message.toolCall);
        for (const fc of message.toolCall.functionCalls) {
          if (fc.name === 'checkAvailabilityAndBook') {
            await this.handleBookingTool(fc, sessionPromise);
          } else if (fc.name === 'sendMessageToTeam') {
            await this.handleMessageTool(fc, sessionPromise);
          }
        }
      }

      // Handle Audio Output
      const base64Audio = message.serverContent?.modelTurn?.parts?.[0]?.inlineData?.data;
      
      if (base64Audio && this.outputAudioContext) {
        const audioBytes = decode(base64Audio);
        
        this.nextStartTime = Math.max(this.nextStartTime, this.outputAudioContext.currentTime);
        
        const audioBuffer = await decodeAudioData(
          audioBytes,
          this.outputAudioContext,
          24000,
          1
        );

        // Volume calc for output visualizer
        const outputData = audioBuffer.getChannelData(0);
        let sum = 0;
        // Sample a subset for performance
        for (let i = 0; i < outputData.length; i += 10) {
          sum += outputData[i] * outputData[i];
        }
        const rms = Math.sqrt(sum / (outputData.length / 10));
        onVolumeChange(rms * 5, false);

        const source = this.outputAudioContext.createBufferSource();
        source.buffer = audioBuffer;
        const gainNode = this.outputAudioContext.createGain(); 
        
        source.connect(gainNode);
        gainNode.connect(this.outputAudioContext.destination);
        
        source.onended = () => {
          this.sources.delete(source);
        };

        source.start(this.nextStartTime);
        this.nextStartTime += audioBuffer.duration;
        this.sources.add(source);
      }

      if (message.serverContent?.interrupted) {
        this.sources.forEach(source => source.stop());
        this.sources.clear();
        this.nextStartTime = 0;
      }
    } catch (e) {
      console.error("Error processing server message", e);
    }
  }

  // INTENT A: BOOKING
  private async handleBookingTool(fc: any, sessionPromise: Promise<any>) {
    console.log("Executing Booking Tool:", fc.args);
    
    let result = {};
    
    try {
      // Use the generic webhook for booking as well, or a specific one if provided later.
      // Using the same webhook as requested, passing the args.
      const payload = {
        organization: "lifeguard-pro",
        type: "booking", // Distinguish in webhook
        ...fc.args,
        source: "voice-agent"
      };

      const response = await fetch('https://n8n.srv1209159.hstgr.cloud/webhook/voice-agent', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      result = { status: data.status || "Booking request received." };

    } catch (error: any) {
      console.error("Tool Execution Failed:", error);
      result = { status: "There was an error accessing the calendar system. Please try again." };
    }

    this.sendToolResponse(fc, result, sessionPromise);
  }

  // INTENT B: MESSAGE / INQUIRY
  private async handleMessageTool(fc: any, sessionPromise: Promise<any>) {
    console.log("Executing Message Tool:", fc.args);
    
    let result = {};
    
    try {
      const payload = {
        organization: "lifeguard-pro",
        name: fc.args.name,
        phone: fc.args.phone,
        email: fc.args.email || "",
        message: fc.args.message,
        source: "voice-agent"
      };

      const response = await fetch('https://n8n.srv1209159.hstgr.cloud/webhook/voice-agent', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      result = { status: "Message sent successfully to the team." };

    } catch (error: any) {
      console.error("Message Tool Execution Failed:", error);
      result = { status: "Failed to send message. Please try again." };
    }

    this.sendToolResponse(fc, result, sessionPromise);
  }

  private async sendToolResponse(fc: any, result: any, sessionPromise: Promise<any>) {
    try {
      const session = await sessionPromise;
      session.sendToolResponse({
        functionResponses: [{
          id: fc.id,
          name: fc.name,
          response: { result: result }
        }]
      });
    } catch (e) {
      console.error("Failed to send tool response", e);
    }
  }

  disconnect() {
    if (this.session) {
      this.session.then((s: any) => {
          // Best effort close
          try { s.close(); } catch {}
      }).catch(() => {});
      this.session = null;
    }

    this.sources.forEach(s => s.stop());
    this.sources.clear();
    
    if (this.sourceNode) {
      this.sourceNode.disconnect();
      this.sourceNode = null;
    }
    if (this.scriptProcessor) {
      this.scriptProcessor.disconnect();
      this.scriptProcessor = null;
    }
    if (this.mediaStream) {
      this.mediaStream.getTracks().forEach(track => track.stop());
      this.mediaStream = null;
    }
    if (this.inputAudioContext) {
      this.inputAudioContext.close();
      this.inputAudioContext = null;
    }
    if (this.outputAudioContext) {
      this.outputAudioContext.close();
      this.outputAudioContext = null;
    }
  }
}