import React, { useEffect, useRef, useState } from 'react';
import { Bot, Mic, Send, Square, Volume2, VolumeX, X } from 'lucide-react';
import { useAuth } from '../../auth/AuthContext';
import { querySentinelRag } from '../../services/sentinelRagEngine';
import { speakSentinelReply, stopSpeaking, toSpeechLang } from '../../services/sentinelVoice';
import { detectLanguage } from '../../services/languageDetect';
import { offlineSqliteDb } from '../../storage/offlineSqliteDb';
import {
  createSentinelPayOrder,
  getQrImageUrl,
  SentinelPayOrder,
} from '../../services/sentinelPayService';

const BOOKABLE_ROOMS = [201, 202, 203, 207, 208, 401, 402, 403, 501];

type BookingStep = 'name' | 'email' | 'phone' | 'pin' | 'duration' | 'password';
interface BookingDraft {
  step: BookingStep;
  roomNumbers: number[];
  fullName: string;
  email: string;
  phone: string;
  pin: string;
  durationDays: number;
}

interface WidgetMessage {
  id: string;
  sender: 'ai' | 'user';
  text: string;
}

const RobotLauncherIcon: React.FC = () => (
  <img
    src="/images/chatbot-icon.jpg"
    alt="AI Assistant"
    draggable={false}
    style={{
      width: '100%',
      height: '100%',
      objectFit: 'cover',
      borderRadius: '50%',
      display: 'block',
      pointerEvents: 'none',
    }}
  />
);

export const FrontPageVoiceAssistant: React.FC = () => {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [muted, setMuted] = useState(false);
  const [listening, setListening] = useState(false);
  const [voiceErr, setVoiceErr] = useState<string | null>(null);
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const [lastTopic, setLastTopic] = useState<string | null>(null);
  const [bookingDraft, setBookingDraft] = useState<BookingDraft | null>(null);
  const [qrOrder, setQrOrder] = useState<SentinelPayOrder | null>(null);
  const [qrError, setQrError] = useState<string | null>(null);
  const [messages, setMessages] = useState<WidgetMessage[]>([
    {
      id: 'welcome',
      sender: 'ai',
      text: 'Hello! I am SentinelAI, your BMS assistant. Ask me about rooms, bookings, HVAC, lighting, or energy.',
    },
  ]);

  const recRef = useRef<any>(null);
  const endRef = useRef<HTMLDivElement | null>(null);
  const [pos, setPos] = useState<{ x: number; y: number }>(() => ({
    x: 20,
    y: typeof window !== 'undefined' ? window.innerHeight - 82 : 520,
  }));
  const dragRef = useRef<{ startX: number; startY: number; origX: number; origY: number; moved: boolean } | null>(null);

  const handlePointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    dragRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      origX: pos.x,
      origY: pos.y,
      moved: false,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    const d = dragRef.current;
    if (!d) return;
    const dx = e.clientX - d.startX;
    const dy = e.clientY - d.startY;
    if (Math.hypot(dx, dy) > 4) d.moved = true;
    const nx = Math.max(8, Math.min(window.innerWidth - 70, d.origX + dx));
    const ny = Math.max(8, Math.min(window.innerHeight - 70, d.origY + dy));
    setPos({ x: nx, y: ny });
  };

  const handlePointerUp = () => {
    const d = dragRef.current;
    dragRef.current = null;
    if (d && !d.moved) {
      setOpen((o) => !o);
    }
  };

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, open]);

  useEffect(() => {
    return () => {
      stopSpeaking();
      try {
        recRef.current?.stop();
      } catch {}
    };
  }, []);

  const send = (text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    const isPasswordStep = bookingDraft?.step === 'password';
    const userMsg: WidgetMessage = {
      id: `u-${Date.now()}`,
      sender: 'user',
      text: isPasswordStep ? '••••••' : trimmed,
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setVoiceErr(null);

    const say = (answer: string) => {
      const aiMsg: WidgetMessage = { id: `a-${Date.now() + 1}`, sender: 'ai', text: answer };
      setMessages((prev) => [...prev, aiMsg]);
      if (!muted) {
        setSpeakingId(aiMsg.id);
        speakSentinelReply(aiMsg.text, toSpeechLang(detectLanguage(aiMsg.text)), () => setSpeakingId(null));
      }
    };

    // Cancel active booking flow
    if (bookingDraft && /^(cancel|stop|exit)$/i.test(trimmed)) {
      setBookingDraft(null);
      say('Booking cancelled. How else can I help you?');
      return;
    }

    const stepPrompt = (d: BookingDraft): string => {
      switch (d.step) {
        case 'name':
          return `To continue booking Room${d.roomNumbers.length > 1 ? 's' : ''} ${d.roomNumbers.join(', ')}, what is your full name?`;
        case 'email':
          return 'To continue, please enter your email address.';
        case 'phone':
          return 'To continue, please enter your 10-digit mobile number.';
        case 'pin':
          return `To continue, please enter the room PIN for Room ${d.roomNumbers[0]}.`;
        case 'duration':
          return 'To continue, how many days would you like to book? (e.g., 1, 7, or 30)';
        case 'password':
          return 'To continue, please enter a password for your account (input will be hidden).';
      }
    };

    const resume = (answer: string) => {
      say(bookingDraft ? `${answer}\n\n${stepPrompt(bookingDraft)}` : answer);
    };

    // Room type / BHK side question (preserves booking context)
    if (/\bwhat is a? ?bhk\b|\bbhk\b.*(mean|stand)/i.test(trimmed)) {
      resume('BHK stands for Bedroom, Hall, and Kitchen. For example, 1 BHK has 1 bedroom, 2 BHK has 2 bedrooms, and 3 BHK has 3 bedrooms.');
      return;
    }
    if (/\b(double|1|2|3|single|luxury)?\s*bhk\b/i.test(trimmed) && /\b([1-5]\d{2})\b/.test(trimmed)) {
      const r = Number((trimmed.match(/\b([1-5]\d{2})\b/) || [])[1]);
      const typeMap: Record<number, string> = {
        201: '2 BHK', 202: '2 BHK', 203: '1 BHK', 207: '2 BHK', 208: '1 BHK',
        401: '3 BHK', 402: '2 BHK', 403: '2 BHK', 501: 'Luxury Living / BHK',
      };
      resume(typeMap[r] ? `Room ${r} is a ${typeMap[r]} room.` : `Room ${r} is a non-bookable commercial/service room.`);
      return;
    }

    // Room price / duration side question (preserves booking context)
    if (/(cost|price|how much|rent|rate|kiraya|hour|hourly|daily|weekly|monthly|per day|per hour|விலை|किराया)/i.test(trimmed)) {
      const tiers = offlineSqliteDb.getPricingTiers().filter((t) => t.enabled);
      const isHourly = /hour|hr/i.test(trimmed);
      const isWeekly = /week/i.test(trimmed);
      const isMonthly = /month/i.test(trimmed);
      const picked = isHourly
        ? tiers.filter((t) => t.hours <= 12)
        : isWeekly
        ? tiers.filter((t) => t.hours >= 7 * 24 && t.hours <= 15 * 24)
        : isMonthly
        ? tiers.filter((t) => t.hours >= 15 * 24)
        : tiers.filter((t) => t.hours >= 24 && t.hours <= 7 * 24);
      const list = (picked.length ? picked : tiers.slice(0, 6))
        .map((t) => `• ${t.label}: 1 BHK ₹${t.price1Bhk.toLocaleString('en-IN')} | 2 BHK ₹${t.price2Bhk.toLocaleString('en-IN')}`)
        .join('\n');
      resume(`Room Pricing (INR):\n${list}`);
      return;
    }

    // "instead" / change room mid-flow (preserves name/email/phone/duration)
    if (bookingDraft && /\binstead\b|\bchange\b|\bswitch\b/i.test(trimmed) && /\b([1-5]\d{2})\b/.test(trimmed)) {
      const newRooms = Array.from(new Set((trimmed.match(/\b[1-5]\d{2}\b/g) || []).map(Number))).sort((a, b) => a - b);
      const valid = newRooms.filter((r) => BOOKABLE_ROOMS.includes(r) && !offlineSqliteDb.getActiveBookedUserForRoom(r));
      if (valid.length === 0) {
        resume(`Sorry, Room ${newRooms.join(', ')} is not available for booking.`);
        return;
      }
      const updated = { ...bookingDraft, roomNumbers: valid };
      setBookingDraft(updated);
      say(`Updated your booking to Room${valid.length > 1 ? 's' : ''} ${valid.join(', ')}.\n\n${stepPrompt(updated)}`);
      return;
    }

    // Active step-by-step booking flow (auto-exit if user asks a new question instead of answering the field)
    const looksLikeNewQuestion =
      /\?/.test(trimmed) ||
      /^(what|how|which|where|when|who|is|are|show|tell|list|give|check|available|cost|price|hi+|hello+|hey+|heelo)\b/i.test(
        trimmed
      ) ||
      (bookingDraft?.step === 'name' && trimmed.split(/\s+/).length > 4);

    if (bookingDraft && !looksLikeNewQuestion) {
      if (bookingDraft.step === 'name') {
        setBookingDraft({ ...bookingDraft, fullName: trimmed, step: 'email' });
        say('Great! Please enter your email address.');
        return;
      }
      if (bookingDraft.step === 'email') {
        setBookingDraft({ ...bookingDraft, email: trimmed, step: 'phone' });
        say('Thanks! Please enter your 10-digit mobile number.');
        return;
      }
      if (bookingDraft.step === 'phone') {
        const digits = trimmed.replace(/\D/g, '').slice(-10);
        const pinRoom = bookingDraft.roomNumbers[0];
        setBookingDraft({ ...bookingDraft, phone: `+91-${digits || trimmed}`, step: 'pin' });
        say(`Now enter the room PIN for Room ${pinRoom}${bookingDraft.roomNumbers.length > 1 ? ` (covers ${bookingDraft.roomNumbers.join(', ')})` : ''}.`);
        return;
      }
      if (bookingDraft.step === 'pin') {
        setBookingDraft({ ...bookingDraft, pin: trimmed, step: 'duration' });
        say('How many days would you like to book? (e.g., 1, 7, or 30)');
        return;
      }
      if (bookingDraft.step === 'duration') {
        const days = Math.max(1, parseInt(trimmed.replace(/\D/g, ''), 10) || 1);
        setBookingDraft({ ...bookingDraft, durationDays: days, step: 'password' });
        say('Finally, create a password for your account (input will be hidden).');
        return;
      }
      if (bookingDraft.step === 'password') {
        const draft = bookingDraft;
        setBookingDraft(null);
        try {
          const tiers = offlineSqliteDb.getPricingTiers().filter((t) => t.enabled);
          const tier =
            tiers.find((t) => t.hours === draft.durationDays * 24) ||
            tiers.find((t) => t.hours === 24) ||
            tiers[0];
          const priceForRoom = (r: number) => {
            const isOneBhk = [203, 208].includes(r);
            return tier ? (isOneBhk ? tier.price1Bhk : tier.price2Bhk) : draft.durationDays * 2000;
          };
          const createdIds: string[] = [];
          let totalInr = 0;
          for (const r of draft.roomNumbers) {
            const createdReg = offlineSqliteDb.registerCustomerWithPin({
              fullName: draft.fullName,
              personalEmail: draft.email,
              phone: draft.phone,
              phoneCountry: 'IN',
              accountType: 'room_user',
              floor: Math.floor(r / 100),
              roomNumber: r,
              roomPin: draft.pin,
              password: trimmed,
              requestedDurationDays: draft.durationDays,
            });
            createdIds.push(createdReg.id);
            totalInr += priceForRoom(r);
          }
          const breakdown = draft.roomNumbers
            .map((r) => `• Room ${r}: ₹${priceForRoom(r).toLocaleString('en-IN')}`)
            .join('\n');

          setQrError(null);
          setQrOrder(null);
          say(
            `Booking submitted for Room${draft.roomNumbers.length > 1 ? 's' : ''} ${draft.roomNumbers.join(', ')} (${draft.durationDays} day${draft.durationDays > 1 ? 's' : ''})!\n${breakdown}\nTotal: ₹${totalInr.toLocaleString('en-IN')}\nGenerating your dynamic SentinelPay QR...`
          );
          createSentinelPayOrder({
            bookingId: createdIds[0],
            roomNumber: draft.roomNumbers[0],
            customerUserId: draft.email,
            customerName: draft.fullName,
            customerEmail: draft.email,
            customerPhone: draft.phone,
            durationLabel: `${draft.durationDays} Day${draft.durationDays > 1 ? 's' : ''} (${draft.roomNumbers.join(', ')})`,
            amountInr: totalInr,
          })
            .then((order) => setQrOrder(order))
            .catch(() =>
              setQrError(
                'SentinelPay server (127.0.0.1:4176) is offline. Please start it or pay via /login → Register now.'
              )
            );
        } catch (err: any) {
          say(`Could not complete booking: ${err?.message || 'Please check your details.'}`);
        }
        return;
      }
    }

    // Detect single or multiple "book room 201, 202 and 207" intent
    if (/\bbook\b/i.test(trimmed) && /\b[1-5]\d{2}\b/.test(trimmed)) {
      const requested = Array.from(
        new Set((trimmed.match(/\b[1-5]\d{2}\b/g) || []).map(Number))
      ).sort((a, b) => a - b);
      const validRooms = requested.filter(
        (r) => BOOKABLE_ROOMS.includes(r) && !offlineSqliteDb.getActiveBookedUserForRoom(r)
      );
      const invalidRooms = requested.filter((r) => !validRooms.includes(r));
      if (validRooms.length === 0) {
        const alts = BOOKABLE_ROOMS.filter((r) => !offlineSqliteDb.getActiveBookedUserForRoom(r));
        say(
          `Room${requested.length > 1 ? 's' : ''} ${requested.join(', ')} ${requested.length > 1 ? 'are' : 'is'} not available for booking. Available BHK rooms: ${alts.join(', ') || 'None'}.`
        );
        return;
      }
      setBookingDraft({
        step: 'name',
        roomNumbers: validRooms,
        fullName: '',
        email: '',
        phone: '',
        pin: '',
        durationDays: 1,
      });
      const note = invalidRooms.length ? ` (Skipped unavailable: ${invalidRooms.join(', ')})` : '';
      say(`Sure! Let's book Room${validRooms.length > 1 ? 's' : ''} ${validRooms.join(', ')}${note}. What is your full name? (Type "cancel" anytime to stop.)`);
      return;
    }

    // Public landing-page greeting (never expose an admin role name on the public page)
    if (/^(hi+|hey+|hello+|helo+|good\s*(morning|afternoon|evening)|greetings|namaste)$/i.test(trimmed.replace(/[^a-z\s]/gi, '').trim())) {
      say(
        'Hello! Welcome to BMS SENTINELAI-X. I can help you check available BHK rooms, pricing, or book a room. Just say "book room 201" or "cost for per room"!'
      );
      return;
    }

    // New registration / general "book a room" guidance for guests on landing page
    if (/(new registration|register|sign up|create account|book a room|want to book)/i.test(trimmed)) {
      if (bookingDraft) setBookingDraft(null);
      say(
        `Welcome! You can book any available BHK room right here:\n• Floor 2: 201, 202, 203, 207, 208\n• Floor 4: 401, 402, 403\n• Floor 5: 501\n\nJust say "book room 201" (or any room above) to start, or click Sign In → Register now!`
      );
      return;
    }

    // Direct floor-wise available BHK rooms answer on landing page
    if (/(available|free|empty|vacant|kaali).*(room|floor)|each floor|floor.?wise/i.test(trimmed)) {
      if (bookingDraft) setBookingDraft(null);
      const booked = new Set<number>();
      for (const r of BOOKABLE_ROOMS) {
        if (offlineSqliteDb.getActiveBookedUserForRoom(r)) booked.add(r);
      }
      const f2 = [201, 202, 203, 207, 208].filter((r) => !booked.has(r));
      const f4 = [401, 402, 403].filter((r) => !booked.has(r));
      const f5 = [501].filter((r) => !booked.has(r));
      say(
        `Available BHK Rooms by Floor:\n• Floor 2: ${f2.length ? f2.join(', ') : 'None (all booked)'}\n• Floor 4: ${f4.length ? f4.join(', ') : 'None (all booked)'}\n• Floor 5: ${f5.length ? f5.join(', ') : 'None (all booked)'}\n\nFloors 1 & 3 are non-bookable commercial/service floors.`
      );
      return;
    }

    if (bookingDraft) setBookingDraft(null);

    const reply = querySentinelRag(user, trimmed, lastTopic);
    if (!reply.blocked) setLastTopic(trimmed);
    say(reply.answer);
  };

  const toggleMic = () => {
    setVoiceErr(null);
    if (listening && recRef.current) {
      recRef.current.stop();
      setListening(false);
      return;
    }
    const w = window as any;
    const SpeechRec = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!SpeechRec) {
      setVoiceErr('Voice typing requires Chrome or Edge.');
      return;
    }
    stopSpeaking();
    const rec = new SpeechRec();
    rec.lang = 'en-IN';
    rec.interimResults = true;
    rec.continuous = false;
    let finalText = '';
    let latestInterim = '';
    rec.onresult = (e: any) => {
      let interim = '';
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const piece = e.results[i][0]?.transcript || '';
        if (e.results[i].isFinal) {
          finalText = `${finalText} ${piece}`.replace(/\s+/g, ' ').trim();
        } else {
          interim += piece;
        }
      }
      latestInterim = interim.trim();
      setInput(`${finalText} ${latestInterim}`.replace(/\s+/g, ' ').trim());
    };
    rec.onerror = (e: any) => {
      const code = e?.error || '';
      if (code === 'not-allowed') setVoiceErr('Allow microphone permission.');
      else if (code === 'network') setVoiceErr('Speech service needs internet.');
      else if (code !== 'aborted') setVoiceErr(`Mic error (${code || 'unknown'}).`);
      setListening(false);
    };
    rec.onend = () => {
      setListening(false);
      const spoken = (finalText || latestInterim).trim();
      if (spoken) {
        setInput('');
        send(spoken);
      }
    };
    recRef.current = rec;
    setListening(true);
    try {
      rec.start();
    } catch {
      setListening(false);
    }
  };

  return (
    <>
      {/* Compact Floating Chat Window (opens above if space, otherwise below launcher) */}
      {open && (() => {
        const vh = typeof window !== 'undefined' ? window.innerHeight : 700;
        const vw = typeof window !== 'undefined' ? window.innerWidth : 1200;
        const openBelow = pos.y < 390;
        return (
        <div
          role="dialog"
          aria-label="SentinelAI Assistant"
          style={{
            position: 'fixed',
            left: Math.max(12, Math.min(pos.x, vw - 307)),
            ...(openBelow
              ? { top: Math.min(pos.y + 72, Math.max(12, vh - 382)) }
              : { bottom: Math.max(12, vh - pos.y + 10) }),
            zIndex: 110,
            width: 'min(295px, calc(100vw - 24px))',
            height: 'min(370px, calc(100dvh - 110px))',
            borderRadius: 16,
            overflow: 'hidden',
            background: '#ffffff',
            border: '1px solid #e2e8f0',
            boxShadow: '0 18px 48px rgba(15, 23, 42, 0.22)',
            display: 'flex',
            flexDirection: 'column',
            fontFamily: "'Inter', 'Manrope', system-ui, sans-serif",
          }}
        >
          {/* Header */}
          <div
            style={{
              background: 'linear-gradient(135deg, #0f172a 0%, #1d4ed8 58%, #6d28d9 100%)',
              color: '#ffffff',
              padding: '12px 14px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
              <span
                style={{
                  width: 30,
                  height: 30,
                  borderRadius: '50%',
                  background: 'rgba(255,255,255,0.18)',
                  display: 'grid',
                  placeItems: 'center',
                }}
              >
                <Bot size={17} />
              </span>
              <div>
                <div style={{ fontSize: 13.5, fontWeight: 700, lineHeight: 1.1 }}>AI Assistant</div>
                <div style={{ fontSize: 10.5, opacity: 0.85 }}>SentinelAI-X · Live</div>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <button
                type="button"
                onClick={() => {
                  if (!muted) {
                    stopSpeaking();
                    setSpeakingId(null);
                  }
                  setMuted((m) => !m);
                }}
                aria-label={muted ? 'Unmute voice' : 'Mute voice'}
                style={{
                  width: 28,
                  height: 28,
                  borderRadius: 8,
                  border: 'none',
                  background: 'rgba(255,255,255,0.16)',
                  color: '#ffffff',
                  display: 'grid',
                  placeItems: 'center',
                  cursor: 'pointer',
                }}
              >
                {muted ? <VolumeX size={14} /> : <Volume2 size={14} />}
              </button>
              <button
                type="button"
                onClick={() => {
                  stopSpeaking();
                  setOpen(false);
                }}
                aria-label="Close assistant"
                style={{
                  width: 28,
                  height: 28,
                  borderRadius: 8,
                  border: 'none',
                  background: 'rgba(255,255,255,0.16)',
                  color: '#ffffff',
                  display: 'grid',
                  placeItems: 'center',
                  cursor: 'pointer',
                }}
              >
                <X size={15} />
              </button>
            </div>
          </div>

          {/* Messages */}
          <div
            style={{
              flex: 1,
              overflowY: 'auto',
              padding: 14,
              display: 'flex',
              flexDirection: 'column',
              gap: 10,
              background: '#f8fafc',
            }}
          >
            {messages.map((m) => (
              <div
                key={m.id}
                style={{
                  alignSelf: m.sender === 'user' ? 'flex-end' : 'flex-start',
                  maxWidth: '85%',
                  padding: '9px 12px',
                  borderRadius: m.sender === 'user' ? '14px 14px 4px 14px' : '14px 14px 14px 4px',
                  background:
                    m.sender === 'user'
                      ? 'linear-gradient(135deg, #2563eb, #6d28d9)'
                      : '#ffffff',
                  color: m.sender === 'user' ? '#ffffff' : '#0f172a',
                  border: m.sender === 'ai' ? '1px solid #e2e8f0' : 'none',
                  fontSize: 12.8,
                  lineHeight: 1.45,
                  whiteSpace: 'pre-line',
                  boxShadow: m.sender === 'ai' ? '0 2px 8px rgba(15,23,42,0.05)' : 'none',
                }}
              >
                <div>{m.text}</div>
                {m.sender === 'ai' && (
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
                      marginTop: 5,
                      border: 'none',
                      background: 'transparent',
                      color: '#6d28d9',
                      fontSize: 11,
                      fontWeight: 600,
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 4,
                      padding: 0,
                      cursor: 'pointer',
                    }}
                  >
                    {speakingId === m.id ? <Square size={10} fill="currentColor" /> : <Volume2 size={11} />}
                    <span>{speakingId === m.id ? 'Stop' : 'Speak'}</span>
                  </button>
                )}
              </div>
            ))}
            {bookingDraft?.step === 'duration' && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5, alignSelf: 'flex-start' }}>
                {['1 Day', '3 Days', '7 Days', '30 Days'].map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => send(d)}
                    style={{
                      padding: '4px 9px',
                      borderRadius: 999,
                      border: '1px solid #6d28d9',
                      background: '#f5f3ff',
                      color: '#6d28d9',
                      fontSize: 11,
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    {d}
                  </button>
                ))}
              </div>
            )}

            {!bookingDraft && !qrOrder && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5, alignSelf: 'flex-start' }}>
                {BOOKABLE_ROOMS.filter((r) => !offlineSqliteDb.getActiveBookedUserForRoom(r)).slice(0, 6).map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => send(`book room ${r}`)}
                    style={{
                      padding: '4px 9px',
                      borderRadius: 999,
                      border: '1px solid #2563eb',
                      background: '#eff6ff',
                      color: '#1d4ed8',
                      fontSize: 11,
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    Book {r}
                  </button>
                ))}
              </div>
            )}

            {qrOrder && (
              <div
                style={{
                  alignSelf: 'flex-start',
                  maxWidth: '94%',
                  padding: 10,
                  borderRadius: 12,
                  background: '#ffffff',
                  border: '1px solid #cbd5e1',
                  textAlign: 'center',
                  boxShadow: '0 2px 8px rgba(15,23,42,0.06)',
                }}
              >
                <div style={{ fontSize: 11.5, fontWeight: 700, color: '#0f172a', marginBottom: 4 }}>
                  Dynamic SentinelPay QR · ₹{qrOrder.amountInr.toLocaleString('en-IN')}
                </div>
                <img
                  src={getQrImageUrl(qrOrder.bookingId)}
                  alt="SentinelPay Dynamic UPI QR"
                  style={{ width: 172, height: 172, objectFit: 'contain', margin: '0 auto', display: 'block', borderRadius: 8 }}
                />
                <div style={{ fontSize: 10.5, color: '#475569', marginTop: 4 }}>
                  Ref: {qrOrder.paymentReference}
                </div>
                <button
                  type="button"
                  onClick={() => setQrOrder(null)}
                  style={{ marginTop: 6, fontSize: 10.5, padding: '3px 10px', borderRadius: 6, border: '1px solid #cbd5e1', background: '#f8fafc', cursor: 'pointer' }}
                >
                  Close QR
                </button>
              </div>
            )}
            {qrError && (
              <div style={{ alignSelf: 'flex-start', maxWidth: '92%', padding: '7px 10px', borderRadius: 10, background: '#fef2f2', color: '#dc2626', fontSize: 11.5, border: '1px solid #fecaca' }}>
                {qrError}
              </div>
            )}
            <div ref={endRef} />
          </div>

          {voiceErr && (
            <div style={{ padding: '4px 12px', fontSize: 11, color: '#dc2626', background: '#fef2f2' }}>
              {voiceErr}
            </div>
          )}

          {/* Input Bar */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              send(input);
            }}
            style={{
              padding: '10px 10px',
              borderTop: '1px solid #e2e8f0',
              background: '#ffffff',
              display: 'flex',
              alignItems: 'center',
              gap: 6,
            }}
          >
            <input
              type={bookingDraft?.step === 'password' ? 'password' : 'text'}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={bookingDraft?.step === 'password' ? 'Enter password...' : 'Ask SentinelAI...'}
              style={{
                flex: 1,
                border: '1px solid #cbd5e1',
                borderRadius: 999,
                padding: '8px 12px',
                fontSize: 12.8,
                outline: 'none',
                color: '#0f172a',
                minWidth: 0,
              }}
            />
            <button
              type="button"
              onClick={toggleMic}
              aria-label="Voice input"
              style={{
                width: 34,
                height: 34,
                borderRadius: '50%',
                border: listening ? '1px solid #dc2626' : '1px solid #cbd5e1',
                background: listening ? '#fef2f2' : '#f8fafc',
                color: listening ? '#dc2626' : '#334155',
                display: 'grid',
                placeItems: 'center',
                cursor: 'pointer',
                flexShrink: 0,
              }}
            >
              {listening ? <Square size={12} fill="currentColor" /> : <Mic size={15} />}
            </button>
            <button
              type="submit"
              aria-label="Send"
              style={{
                width: 34,
                height: 34,
                borderRadius: '50%',
                border: 'none',
                background: 'linear-gradient(135deg, #2563eb, #6d28d9)',
                color: '#ffffff',
                display: 'grid',
                placeItems: 'center',
                cursor: 'pointer',
                flexShrink: 0,
              }}
            >
              <Send size={14} />
            </button>
          </form>
        </div>
        );
      })()}

      {/* Draggable Round Blue Robot Launcher Icon (starts bottom-left) */}
      <button
        type="button"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        aria-label={open ? 'Close AI Assistant' : 'Open AI Assistant'}
        title="Drag to move · Click to open SentinelAI Assistant"
        style={{
          position: 'fixed',
          left: pos.x,
          top: pos.y,
          zIndex: 111,
          width: 46,
          height: 46,
          padding: 0,
          overflow: 'hidden',
          borderRadius: '50%',
          border: 'none',
          background: 'linear-gradient(135deg, #0066ff 0%, #2563eb 65%, #4f46e5 100%)',
          boxShadow: '0 8px 26px rgba(0, 102, 255, 0.42)',
          display: 'grid',
          placeItems: 'center',
          cursor: 'grab',
          touchAction: 'none',
        }}
      >
        {open ? <X size={26} color="#ffffff" /> : <RobotLauncherIcon />}
      </button>
    </>
  );
};
