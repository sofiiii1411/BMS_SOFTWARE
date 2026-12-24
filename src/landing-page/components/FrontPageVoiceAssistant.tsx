import React, { useState } from 'react';
import { Mic } from 'lucide-react';
import { useAuth } from '../../auth/AuthContext';
import { SentinelAiChatbotModal } from '../../components/chatbot/SentinelAiChatbotModal';

export const FrontPageVoiceAssistant: React.FC = () => {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Open SentinelAI Voice Assistant"
        title="SentinelAI Voice Assistant"
        style={{
          position: 'fixed',
          right: 20,
          bottom: 20,
          zIndex: 90,
          display: 'inline-flex',
          alignItems: 'center',
          gap: 8,
          padding: '12px 18px',
          borderRadius: 999,
          border: 'none',
          background: 'linear-gradient(135deg, #2563eb 0%, #6d28d9 100%)',
          color: '#ffffff',
          fontSize: 13.5,
          fontWeight: 700,
          boxShadow: '0 10px 28px rgba(109, 40, 217, 0.38)',
          cursor: 'pointer',
        }}
      >
        <Mic size={17} />
        <span>SentinelAI Voice</span>
      </button>

      {open && (
        <SentinelAiChatbotModal user={user} onClose={() => setOpen(false)} />
      )}
    </>
  );
};
