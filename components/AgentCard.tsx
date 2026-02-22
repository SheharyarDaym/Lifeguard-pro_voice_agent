import React, { useState, useEffect, useRef } from 'react';
import { AgentConfig, ConnectionState } from '../types';
import { GeminiLiveService } from '../services/geminiLiveService';
import { Phone, Mic, MicOff, AlertCircle, PlayCircle, Loader2 } from 'lucide-react';

interface AgentCardProps {
  agent: AgentConfig;
}

const AgentCard: React.FC<AgentCardProps> = ({ agent }) => {
  const [connectionState, setConnectionState] = useState<ConnectionState>(ConnectionState.DISCONNECTED);
  const [inputVol, setInputVol] = useState(0);
  const [outputVol, setOutputVol] = useState(0);
  const serviceRef = useRef<GeminiLiveService | null>(null);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (serviceRef.current) {
        serviceRef.current.disconnect();
      }
    };
  }, []);

  const handleToggleConnection = async () => {
    if (connectionState === ConnectionState.CONNECTED || connectionState === ConnectionState.CONNECTING) {
      serviceRef.current?.disconnect();
      setConnectionState(ConnectionState.DISCONNECTED);
      setInputVol(0);
      setOutputVol(0);
    } else {
      setConnectionState(ConnectionState.CONNECTING);
      
      // Fetch Knowledge Base
      let kbContent = "";
      try {
        const response = await fetch('/knowledge_base.txt');
        if (response.ok) {
          kbContent = await response.text();
        } else {
          console.warn("Knowledge base file not found.");
        }
      } catch (e) {
        console.warn("Could not load knowledge base.", e);
      }

      // Prepare Agent Config with KB
      const activeAgent = {
        ...agent,
        systemInstruction: agent.systemInstruction.replace('{{KNOWLEDGE_BASE_CONTENT}}', kbContent)
      };

      serviceRef.current = new GeminiLiveService();
      await serviceRef.current.connect(
        activeAgent,
        setConnectionState,
        (vol, isInput) => {
          if (isInput) setInputVol(Math.min(1, vol));
          else setOutputVol(Math.min(1, vol));
        }
      );
    }
  };

  const isEmergency = agent.tone === 'urgent';
  const cardBorderColor = isEmergency ? 'border-life-500' : 'border-brand-500';
  const buttonColor = isEmergency ? 'bg-life-600 hover:bg-life-700' : 'bg-brand-600 hover:bg-brand-700';
  const activeRing = isEmergency ? 'ring-life-500' : 'ring-brand-500';

  return (
    <div className={`relative flex flex-col bg-white rounded-2xl shadow-xl overflow-hidden border-t-4 ${cardBorderColor} transition-all duration-300 hover:shadow-2xl`}>
      {/* Header */}
      <div className="p-6 border-b border-gray-100">
        <div className="flex items-start justify-between">
          <div>
            <div className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium mb-2 ${isEmergency ? 'bg-red-100 text-red-800' : 'bg-blue-100 text-blue-800'}`}>
              {agent.role}
            </div>
            <h3 className="text-2xl font-bold text-gray-900">{agent.name}</h3>
            <p className="text-sm text-gray-500 mt-1">{agent.description}</p>
          </div>
          <div className={`p-3 rounded-full ${isEmergency ? 'bg-red-50' : 'bg-blue-50'}`}>
             {isEmergency ? <AlertCircle className={`w-6 h-6 ${isEmergency ? 'text-red-500' : 'text-blue-500'}`} /> : <Phone className={`w-6 h-6 text-blue-500`} />}
          </div>
        </div>
      </div>

      {/* Visualizer / Interaction Area */}
      <div className="flex-1 p-6 flex flex-col items-center justify-center bg-gray-50 min-h-[240px]">
        
        {connectionState === ConnectionState.DISCONNECTED && (
          <div className="text-center">
            <div className="mb-4 inline-flex items-center justify-center w-16 h-16 rounded-full bg-white shadow-sm">
               <PlayCircle className="w-8 h-8 text-gray-400" />
            </div>
            <p className="text-gray-500 text-sm">Tap the button below to start a <br/>live demo call with {agent.name}.</p>
          </div>
        )}

        {connectionState === ConnectionState.CONNECTING && (
          <div className="flex flex-col items-center animate-pulse">
            <Loader2 className={`w-10 h-10 mb-4 animate-spin ${isEmergency ? 'text-red-500' : 'text-blue-500'}`} />
            <p className="text-sm font-medium text-gray-600">Connecting to Lifeguard-Pro...</p>
          </div>
        )}

        {connectionState === ConnectionState.CONNECTED && (
          <div className="w-full flex flex-col items-center justify-center">
            {/* Simple Visualizer */}
            <div className="flex items-end justify-center h-24 gap-1.5 mb-6 w-full max-w-[200px]">
              {[...Array(5)].map((_, i) => (
                <div
                  key={`out-${i}`}
                  className={`w-3 rounded-t-md transition-all duration-75 ${isEmergency ? 'bg-red-500' : 'bg-blue-500'}`}
                  style={{ height: `${Math.max(15, outputVol * 100 * (Math.random() * 0.5 + 0.5))}%` }}
                />
              ))}
            </div>
            <p className="text-xs uppercase tracking-widest font-bold text-gray-400 mb-2">
              {outputVol > 0.01 ? `${agent.name.toUpperCase()} SPEAKING` : 'LISTENING...'}
            </p>
            {/* Input Meter */}
             <div className="flex gap-1 h-1.5 w-16 justify-center">
                <div className={`h-full rounded-full transition-all duration-100 bg-gray-300`} style={{ width: `${inputVol * 100}%` }}></div>
             </div>
          </div>
        )}

        {connectionState === ConnectionState.ERROR && (
           <div className="text-center text-red-500">
             <AlertCircle className="w-8 h-8 mx-auto mb-2" />
             <p className="text-sm">Connection failed. Please check your API key or try again.</p>
           </div>
        )}
      </div>

      {/* Controls */}
      <div className="p-6 bg-white border-t border-gray-100">
        <button
          onClick={handleToggleConnection}
          disabled={connectionState === ConnectionState.CONNECTING}
          className={`w-full flex items-center justify-center py-4 px-6 rounded-xl text-white font-bold text-lg shadow-lg transform transition-all active:scale-95 focus:outline-none focus:ring-4 focus:ring-opacity-50 ${buttonColor} ${activeRing} disabled:opacity-70 disabled:cursor-not-allowed`}
        >
          {connectionState === ConnectionState.CONNECTED ? (
            <>
              <Phone className="w-6 h-6 mr-2 rotate-135" /> End Call
            </>
          ) : (
            <>
              <Phone className="w-6 h-6 mr-2" /> Call {agent.name}
            </>
          )}
        </button>
        <p className="text-center text-xs text-gray-400 mt-3">
          Microphone access required for demo.
        </p>
      </div>
    </div>
  );
};

export default AgentCard;