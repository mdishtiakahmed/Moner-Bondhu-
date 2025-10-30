import React, { useState, useEffect, useRef, useCallback } from 'react';
import useLocalStorage from '../hooks/useLocalStorage';
import { getCouplesCounselingResponse } from '../services/geminiService';
import { Message, Role } from '../types';
import ChatMessage from './ChatMessage';

// WebRTC STUN server configuration
const iceServers = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
  ],
};

type ConnectionStatus = 'disconnected' | 'connecting' | 'connected' | 'error';

interface CouplesChatProps {
  onBack: () => void;
}

const CouplesChat: React.FC<CouplesChatProps> = ({ onBack }) => {
  const [sessionKey, setSessionKey] = useState('');
  const [role, setRole] = useState<Role.PartnerA | Role.PartnerB | null>(null);
  const [status, setStatus] = useState<ConnectionStatus>('disconnected');
  const [connectionCode, setConnectionCode] = useState('');
  const [pasteCode, setPasteCode] = useState('');
  
  const [messages, setMessages] = useLocalStorage<Message[]>('couplesChatHistory_placeholder', []);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  
  const peerConnection = useRef<RTCPeerConnection | null>(null);
  const dataChannel = useRef<RTCDataChannel | null>(null);
  const localStream = useRef<MediaStream | null>(null);

  const localVideoRef = useRef<HTMLVideoElement>(null);
  const remoteVideoRef = useRef<HTMLVideoElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  
  // Update localStorage key when sessionKey is set
  const [storedMessages, setStoredMessages] = useLocalStorage<Message[]>(
    sessionKey ? `couplesChat_${sessionKey}` : 'couplesChat_temp',
    []
  );

  useEffect(() => {
    // Sync local state with localStorage state
    if (sessionKey) {
        setMessages(storedMessages);
    }
  }, [sessionKey, storedMessages, setMessages]);


  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  const cleanup = useCallback(() => {
    console.log('Cleaning up connections...');
    if (localStream.current) {
        localStream.current.getTracks().forEach(track => track.stop());
        localStream.current = null;
    }
    if (dataChannel.current) {
        dataChannel.current.close();
        dataChannel.current = null;
    }
    if (peerConnection.current) {
        peerConnection.current.close();
        peerConnection.current = null;
    }
    if (localVideoRef.current) localVideoRef.current.srcObject = null;
    if (remoteVideoRef.current) remoteVideoRef.current.srcObject = null;
  }, []);

  useEffect(() => {
    return () => {
      cleanup();
    };
  }, [cleanup]);


  const setupPeerConnection = useCallback(() => {
    cleanup();
    const pc = new RTCPeerConnection(iceServers);
    peerConnection.current = pc;

    pc.onicecandidate = (event) => {
        if (event.candidate) {
            // In modern browsers, candidates are often bundled in the offer/answer
            console.log('ICE candidate found');
        } else {
             console.log('All ICE candidates have been gathered.');
             if(pc.localDescription) {
                setConnectionCode(JSON.stringify(pc.localDescription));
             }
        }
    };
    
    pc.ontrack = (event) => {
      if (remoteVideoRef.current) {
        remoteVideoRef.current.srcObject = event.streams[0];
      }
    };

    pc.ondatachannel = (event) => {
      const channel = event.channel;
      dataChannel.current = channel;
      setupDataChannel(channel);
    };

    return pc;
  }, [cleanup]);

  const setupDataChannel = (channel: RTCDataChannel) => {
      channel.onopen = () => {
        setStatus('connected');
        setMessages(prev => prev.length === 0 ? [{ role: Role.Model, text: "Connection successful! You can now chat and start a video call."}] : prev);
      };
      channel.onmessage = (event) => {
        const msg = JSON.parse(event.data);
        setStoredMessages(prev => [...prev, msg]);
      };
      channel.onclose = () => {
        setStatus('disconnected');
      };
  }

  const startVideoCall = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      localStream.current = stream;
      if (localVideoRef.current) {
        localVideoRef.current.srcObject = stream;
      }
      if (peerConnection.current) {
        stream.getTracks().forEach(track => peerConnection.current?.addTrack(track, stream));
      }
    } catch (err) {
      console.error('Error accessing media devices.', err);
    }
  };

  const createSession = async () => {
    if (!sessionKey.trim()) { alert("Please enter a session key."); return; }
    setRole(Role.PartnerA);
    setStatus('connecting');

    const pc = setupPeerConnection();
    const channel = pc.createDataChannel('chat');
    dataChannel.current = channel;
    setupDataChannel(channel);

    try {
        const offer = await pc.createOffer();
        await pc.setLocalDescription(offer);
    } catch (error) {
        console.error("Error creating offer:", error);
        setStatus('error');
    }
  };

  const joinSession = async () => {
    if (!sessionKey.trim()) { alert("Please enter a session key."); return; }
    if (!pasteCode.trim()) { alert("Please paste the offer code from your partner."); return; }
    
    setRole(Role.PartnerB);
    setStatus('connecting');
    const pc = setupPeerConnection();

    try {
      const offer = JSON.parse(pasteCode);
      await pc.setRemoteDescription(new RTCSessionDescription(offer));
      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);
    } catch (error) {
      console.error("Error creating answer:", error);
      setStatus('error');
    }
  };
  
  const completeConnection = async () => {
    if (!pasteCode.trim()) { alert("Please paste the answer code from your partner."); return; }
    if (peerConnection.current) {
      try {
        const answer = JSON.parse(pasteCode);
        await peerConnection.current.setRemoteDescription(new RTCSessionDescription(answer));
      } catch (error) {
        console.error("Failed to set remote description:", error);
        setStatus('error');
      }
    }
  };

  const sendMessage = (msg: Message) => {
      if (dataChannel.current && dataChannel.current.readyState === 'open') {
          dataChannel.current.send(JSON.stringify(msg));
          setStoredMessages(prev => [...prev, msg]);
      }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || !role) return;
    const userMessage: Message = { role, text: input };
    sendMessage(userMessage);
    setInput('');
  };

  const handleAskCounselor = async () => {
    if (!input.trim() || !role || isLoading) return;
    const userMessage: Message = { role, text: input };
    sendMessage(userMessage);
    setInput('');
    setIsLoading(true);

    const historyWithNewMessage = [...storedMessages, userMessage];

    try {
      const modelResponseText = await getCouplesCounselingResponse(historyWithNewMessage);
      const modelMessage: Message = { role: Role.Model, text: modelResponseText };
      sendMessage(modelMessage); // This sends to partner and updates local state
    } catch (error) {
      console.error("Failed to get counseling response:", error);
      const errorMessage: Message = { role: Role.Model, text: "Sorry, I encountered an error. Please try again." };
      sendMessage(errorMessage);
    } finally {
      setIsLoading(false);
    }
  };


  const renderContent = () => {
    if (status === 'connected') {
      return (
         <>
          <main className="flex-1 overflow-y-auto p-6 space-y-4">
            <div className="grid grid-cols-2 gap-4">
                <div>
                    <video ref={localVideoRef} autoPlay playsInline muted className="w-full rounded-lg bg-gray-900 aspect-video"></video>
                    <p className="text-center text-sm mt-1">{role === Role.PartnerA ? 'You (Partner A)' : 'You (Partner B)'}</p>
                </div>
                <div>
                    <video ref={remoteVideoRef} autoPlay playsInline className="w-full rounded-lg bg-gray-900 aspect-video"></video>
                    <p className="text-center text-sm mt-1">{role === Role.PartnerA ? 'Partner B' : 'Partner A'}</p>
                </div>
            </div>
            {messages.map((msg, index) => (
              <ChatMessage key={index} message={msg} />
            ))}
            {isLoading && <ChatMessage message={{ role: Role.Model, text: '...' }} isLoading={true} />}
            <div ref={messagesEndRef} />
          </main>
          <footer className="p-4 border-t border-gray-200 dark:border-gray-700">
             <div className="flex justify-center mb-2">
                 <button onClick={startVideoCall} className="py-2 px-4 text-sm bg-green-500 text-white rounded-full hover:bg-green-600 transition-colors">Start Video Call</button>
             </div>
            <form onSubmit={handleSubmit} className="flex items-center space-x-2">
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Type your message..."
                className="flex-1 p-3 bg-gray-100 dark:bg-gray-700 rounded-full focus:outline-none focus:ring-2 focus:ring-blue-500"
                disabled={isLoading}
              />
              <button type="submit" disabled={isLoading || !input.trim()} className="p-3 bg-blue-500 text-white rounded-full disabled:bg-gray-400 hover:bg-blue-600 transition-colors">Send</button>
              <button type="button" onClick={handleAskCounselor} disabled={isLoading || !input.trim()} className="px-4 py-3 bg-teal-500 text-white rounded-full disabled:bg-gray-400 hover:bg-teal-600 transition-colors text-sm font-semibold">Ask for Advice</button>
            </form>
          </footer>
        </>
      );
    }

    return (
        <div className="flex flex-col items-center justify-center h-full p-6 text-center">
            { status === 'disconnected' && (
                <>
                    <h2 className="text-2xl font-bold mb-4">Couples Session Setup</h2>
                    <p className="mb-6 text-gray-400">Enter a shared, secret session key to create or join a session.</p>
                    <input
                        type="password"
                        value={sessionKey}
                        onChange={(e) => setSessionKey(e.target.value)}
                        placeholder="Enter Session Key (e.g., 'our_secret_123')"
                        className="w-full max-w-sm p-3 mb-4 bg-gray-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                    <div className="flex gap-4">
                        <button onClick={createSession} className="px-6 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600">Create Session (Partner A)</button>
                        <button onClick={() => setStatus('connecting')} className="px-6 py-2 bg-purple-500 text-white rounded-lg hover:bg-purple-600">Join Session (Partner B)</button>
                    </div>
                </>
            )}

            { status === 'connecting' && !connectionCode && role === Role.PartnerA && (
                <p>Creating your session... Please wait.</p>
            )}

            { status === 'connecting' && connectionCode && role === Role.PartnerA && (
                <div className="w-full max-w-lg">
                    <h3 className="text-xl font-semibold">1. Send this code to Partner B</h3>
                    <textarea readOnly value={connectionCode} className="w-full h-32 p-2 mt-2 bg-gray-900 rounded-md text-xs" />
                    <button onClick={() => navigator.clipboard.writeText(connectionCode)} className="mt-2 px-4 py-2 bg-green-600 rounded-md">Copy Code</button>
                    <h3 className="text-xl font-semibold mt-6">2. Paste Partner B's code here</h3>
                    <textarea value={pasteCode} onChange={e => setPasteCode(e.target.value)} className="w-full h-32 p-2 mt-2 bg-gray-700 rounded-md text-xs" placeholder="Paste answer code here..." />
                    <button onClick={completeConnection} className="mt-2 px-4 py-2 bg-blue-500 rounded-md">Connect</button>
                </div>
            )}
            
            { status === 'connecting' && role !== Role.PartnerA && !connectionCode && (
                 <div className="w-full max-w-lg">
                    <h3 className="text-xl font-semibold">Paste Partner A's code here</h3>
                     <input
                        type="password"
                        value={sessionKey}
                        onChange={(e) => setSessionKey(e.target.value)}
                        placeholder="Enter the SAME Session Key"
                        className="w-full p-3 mb-4 bg-gray-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                    <textarea value={pasteCode} onChange={e => setPasteCode(e.target.value)} className="w-full h-32 p-2 mt-2 bg-gray-700 rounded-md text-xs" placeholder="Paste offer code here..." />
                    <button onClick={joinSession} className="mt-2 px-4 py-2 bg-blue-500 rounded-md">Generate My Code</button>
                </div>
            )}

            { status === 'connecting' && connectionCode && role === Role.PartnerB && (
                 <div className="w-full max-w-lg">
                    <h3 className="text-xl font-semibold">Send this code back to Partner A</h3>
                    <p className="text-sm text-gray-400">Once they connect using this code, the chat will start automatically.</p>
                    <textarea readOnly value={connectionCode} className="w-full h-32 p-2 mt-2 bg-gray-900 rounded-md text-xs" />
                    <button onClick={() => navigator.clipboard.writeText(connectionCode)} className="mt-2 px-4 py-2 bg-green-600 rounded-md">Copy Code</button>
                 </div>
            )}
            
            { status === 'error' && (
                <p className="text-red-400">Connection failed. Please double-check the codes and try again.</p>
            )}

        </div>
    );
  }

  return (
    <div className="flex flex-col h-full bg-white dark:bg-gray-800 rounded-lg shadow-2xl overflow-hidden">
      <header className="flex items-center justify-between p-4 border-b border-gray-200 dark:border-gray-700">
        <button onClick={onBack} className="text-blue-500 hover:text-blue-600 transition-colors">&larr; Back</button>
        <h1 className="text-xl font-bold text-blue-500">Couples Counseling</h1>
        <div className="w-16"></div>
      </header>
      {renderContent()}
    </div>
  );
};

export default CouplesChat;
