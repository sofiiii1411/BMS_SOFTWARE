import React, { useEffect, useRef, useState } from 'react';
import { Bot, Minus, Send, X } from 'lucide-react';
import { offlineSqliteDb } from '../../storage/offlineSqliteDb';
import { useAuth } from '../../auth/AuthContext';
import { getDashboardPathForUser } from '../../auth/rbac';
import { useNavigate } from 'react-router-dom';
import { detectLanguage } from '../../services/languageDetect';

interface LoginChatMsg {
  id: string;
  sender: 'ai' | 'user';
  text: string;
}

type RecoveryFlow = 'none' | 'forgot_password' | 'forgot_email' | 'check_payment' | 'login_email' | 'login_password';

const WELCOME_MSG =
  "Hello! Welcome to BMS SENTINELAI-X.\n\nI'm your AI Login Assistant. How can I help you today?\n\nI can help you with:\n1. Forgot Password\n2. Forgot Email Address\n3. Login Problems\n4. Payment and Subscription Status\n5. Account Registration\n6. Technical Support";

function maskEmail(email: string): string {
  const [local, domain] = email.split('@');
  if (!domain) return '***';
  const shown = local.slice(0, 2);
  return `${shown}${'*'.repeat(Math.max(2, local.length - 2))}@${domain}`;
}

export const LoginAiAssistant: React.FC = () => {
  const { signIn } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [flow, setFlow] = useState<RecoveryFlow>('none');
  const [pendingLoginEmail, setPendingLoginEmail] = useState('');
  const [messages, setMessages] = useState<LoginChatMsg[]>([
    { id: 'welcome', sender: 'ai', text: WELCOME_MSG },
  ]);
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, open]);

  const reply = (text: string) => {
    setMessages((prev) => [...prev, { id: `a-${Date.now() + 1}`, sender: 'ai', text }]);
  };

  const handleSend = async (raw: string) => {
    const text = raw.trim();
    if (!text) return;
    const isPwd = flow === 'login_password';
    setMessages((prev) => [
      ...prev,
      { id: `u-${Date.now()}`, sender: 'user', text: isPwd ? '••••••' : text },
    ]);
    setInput('');
    const q = text.toLowerCase();
    const lang = detectLanguage(text);

    if (/^(cancel|reset|back)$/.test(q)) {
      setFlow('none');
      setPendingLoginEmail('');
      reply('Okay, how else can I help you with signing in?');
      return;
    }

    if (flow === 'login_email') {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text)) {
        reply(
          lang === 'ta'
            ? 'சரியான மின்னஞ்சல் முகவரியை உள்ளிடவும்.'
            : lang === 'hi'
            ? 'कृपया सही ईमेल पता दर्ज करें।'
            : 'Please enter a valid email address.'
        );
        return;
      }
      setPendingLoginEmail(text);
      setFlow('login_password');
      reply(
        lang === 'ta'
          ? 'இப்போது உங்கள் கடவுச்சொல்லை உள்ளிடவும் (பாதுகாப்பாக மறைக்கப்படும்).'
          : lang === 'hi'
          ? 'अब अपना पासवर्ड दर्ज करें (सुरक्षित रूप से छिपा रहेगा)।'
          : 'Now enter your password (it will be masked and never stored in chat).'
      );
      return;
    }

    if (flow === 'login_password') {
      const emailToAuth = pendingLoginEmail;
      setFlow('none');
      setPendingLoginEmail('');
      try {
        const profile = await signIn(emailToAuth, text, false);
        reply(
          lang === 'ta'
            ? `உள்நுழைவு வெற்றி! ${profile.displayName} டாஷ்போர்டிற்கு செல்கிறது...`
            : lang === 'hi'
            ? `लॉग इन सफल! ${profile.displayName} डैशबोर्ड पर जा रहे हैं...`
            : `Login verified! Redirecting ${profile.displayName} to your authorized dashboard...`
        );
        window.setTimeout(() => {
          navigate(getDashboardPathForUser(profile), { replace: true });
        }, 500);
      } catch (err: any) {
        reply(err?.message || 'Authentication failed. Please check your email and password.');
      }
      return;
    }

    if (/^(login|sign in|log me in|உள்நுழை|लॉग इन)/i.test(q) && flow === 'none') {
      setFlow('login_email');
      reply(
        lang === 'ta'
          ? 'உள்நுழைய உங்கள் பதிவுசெய்யப்பட்ட மின்னஞ்சலை உள்ளிடவும்.'
          : lang === 'hi'
          ? 'लॉग इन करने के लिए अपना पंजीकृत ईमेल दर्ज करें।'
          : 'Sure! Please enter your registered email address to sign in.'
      );
      return;
    }

    if (flow === 'forgot_password') {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text)) {
        reply('Please enter a valid email address (for example: name@gmail.com).');
        return;
      }
      setFlow('none');
      reply(
        `Got it! To reset the password for ${maskEmail(text)}, please click the "Forgot Password" link in the sign-in panel on this page. For your security, existing passwords are never shown in chat.`
      );
      return;
    }

    if (flow === 'forgot_email') {
      const digits = text.replace(/\D/g, '').slice(-10);
      if (digits.length < 6) {
        reply('Please enter your registered mobile number (at least 10 digits) so I can help check for a masked email.');
        return;
      }
      setFlow('none');
      const regs = offlineSqliteDb.getRegistrationRequests();
      const match = regs.find((r) => r.phone.replace(/\D/g, '').endsWith(digits));
      if (match) {
        reply(
          `We found a registration matching that number: ${maskEmail(match.personalEmail)}. Please use it on the sign-in form.`
        );
      } else {
        reply(
          'No matching registration was found for that number in local records. Please contact your Building Administrator for account recovery.'
        );
      }
      return;
    }

    if (flow === 'check_payment') {
      setFlow('none');
      const payments = offlineSqliteDb.getPaymentRecords();
      const needle = q;
      const found = payments.find(
        (p) =>
          p.customerEmail.toLowerCase() === needle ||
          p.referenceId.toLowerCase() === needle ||
          p.id.toLowerCase() === needle
      );
      if (!found) {
        reply(
          'No payment record matched that email or reference ID. If you just paid, please wait for verification or contact the Building Administrator.'
        );
      } else {
        reply(
          `Payment Status for Room ${found.roomNumber}:\n• Ref: ${found.referenceId}\n• Amount: ₹${found.amountInr.toLocaleString('en-IN')}\n• Status: ${found.status.toUpperCase()}\n\n${
            found.status === 'successful'
              ? 'Your payment is verified! If you still cannot log in, please check approval status or contact the administrator.'
              : found.status === 'pending'
              ? 'Your payment is still pending verification. Please wait for admin confirmation.'
              : 'Your payment was not completed. Please retry safely from Register Now.'
          }`
        );
      }
      return;
    }

    if (q === '1' || /(forgot|reset|remember|change).*(password)|password.*(not working|wrong|issue)/i.test(q)) {
      setFlow('forgot_password');
      reply('No problem! I can help you reset your password. Please enter your registered email address.');
      return;
    }

    if (q === '2' || /(forgot|find|remember).*(email|account)/i.test(q)) {
      setFlow('forgot_email');
      reply('I can help you recover your account. Please enter your registered mobile number (we will only show a masked email).');
      return;
    }

    if (q === '4' || /(paid|payment|subscription|transaction|utr|reference)/i.test(q)) {
      setFlow('check_payment');
      reply('I can help check your payment status. Please enter your registered email address or payment reference ID. (Never share card numbers, CVV, OTPs, or banking passwords.)');
      return;
    }

    if (q === '3' || /(cannot log in|can't login|unable to login|login problem|login issue|not activated)/i.test(q)) {
      reply(
        'If you cannot sign in, please check:\n• Registered email & password spelling\n• Whether your registration is approved & active\n• Whether your booking duration has expired\n• Whether payment verification is still pending\n\nType "forgot password" or "check payment" for guided help.'
      );
      return;
    }

    if (q === '5' || /(register|new account|sign up|create account)/i.test(q)) {
      reply(
        'To register a new account, click "Register Now" inside the sign-in panel on this page. Select your floor, bookable BHK room, duration, room PIN, and submit your details.'
      );
      return;
    }

    if (q === '6' || /(support|help|contact|technical)/i.test(q)) {
      reply(
        'For technical or account support, please share whether this is a Forgot Password (1), Forgot Email (2), Login Problem (3), Payment Status (4), or Registration (5) issue.'
      );
      return;
    }

    reply(
      'I can help you with: 1) Forgot Password, 2) Forgot Email, 3) Login Problems, 4) Payment Status, 5) Account Registration, or 6) Technical Support. Type a number or describe your issue!'
    );
  };

  return (
    <>
      {open && (
        <div
          role="dialog"
          className="login-ai-dialog"
          aria-label="AI Login Assistant"
          style={{
            position: 'fixed',
            right: 20,
            bottom: 84,
            zIndex: 120,
            width: 'min(330px, calc(100vw - 24px))',
            height: 'min(420px, calc(100dvh - 110px))',
            borderRadius: 16,
            overflow: 'hidden',
            background: '#ffffff',
            border: '1px solid #cbd5e1',
            boxShadow: '0 18px 46px rgba(15, 23, 42, 0.24)',
            display: 'flex',
            flexDirection: 'column',
            fontFamily: "'Inter', 'Manrope', system-ui, sans-serif",
          }}
        >
          <div
            style={{
              background: 'linear-gradient(135deg, #0f172a 0%, #1e3a8a 60%, #2563eb 100%)',
              color: '#ffffff',
              padding: '11px 14px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{ width: 28, height: 28, borderRadius: '50%', background: 'rgba(255,255,255,0.16)', display: 'grid', placeItems: 'center' }}>
                <Bot size={16} />
              </span>
              <div>
                <div style={{ fontSize: 13, fontWeight: 700, lineHeight: 1.1 }}>AI Login Assistant</div>
                <div style={{ fontSize: 10, opacity: 0.85 }}>BMS SENTINELAI-X</div>
              </div>
            </div>
            <div style={{ display: 'flex', gap: 5 }}>
              <button type="button" onClick={() => setOpen(false)} aria-label="Minimize" style={{ width: 26, height: 26, borderRadius: 7, border: 'none', background: 'rgba(255,255,255,0.16)', color: '#fff', display: 'grid', placeItems: 'center', cursor: 'pointer' }}>
                <Minus size={14} />
              </button>
              <button type="button" onClick={() => setOpen(false)} aria-label="Close" style={{ width: 26, height: 26, borderRadius: 7, border: 'none', background: 'rgba(255,255,255,0.16)', color: '#fff', display: 'grid', placeItems: 'center', cursor: 'pointer' }}>
                <X size={14} />
              </button>
            </div>
          </div>

          <div style={{ flex: 1, overflowY: 'auto', padding: 12, display: 'flex', flexDirection: 'column', gap: 8, background: '#f8fafc' }}>
            {messages.map((m) => (
              <div
                key={m.id}
                style={{
                  alignSelf: m.sender === 'user' ? 'flex-end' : 'flex-start',
                  maxWidth: '88%',
                  padding: '8px 11px',
                  borderRadius: m.sender === 'user' ? '12px 12px 3px 12px' : '12px 12px 12px 3px',
                  background: m.sender === 'user' ? '#2563eb' : '#ffffff',
                  color: m.sender === 'user' ? '#ffffff' : '#0f172a',
                  border: m.sender === 'ai' ? '1px solid #e2e8f0' : 'none',
                  fontSize: 12.2,
                  lineHeight: 1.45,
                  whiteSpace: 'pre-line',
                }}
              >
                {m.text}
              </div>
            ))}
            <div ref={endRef} />
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend(input);
            }}
            style={{ padding: 8, borderTop: '1px solid #e2e8f0', background: '#ffffff', display: 'flex', gap: 6, alignItems: 'center' }}
          >
            <input
              type={flow === 'login_password' ? 'password' : 'text'}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={flow === 'login_password' ? 'Enter password securely...' : 'Ask for login help...'}
              style={{ flex: 1, border: '1px solid #cbd5e1', borderRadius: 999, padding: '7px 12px', fontSize: 12.5, outline: 'none', color: '#0f172a', minWidth: 0 }}
            />
            <button
              type="submit"
              aria-label="Send"
              style={{ width: 32, height: 32, borderRadius: '50%', border: 'none', background: '#2563eb', color: '#ffffff', display: 'grid', placeItems: 'center', cursor: 'pointer', flexShrink: 0 }}
            >
              <Send size={13} />
            </button>
          </form>
        </div>
      )}

      <style>{`
        @media (max-width: 640px) {
          .login-ai-launcher {
            right: auto !important;
            left: 50% !important;
            transform: translateX(-50%) !important;
            bottom: 72px !important;
          }
          .login-ai-dialog {
            right: auto !important;
            left: 50% !important;
            transform: translateX(-50%) !important;
            bottom: 136px !important;
          }
        }
      `}</style>
      <button
        type="button"
        className="login-ai-launcher"
        onClick={() => setOpen((o) => !o)}
        aria-label={open ? 'Close AI Login Assistant' : 'Open AI Login Assistant'}
        title="AI Login Assistant"
        style={{
          position: 'fixed',
          right: 20,
          bottom: 20,
          zIndex: 121,
          width: 54,
          height: 54,
          padding: 0,
          overflow: 'hidden',
          borderRadius: '50%',
          border: 'none',
          background: '#2563eb',
          boxShadow: '0 8px 24px rgba(37, 99, 235, 0.38)',
          display: 'grid',
          placeItems: 'center',
          cursor: 'pointer',
        }}
      >
        {open ? (
          <X size={22} color="#ffffff" />
        ) : (
          <img src="/images/chatbot-icon.jpg" alt="AI Login Assistant" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
        )}
      </button>
    </>
  );
};
