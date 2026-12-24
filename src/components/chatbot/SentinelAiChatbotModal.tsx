import React, { useEffect, useState } from 'react';
import {
  Activity,
  Building2,
  CreditCard,
  Lightbulb,
  Menu,
  MessageSquare,
  Mic,
  Plus,
  Send,
  ShieldCheck,
  Sparkles,
  Square,
  Volume2,
  VolumeX,
  Wind,
  X,
  Zap,
} from 'lucide-react';
import { AuthenticatedUserProfile } from '../../auth/rbac';
import { getRoomName } from '../../data/buildingDirectory';
import { querySentinelRag } from '../../services/sentinelRagEngine';
import { speakSentinelReply, stopSpeaking, toSpeechLang } from '../../services/sentinelVoice';
import { detectLanguage } from '../../services/languageDetect';

interface SentinelAiChatbotModalProps {
  user: AuthenticatedUserProfile | null;
  onClose: () => void;
}

interface ChatMessage {
  id: string;
  sender: 'ai' | 'user';
  text: string;
  sources?: string[];
  blocked?: boolean;
}

interface ChatSession {
  id: string;
  title: string;
  messages: ChatMessage[];
}

function getScopeLabel(user: AuthenticatedUserProfile | null): string {
  if (!user) return 'Guest';
  if (user.role === 'super_admin' || user.role === 'building_manager') {
    return 'Full Building (5 Floors, 50 Rooms)';
  }
  if (user.role === 'floor_manager' && user.assignedFloor) {
    const f = user.assignedFloor;
    return `Floor ${f} (Rooms ${f}01–${f}10)`;
  }
  if (user.role === 'room_user' && user.assignedRoom) {
    return `Room ${user.assignedRoom} (${getRoomName(user.assignedRoom)})`;
  }
  return user.role.replace('_', ' ');
}

function getIstGreeting(): string {
  const hourStr = new Date().toLocaleTimeString('en-GB', {
    timeZone: 'Asia/Kolkata',
    hour12: false,
    hour: '2-digit',
  });
  const h = Number(hourStr);
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

const ACTION_TILES = [
  { label: 'Overview', query: 'Building overview', icon: Building2, bg: 'linear-gradient(135deg, #2563eb, #38bdf8)' },
  { label: 'Energy', query: 'Energy monitoring info', icon: Zap, bg: 'linear-gradient(135deg, #f59e0b, #fb923c)' },
  { label: 'HVAC', query: 'HVAC & temperature guide', icon: Wind, bg: 'linear-gradient(135deg, #06b6d4, #0ea5e9)' },
  { label: 'Lighting', query: 'Lighting control guide', icon: Lightbulb, bg: 'linear-gradient(135deg, #10b981, #34d399)' },
  { label: 'Payments', query: 'What is my booking & payment status?', icon: CreditCard, bg: 'linear-gradient(135deg, #8b5cf6, #a855f7)' },
  { label: 'Security', query: 'Security & RBAC policy', icon: ShieldCheck, bg: 'linear-gradient(135deg, #ec4899, #f43f5e)' },
  { label: 'Status', query: 'My access scope', icon: Activity, bg: 'linear-gradient(135deg, #6366f1, #8b5cf6)' },
];

export const SentinelAiChatbotModal: React.FC<SentinelAiChatbotModalProps> = ({ user, onClose }) => {
  const [input, setInput] = useState('');
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [activeMessages, setActiveMessages] = useState<ChatMessage[]>([]);
  const [lastTopic, setLastTopic] = useState<string | null>(null);
  const [typing, setTyping] = useState(false);
  const [voiceLang, setVoiceLang] = useState<'en-IN' | 'en-US' | 'ta-IN' | 'hi-IN'>('en-IN');
  const [voiceState, setVoiceState] = useState<'idle' | 'listening' | 'processing' | 'error'>('idle');
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [voiceMuted, setVoiceMuted] = useState<boolean>(false);
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState<boolean>(false);
  const [bars, setBars] = useState<number[]>(() => Array(24).fill(6));

  const recognitionRef = React.useRef<any>(null);
  const mediaStreamRef = React.useRef<MediaStream | null>(null);
  const audioCtxRef = React.useRef<AudioContext | null>(null);
  const rafRef = React.useRef<number | null>(null);
  const baseInputRef = React.useRef<string>('');
  const finalTranscriptRef = React.useRef<string>('');
  const cancelledRef = React.useRef<boolean>(false);

  const cleanupAudio = () => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((t) => t.stop());
      mediaStreamRef.current = null;
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    setBars(Array(24).fill(6));
  };

  useEffect(() => {
    return () => {
      cancelledRef.current = true;
      try {
        recognitionRef.current?.stop();
      } catch {}
      cleanupAudio();
    };
  }, []);

  const startVoiceRecording = async () => {
    setVoiceError(null);
    const w = window as any;
    const SpeechRec = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!SpeechRec) {
      setVoiceState('error');
      setVoiceError('Voice typing is not supported in this browser. Please use Chrome or Edge.');
      return;
    }

    baseInputRef.current = input.trim();
    finalTranscriptRef.current = '';
    cancelledRef.current = false;
    setVoiceState('listening');

    // Start real-time Web Audio API waveform
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
      mediaStreamRef.current = stream;
      const AudioCtx = w.AudioContext || w.webkitAudioContext;
      if (AudioCtx) {
        const ctx: AudioContext = new AudioCtx();
        audioCtxRef.current = ctx;
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 64;
        const source = ctx.createMediaStreamSource(stream);
        source.connect(analyser);
        const data = new Uint8Array(analyser.frequencyBinCount);
        const draw = () => {
          analyser.getByteFrequencyData(data);
          const next = Array.from({ length: 24 }, (_, i) => {
            const v = data[i % data.length] || 0;
            return Math.max(4, Math.min(28, Math.round((v / 255) * 28)));
          });
          setBars(next);
          rafRef.current = requestAnimationFrame(draw);
        };
        rafRef.current = requestAnimationFrame(draw);
      }
    } catch {
      // Proceed with SpeechRecognition even if AnalyserNode waveform isn't available
    }

    try {
      const rec = new SpeechRec();
      rec.lang = voiceLang;
      rec.continuous = true;
      rec.interimResults = true;
      rec.maxAlternatives = 1;

      rec.onresult = (event: any) => {
        if (cancelledRef.current) return;
        let interim = '';
        let finalized = '';
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const text = event.results[i][0]?.transcript || '';
          if (event.results[i].isFinal) {
            finalized += `${text} `;
          } else {
            interim += text;
          }
        }
        if (finalized) {
          finalTranscriptRef.current = `${finalTranscriptRef.current} ${finalized}`.replace(/\s+/g, ' ').trim();
        }
        const combined = [baseInputRef.current, finalTranscriptRef.current, interim.trim()]
          .filter(Boolean)
          .join(' ');
        setInput(combined);
      };

      rec.onerror = (event: any) => {
        const code = event?.error || '';
        if (code === 'not-allowed' || code === 'service-not-allowed') {
          setVoiceError('Please allow microphone access in your browser address bar to use voice typing.');
        } else if (code === 'audio-capture') {
          setVoiceError('No microphone was detected. Please connect a microphone.');
        } else if (code === 'no-speech') {
          setVoiceError('No speech detected. Please try again.');
        } else if (code === 'network') {
          setVoiceError('Voice typing requires an active internet connection in Chrome/Edge (network error).');
        } else if (code === 'language-not-supported') {
          setVoiceError('This language is not supported by your browser. Try EN-IN or EN-US.');
        } else if (code !== 'aborted') {
          setVoiceError(`Speech recognition is unavailable (${code || 'unknown error'}). Please try Chrome or Edge.`);
        }
        cleanupAudio();
        setVoiceState('error');
      };

      rec.onend = () => {
        cleanupAudio();
        if (!cancelledRef.current) {
          setVoiceState((prev) => (prev === 'error' ? 'error' : 'idle'));
        }
      };

      recognitionRef.current = rec;
      rec.start();
    } catch {
      cleanupAudio();
      setVoiceState('error');
      setVoiceError('Could not start speech recognition. Please try again.');
    }
  };

  const cancelVoiceRecording = () => {
    cancelledRef.current = true;
    try {
      recognitionRef.current?.stop();
    } catch {}
    cleanupAudio();
    setInput(baseInputRef.current);
    setVoiceError(null);
    setVoiceState('idle');
  };

  const stopVoiceRecording = () => {
    cancelledRef.current = false;
    setVoiceState('processing');
    try {
      recognitionRef.current?.stop();
    } catch {}
    cleanupAudio();
    window.setTimeout(() => setVoiceState('idle'), 250);
  };

  const scopeLabel = getScopeLabel(user);
  const greeting = getIstGreeting();
  const displayName = user?.displayName || 'User';

  useEffect(() => {
    setSessions([]);
    setActiveMessages([]);
    setLastTopic(null);
  }, [user?.uid]);

  const startNewChat = () => {
    if (activeMessages.length > 0) {
      const title = activeMessages.find((m) => m.sender === 'user')?.text.slice(0, 28) || 'Previous chat';
      setSessions((prev) => [{ id: `s-${Date.now()}`, title, messages: activeMessages }, ...prev].slice(0, 10));
    }
    setActiveMessages([]);
    setLastTopic(null);
    setInput('');
  };

  const sendMessage = (text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    const userMsg: ChatMessage = { id: `u-${Date.now()}`, sender: 'user', text: trimmed };
    setActiveMessages((prev) => [...prev, userMsg]);
    setInput('');
    setTyping(true);

    window.setTimeout(() => {
      const reply = querySentinelRag(user, trimmed, lastTopic);
      if (!reply.blocked && trimmed.length >= 3) {
        setLastTopic(trimmed);
      }
      const aiMsg: ChatMessage = {
        id: `a-${Date.now() + 1}`,
        sender: 'ai',
        text: reply.answer,
        sources: reply.sources,
        blocked: reply.blocked,
      };
      setActiveMessages((prev) => [...prev, aiMsg]);
      setTyping(false);
      if (!voiceMuted) {
        setSpeakingId(aiMsg.id);
        speakSentinelReply(aiMsg.text, toSpeechLang(detectLanguage(aiMsg.text)), () => setSpeakingId(null));
      }
    }, 180);
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 120,
        background: '#f5f6fb',
        display: 'flex',
        width: '100vw',
        height: '100dvh',
        overflow: 'hidden',
        fontFamily: "'Inter', 'Manrope', -apple-system, BlinkMacSystemFont, sans-serif",
      }}
    >
      <style>{`
        .sai-chatbot-menu-btn { display: none; }
        .sai-chatbot-backdrop { display: none; }
        @media (max-width: 768px) {
          .sai-chatbot-aside {
            position: fixed !important;
            top: 0;
            left: 0;
            bottom: 0;
            z-index: 140;
            width: min(260px, 82vw) !important;
            transform: translateX(-100%);
            transition: transform 0.22s ease;
            box-shadow: 0 12px 32px rgba(15, 23, 42, 0.24);
          }
          .sai-chatbot-aside.is-open {
            transform: translateX(0);
          }
          .sai-chatbot-backdrop.is-open {
            display: block;
            position: fixed;
            inset: 0;
            z-index: 135;
            background: rgba(15, 23, 42, 0.42);
          }
          .sai-chatbot-menu-btn {
            display: inline-flex !important;
          }
          .sai-chatbot-main {
            width: 100% !important;
          }
          .sai-chatbot-scroll {
            padding: 60px 14px 16px !important;
          }
        }
      `}</style>
      <div
        className={`sai-chatbot-backdrop${mobileSidebarOpen ? ' is-open' : ''}`}
        onClick={() => setMobileSidebarOpen(false)}
      />
      {/* Left Sidebar (Canva AI Style) */}
      <aside
        className={`sai-chatbot-aside${mobileSidebarOpen ? ' is-open' : ''}`}
        style={{
          width: 240,
          background: '#f5f3ff',
          borderRight: '1px solid #e5e7eb',
          display: 'flex',
          flexDirection: 'column',
          padding: 16,
          flexShrink: 0,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 20 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, width: '100%' }}>
            <img
              src="/icons/icon-48x48.png"
              alt="BMS SENTINELAI-X"
              style={{ width: 38, height: 38, objectFit: 'contain', flexShrink: 0 }}
            />
            <span
              style={{
                fontWeight: 800,
                fontSize: 17,
                letterSpacing: '0.03em',
                background: 'linear-gradient(120deg, #1d4ed8 0%, #0284c7 45%, #6d28d9 100%)',
                WebkitBackgroundClip: 'text',
                backgroundClip: 'text',
                color: 'transparent',
                whiteSpace: 'nowrap',
              }}
            >
              SENTINELAI-X
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={startNewChat}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            width: '100%',
            padding: '10px 12px',
            borderRadius: 10,
            border: '1px solid #ddd6fe',
            background: '#ffffff',
            color: '#0f172a',
            fontSize: 13,
            fontWeight: 600,
            cursor: 'pointer',
            marginBottom: 18,
          }}
        >
          <Plus size={16} color="#6d28d9" />
          New chat
        </button>

        <div style={{ fontSize: 11, fontWeight: 700, color: '#64748b', marginBottom: 8 }}>
          Recent Chats
        </div>
        <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 4 }}>
          {sessions.length === 0 ? (
            <div style={{ fontSize: 12, color: '#94a3b8' }}>No previous chats yet.</div>
          ) : (
            sessions.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setActiveMessages(s.messages)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  padding: '8px 10px',
                  borderRadius: 8,
                  border: 'none',
                  background: 'transparent',
                  color: '#334155',
                  fontSize: 12.5,
                  textAlign: 'left',
                  cursor: 'pointer',
                  overflow: 'hidden',
                  whiteSpace: 'nowrap',
                  textOverflow: 'ellipsis',
                }}
              >
                <MessageSquare size={14} style={{ flexShrink: 0 }} />
                <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{s.title}</span>
              </button>
            ))
          )}
        </div>

        <button
          type="button"
          onClick={onClose}
          style={{
            marginTop: 12,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 6,
            padding: '9px 12px',
            borderRadius: 10,
            border: '1px solid #cbd5e1',
            background: '#ffffff',
            color: '#334155',
            fontSize: 12.5,
            fontWeight: 600,
            cursor: 'pointer',
          }}
        >
          <X size={15} /> Close Chatbot
        </button>
      </aside>

      {/* Main Content Area */}
      <main
        className="sai-chatbot-main"
        style={{
          flex: 1,
          background: '#ffffff',
          display: 'flex',
          flexDirection: 'column',
          position: 'relative',
          minWidth: 0,
        }}
      >
        {/* Top Left Mobile Sidebar Toggle */}
        <button
          type="button"
          className="sai-chatbot-menu-btn"
          aria-label="Open chat history"
          onClick={() => setMobileSidebarOpen((o) => !o)}
          style={{
            position: 'absolute',
            top: 14,
            left: 14,
            zIndex: 10,
            width: 36,
            height: 36,
            borderRadius: 10,
            border: '1px solid #e2e8f0',
            background: '#ffffff',
            color: '#334155',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
          }}
        >
          <Menu size={18} />
        </button>
        {/* Top Right Voice Mute & Close Buttons */}
        <div style={{ position: 'absolute', top: 16, right: 20, display: 'inline-flex', alignItems: 'center', gap: 8, zIndex: 10 }}>
          <button
            type="button"
            aria-label={voiceMuted ? 'Unmute voice output' : 'Mute voice output'}
            title={voiceMuted ? 'Voice output muted — click to unmute' : 'Voice output ON — click to mute'}
            onClick={() => {
              if (!voiceMuted) {
                stopSpeaking();
                setSpeakingId(null);
              }
              setVoiceMuted((v) => !v);
            }}
            style={{
              width: 36,
              height: 36,
              borderRadius: 10,
              border: '1px solid #e2e8f0',
              background: voiceMuted ? '#fef2f2' : '#f0fdf4',
              color: voiceMuted ? '#dc2626' : '#059669',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
            }}
          >
            {voiceMuted ? <VolumeX size={17} /> : <Volume2 size={17} />}
          </button>
          <button
            type="button"
            aria-label="Close AI Chatbot"
            onClick={() => {
              stopSpeaking();
              onClose();
            }}
            style={{
              width: 36,
              height: 36,
              borderRadius: 10,
              border: '1px solid #e2e8f0',
              background: '#ffffff',
              color: '#334155',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
            }}
          >
            <X size={18} />
          </button>
        </div>

        {/* Scrollable Chat / Greeting Area */}
        <div
          className="sai-chatbot-scroll"
          style={{
            flex: 1,
            overflowY: 'auto',
            padding: '32px 24px 16px',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
          }}
        >
          {activeMessages.length === 0 ? (
            <div style={{ margin: 'auto', textAlign: 'center', maxWidth: 760 }}>
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, marginBottom: 10, color: '#6d28d9', fontSize: 12, fontWeight: 700 }}>
                <Sparkles size={14} /> BMS SENTINELAI-X AI
              </div>
              <h1
                style={{
                  margin: 0,
                  fontFamily: "'Manrope', 'Inter', system-ui, sans-serif",
                  fontSize: 'clamp(2.25rem, 5vw, 3.6rem)',
                  fontWeight: 500,
                  lineHeight: 1.18,
                  letterSpacing: '-0.025em',
                  background: 'linear-gradient(180deg, #00b4ff 0%, #3b82f6 52%, #7c3aed 100%)',
                  WebkitBackgroundClip: 'text',
                  backgroundClip: 'text',
                  color: 'transparent',
                }}
              >
                How can we help you,
                <br />
                {displayName}?
              </h1>
              <p style={{ margin: '10px 0 0', fontSize: 14.5, color: '#475569' }}>
                SentinelAI-X RAG Assistant • Authorized Scope: <strong>{scopeLabel}</strong>
              </p>
            </div>
          ) : (
            <div style={{ width: '100%', maxWidth: 780, display: 'flex', flexDirection: 'column', gap: 12 }}>
              {activeMessages.map((m) => (
                <div
                  key={m.id}
                  style={{
                    alignSelf: m.sender === 'user' ? 'flex-end' : 'flex-start',
                    maxWidth: '82%',
                    padding: '11px 15px',
                    borderRadius: 16,
                    background:
                      m.sender === 'user'
                        ? 'linear-gradient(135deg, #2563eb, #7c3aed)'
                        : m.blocked
                        ? '#fef2f2'
                        : '#f8fafc',
                    color: m.sender === 'user' ? '#ffffff' : m.blocked ? '#991b1b' : '#0f172a',
                    border: m.sender === 'ai' ? `1px solid ${m.blocked ? '#fecaca' : '#e2e8f0'}` : 'none',
                    fontSize: 13.5,
                    lineHeight: 1.5,
                    whiteSpace: 'pre-line',
                  }}
                >
                  <div>{m.text}</div>
                  {m.sender === 'ai' && (
                    <div style={{ marginTop: 6, display: 'flex', alignItems: 'center', gap: 8 }}>
                      <button
                        type="button"
                        onClick={() => {
                          if (speakingId === m.id) {
                            stopSpeaking();
                            setSpeakingId(null);
                          } else {
                            setSpeakingId(m.id);
                            speakSentinelReply(m.text, toSpeechLang(detectLanguage(m.text)), () => setSpeakingId(null));
                          }
                        }}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 4,
                          fontSize: 11,
                          fontWeight: 600,
                          padding: '2px 8px',
                          borderRadius: 999,
                          border: '1px solid #cbd5e1',
                          background: speakingId === m.id ? '#fef2f2' : '#ffffff',
                          color: speakingId === m.id ? '#dc2626' : '#334155',
                          cursor: 'pointer',
                        }}
                      >
                        {speakingId === m.id ? <Square size={10} fill="currentColor" /> : <Volume2 size={11} />}
                        <span>{speakingId === m.id ? 'Stop' : 'Replay'}</span>
                      </button>
                    </div>
                  )}
                  {m.sources && m.sources.length > 0 && (
                    <div style={{ marginTop: 6, display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                      {m.sources.map((src) => (
                        <span
                          key={src}
                          style={{
                            fontSize: 10.5,
                            fontWeight: 600,
                            padding: '2px 8px',
                            borderRadius: 999,
                            background: '#e2e8f0',
                            color: '#334155',
                          }}
                        >
                          Source: {src}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              ))}
              {typing && (
                <div style={{ alignSelf: 'flex-start', fontSize: 12.5, color: '#64748b', padding: '4px 8px' }}>
                  Retrieving authorized BMS context...
                </div>
              )}
            </div>
          )}
        </div>

        {/* Bottom Icon Row + Rounded Prompt Input */}
        <div style={{ padding: '12px 24px 24px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16 }}>
          {activeMessages.length === 0 && (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 18, flexWrap: 'wrap' }}>
              {ACTION_TILES.map((tile) => {
                const Icon = tile.icon;
                return (
                  <button
                    key={tile.label}
                    type="button"
                    onClick={() => sendMessage(tile.query)}
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      gap: 6,
                      border: 'none',
                      background: 'transparent',
                      cursor: 'pointer',
                    }}
                  >
                    <span
                      style={{
                        width: 44,
                        height: 44,
                        borderRadius: 12,
                        background: tile.bg,
                        color: '#ffffff',
                        display: 'grid',
                        placeItems: 'center',
                        boxShadow: '0 4px 12px rgba(15, 23, 42, 0.12)',
                      }}
                    >
                      <Icon size={20} />
                    </span>
                    <span style={{ fontSize: 11.5, fontWeight: 600, color: '#334155' }}>
                      {tile.label}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {voiceError && (
            <div style={{ width: '100%', maxWidth: 780, fontSize: 12, color: '#dc2626', background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 10, padding: '6px 12px' }}>
              {voiceError}
            </div>
          )}

          {voiceState === 'listening' || voiceState === 'processing' ? (
            <div
              style={{
                width: '100%',
                maxWidth: 780,
                display: 'flex',
                flexDirection: 'column',
                gap: 8,
                padding: '10px 14px',
                borderRadius: 16,
                border: '1.5px solid #ef4444',
                background: '#ffffff',
                boxShadow: '0 6px 24px rgba(220, 38, 38, 0.1)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <button
                  type="button"
                  onClick={cancelVoiceRecording}
                  aria-label="Cancel voice recording"
                  title="Cancel"
                  style={{
                    width: 36,
                    height: 36,
                    borderRadius: '50%',
                    border: '1px solid #cbd5e1',
                    background: '#f8fafc',
                    color: '#334155',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer',
                    flexShrink: 0,
                  }}
                >
                  <X size={16} />
                </button>

                <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 3, height: 30, overflow: 'hidden' }}>
                  {voiceState === 'processing' ? (
                    <span style={{ fontSize: 12.5, fontWeight: 600, color: '#64748b' }}>Processing voice…</span>
                  ) : (
                    bars.map((h, idx) => (
                      <span
                        key={idx}
                        style={{
                          width: 3,
                          height: h,
                          borderRadius: 999,
                          background: idx % 2 === 0 ? '#ef4444' : '#7c3aed',
                          transition: 'height 80ms linear',
                        }}
                      />
                    ))
                  )}
                </div>

                <button
                  type="button"
                  onClick={stopVoiceRecording}
                  aria-label="Stop recording and keep text"
                  title="Stop"
                  style={{
                    width: 36,
                    height: 36,
                    borderRadius: '50%',
                    border: 'none',
                    background: '#dc2626',
                    color: '#ffffff',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer',
                    flexShrink: 0,
                  }}
                >
                  <Square size={14} fill="currentColor" />
                </button>
              </div>
              {input && (
                <div style={{ fontSize: 12.5, color: '#0f172a', padding: '0 4px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {input}
                </div>
              )}
            </div>
          ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage(input);
            }}
            style={{
              width: '100%',
              maxWidth: 780,
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              padding: '10px 14px',
              borderRadius: 16,
              border: '1.5px solid #a78bfa',
              background: '#ffffff',
              boxShadow: '0 6px 24px rgba(124, 58, 237, 0.08)',
            }}
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={`Ask SentinelAI-X about ${scopeLabel}...`}
              style={{
                flex: 1,
                border: 'none',
                outline: 'none',
                fontSize: 14,
                color: '#0f172a',
                background: 'transparent',
                minWidth: 0,
              }}
            />
            <select
              aria-label="Voice input language"
              value={voiceLang}
              onChange={(e) => setVoiceLang(e.target.value as 'en-IN' | 'en-US' | 'ta-IN' | 'hi-IN')}
              style={{
                border: '1px solid #cbd5e1',
                borderRadius: 8,
                padding: '4px 6px',
                fontSize: 11,
                fontWeight: 600,
                color: '#334155',
                background: '#f8fafc',
                cursor: 'pointer',
              }}
            >
              <option value="en-IN">EN-IN</option>
              <option value="en-US">EN-US</option>
              <option value="ta-IN">தமிழ்</option>
              <option value="hi-IN">हिन्दी</option>
            </select>
            <button
              type="button"
              onClick={startVoiceRecording}
              aria-label="Start voice input"
              title="Start voice input"
              style={{
                width: 36,
                height: 36,
                borderRadius: '50%',
                border: '1px solid #cbd5e1',
                background: '#f8fafc',
                color: '#475569',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                flexShrink: 0,
              }}
            >
              <Mic size={16} />
            </button>
            <button
              type="submit"
              aria-label="Send message"
              style={{
                width: 36,
                height: 36,
                borderRadius: 10,
                border: 'none',
                background: 'linear-gradient(135deg, #2563eb, #7c3aed)',
                color: '#ffffff',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                flexShrink: 0,
              }}
            >
              <Send size={16} />
            </button>
          </form>
          )}
        </div>
      </main>
    </div>
  );
};
