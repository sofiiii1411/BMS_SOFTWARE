import React, { useEffect, useRef, useState } from 'react';
import { Mic, Send, Square, Volume2, VolumeX, X } from 'lucide-react';
import { getVisitorIntelSnapshot } from '../../services/visitorAnalytics';
import { detectLanguage } from '../../services/languageDetect';
import { speakSentinelReply, stopSpeaking, toSpeechLang } from '../../services/sentinelVoice';

interface ReportsAdvisorBotProps {
  bookedRooms: number;
  bookableRooms: number;
  availableRooms: number;
  pendingApprovals: number;
  verifiedRevenue: number;
  pendingPaymentAmount: number;
  bhkOccupancyPct: number;
}

interface BotMsg {
  id: string;
  sender: 'ai' | 'user';
  text: string;
}

export const ReportsAdvisorBot: React.FC<ReportsAdvisorBotProps> = ({
  bookedRooms,
  bookableRooms,
  availableRooms,
  pendingApprovals,
  verifiedRevenue,
  pendingPaymentAmount,
  bhkOccupancyPct,
}) => {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [listening, setListening] = useState(false);
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const recognitionRef = useRef<any>(null);
  const [messages, setMessages] = useState<BotMsg[]>([
    {
      id: 'w',
      sender: 'ai',
      text: 'Hi! I am your **Building Reports Advisor**. Ask me how to increase viewers, review faults, occupancy, energy, or revenue — I only answer Building Reports questions.',
    },
  ]);

  useEffect(() => {
    return () => {
      stopSpeaking();
      try {
        recognitionRef.current?.stop();
      } catch {
        // ignore
      }
    };
  }, []);

  const speakMessage = (id: string, text: string, langHint = text) => {
    if (!voiceEnabled) return;
    stopSpeaking();
    setSpeakingId(id);
    speakSentinelReply(text, toSpeechLang(detectLanguage(langHint)), () => {
      setSpeakingId((cur) => (cur === id ? null : cur));
    });
  };

  const stopVoiceInput = () => {
    try {
      recognitionRef.current?.stop();
    } catch {
      // ignore
    }
    setListening(false);
  };

  const toggleVoiceInput = () => {
    if (listening) {
      stopVoiceInput();
      return;
    }
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) {
      setMessages((p) => [
        ...p,
        {
          id: `err-${Date.now()}`,
          sender: 'ai',
          text: 'Voice input is not supported in this browser. Please use Chrome or Edge.',
        },
      ]);
      return;
    }
    stopSpeaking();
    setSpeakingId(null);
    const recognition = new SR();
    recognition.lang = 'en-IN';
    recognition.interimResults = true;
    recognition.continuous = false;
    recognitionRef.current = recognition;

    let finalTranscript = '';
    recognition.onstart = () => setListening(true);
    recognition.onresult = (event: any) => {
      let interim = '';
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const chunk = event.results[i][0].transcript;
        if (event.results[i].isFinal) finalTranscript += chunk;
        else interim += chunk;
      }
      setInput((finalTranscript + interim).trim());
    };
    recognition.onerror = () => {
      setListening(false);
    };
    recognition.onend = () => {
      setListening(false);
      const spoken = finalTranscript.trim();
      if (spoken) {
        send(spoken);
      }
    };
    try {
      recognition.start();
    } catch {
      setListening(false);
    }
  };

  const send = (raw: string) => {
    const q = raw.trim();
    if (!q) return;
    setMessages((p) => [...p, { id: `u-${Date.now()}`, sender: 'user', text: q }]);
    setInput('');
    const lower = q.toLowerCase();

    const isReportTopic =
      /(view|viewer|visitor|traffic|grow|increase|fault|alert|error|issue|problem|occupan|book|available|room|revenue|payment|pending|energy|kwh|kw|power|report|suggest|tip|improve|summary)/i.test(
        lower
      );

    let reply: string;
    if (!isReportTopic) {
      reply =
        'I am the Building Reports Advisor. I can only answer questions about building reports, viewer growth, faults, occupancy, energy, and revenue.';
    } else if (/(view|viewer|visitor|traffic|grow|increase|improve)/i.test(lower)) {
      const intel = getVisitorIntelSnapshot('all');
      reply = `Viewer Growth Suggestions (Current Views: ${300 + intel.totalPageViews}, Unique: ${intel.uniqueVisitors}):\n• Share the 3D Virtual Tour link on social media & Google Business Profile.\n• Highlight available BHK rooms (${availableRooms} free) with instant booking CTAs.\n• Add SEO meta descriptions & verify Google Search Console indexing.\n• Check Mobile vs Desktop split (Mobile: ${intel.deviceBreakdown.find((d) => d.label === 'Mobile')?.count ?? 0}) and keep mobile loading fast.`;
    } else if (/(fault|alert|error|issue|problem)/i.test(lower)) {
      reply = `Fault & Operations Check:\n• Pending booking approvals: ${pendingApprovals}\n• Pending payment amount: ₹${pendingPaymentAmount.toLocaleString('en-IN')}\n• Tip: Review Floor-by-Floor load (kW) spikes and follow up on pending payments to convert holds into verified bookings.`;
    } else if (/(revenue|payment|pending|money|income|inr)/i.test(lower)) {
      reply = `Revenue Report Summary:\n• Verified Revenue: ₹${verifiedRevenue.toLocaleString('en-IN')}\n• Pending Amount: ₹${pendingPaymentAmount.toLocaleString('en-IN')}\n• Tip: Follow up on ${pendingApprovals} pending approval(s) to increase verified revenue.`;
    } else {
      reply = `Building Report Summary:\n• BHK Occupancy: ${bhkOccupancyPct}% (${bookedRooms}/${bookableRooms} booked, ${availableRooms} available)\n• Verified Revenue: ₹${verifiedRevenue.toLocaleString('en-IN')}\n• Pending Amount: ₹${pendingPaymentAmount.toLocaleString('en-IN')}\n• Ask "how to increase viewers?" or "any faults?" for focused suggestions.`;
    }

    const aiId = `a-${Date.now() + 1}`;
    setMessages((p) => [...p, { id: aiId, sender: 'ai', text: reply }]);
    speakMessage(aiId, reply, q);
  };

  return (
    <>
      {open && (
        <div
          role="dialog"
          aria-label="Building Reports Advisor"
          style={{
            position: 'fixed',
            right: 20,
            bottom: 76,
            zIndex: 115,
            width: 'min(310px, calc(100vw - 24px))',
            height: 'min(380px, calc(100dvh - 100px))',
            borderRadius: 16,
            overflow: 'hidden',
            background: '#ffffff',
            border: '1px solid #cbd5e1',
            boxShadow: '0 16px 40px rgba(15,23,42,0.2)',
            display: 'flex',
            flexDirection: 'column',
            fontFamily: "'Inter', 'Manrope', system-ui, sans-serif",
          }}
        >
          <div
            style={{
              background: 'linear-gradient(135deg, #2563eb 0%, #6d28d9 100%)',
              color: '#fff',
              padding: '10px 12px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <div>
              <div style={{ fontSize: 13, fontWeight: 700, lineHeight: 1.1 }}>Reports Advisor</div>
              <div style={{ fontSize: 10, opacity: 0.85 }}>Building Reports Only</div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <button
                type="button"
                onClick={() => {
                  const next = !voiceEnabled;
                  setVoiceEnabled(next);
                  if (!next) {
                    stopSpeaking();
                    setSpeakingId(null);
                  }
                }}
                aria-label={voiceEnabled ? 'Mute voice replies' : 'Enable voice replies'}
                title={voiceEnabled ? 'Voice replies ON (click to mute)' : 'Voice replies OFF (click to enable)'}
                style={{
                  width: 26,
                  height: 26,
                  borderRadius: 7,
                  border: 'none',
                  background: 'rgba(255,255,255,0.18)',
                  color: '#fff',
                  display: 'grid',
                  placeItems: 'center',
                  cursor: 'pointer',
                }}
              >
                {voiceEnabled ? <Volume2 size={14} /> : <VolumeX size={14} />}
              </button>
              <button
                type="button"
                onClick={() => {
                  stopSpeaking();
                  stopVoiceInput();
                  setSpeakingId(null);
                  setOpen(false);
                }}
                aria-label="Close"
                style={{
                  width: 26,
                  height: 26,
                  borderRadius: 7,
                  border: 'none',
                  background: 'rgba(255,255,255,0.18)',
                  color: '#fff',
                  display: 'grid',
                  placeItems: 'center',
                  cursor: 'pointer',
                }}
              >
                <X size={14} />
              </button>
            </div>
          </div>
          <div style={{ flex: 1, overflowY: 'auto', padding: 10, display: 'flex', flexDirection: 'column', gap: 8, background: '#f8fafc' }}>
            {messages.map((m) => (
              <div
                key={m.id}
                style={{
                  alignSelf: m.sender === 'user' ? 'flex-end' : 'flex-start',
                  maxWidth: '88%',
                  padding: '8px 10px',
                  borderRadius: 12,
                  background: m.sender === 'user' ? '#2563eb' : '#fff',
                  color: m.sender === 'user' ? '#fff' : '#0f172a',
                  border: m.sender === 'ai' ? '1px solid #e2e8f0' : 'none',
                  fontSize: 12,
                  lineHeight: 1.45,
                  whiteSpace: 'pre-line',
                }}
              >
                {m.text}
                {m.sender === 'ai' && (
                  <button
                    type="button"
                    onClick={() => {
                      if (speakingId === m.id) {
                        stopSpeaking();
                        setSpeakingId(null);
                      } else {
                        stopSpeaking();
                        setSpeakingId(m.id);
                        speakSentinelReply(m.text, toSpeechLang(detectLanguage(m.text)), () => {
                          setSpeakingId((cur) => (cur === m.id ? null : cur));
                        });
                      }
                    }}
                    aria-label={speakingId === m.id ? 'Stop speaking' : 'Play answer in voice'}
                    title={speakingId === m.id ? 'Stop speaking' : 'Speak answer'}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 4,
                      marginTop: 6,
                      padding: '2px 7px',
                      borderRadius: 999,
                      border: '1px solid #cbd5e1',
                      background: speakingId === m.id ? '#eff6ff' : '#f8fafc',
                      color: speakingId === m.id ? '#2563eb' : '#475569',
                      fontSize: 10,
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    {speakingId === m.id ? <Square size={10} /> : <Volume2 size={11} />}
                    {speakingId === m.id ? 'Stop' : 'Listen'}
                  </button>
                )}
              </div>
            ))}
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              send(input);
            }}
            style={{ padding: 8, borderTop: '1px solid #e2e8f0', background: '#fff', display: 'flex', gap: 6 }}
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about reports, viewers, faults..."
              style={{ flex: 1, border: '1px solid #cbd5e1', borderRadius: 999, padding: '6px 11px', fontSize: 12, outline: 'none', minWidth: 0 }}
            />
            <button
              type="button"
              onClick={toggleVoiceInput}
              aria-label={listening ? 'Stop voice input' : 'Start voice input'}
              title={listening ? 'Stop listening' : 'Start voice input'}
              style={{
                width: 30,
                height: 30,
                borderRadius: '50%',
                border: 'none',
                background: listening ? '#ef4444' : '#f1f5f9',
                color: listening ? '#fff' : '#334155',
                display: 'grid',
                placeItems: 'center',
                cursor: 'pointer',
                flexShrink: 0,
              }}
            >
              {listening ? <Square size={12} /> : <Mic size={14} />}
            </button>
            <button
              type="submit"
              aria-label="Send"
              style={{ width: 30, height: 30, borderRadius: '50%', border: 'none', background: '#2563eb', color: '#fff', display: 'grid', placeItems: 'center', cursor: 'pointer', flexShrink: 0 }}
            >
              <Send size={13} />
            </button>
          </form>
        </div>
      )}

      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label="Open Building Reports Advisor"
        title="Building Reports Advisor"
        style={{
          position: 'fixed',
          right: 20,
          bottom: 20,
          zIndex: 116,
          width: 46,
          height: 46,
          padding: 0,
          overflow: 'hidden',
          borderRadius: '50%',
          border: 'none',
          background: '#2563eb',
          boxShadow: '0 8px 22px rgba(37,99,235,0.36)',
          display: 'grid',
          placeItems: 'center',
          cursor: 'pointer',
        }}
      >
        {open ? (
          <X size={20} color="#fff" />
        ) : (
          <img src="/images/chatbot-icon.jpg" alt="Reports Advisor" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
        )}
      </button>
    </>
  );
};
