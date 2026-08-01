import { useState, useEffect, useRef } from 'react';
import { useUser } from '../context/UserContext';
import { sendChat, getChatHistory } from '../services/api';
import { FiMessageCircle, FiSend, FiAlertTriangle, FiUser, FiZap } from 'react-icons/fi';
import toast from 'react-hot-toast';

const INJURY_KEYWORDS = [
  'pain', 'injury', 'injured', 'hurt', 'ache', 'sprain', 'strain',
  'fracture', 'broken', 'surgery', 'medical', 'doctor', 'swelling',
  'dizzy', 'chest pain', 'breathless', 'bleed'
];

const QUICK_QUESTIONS = [
  'How many rest days do I need per week?',
  'What should I eat before a workout?',
  'How do I improve my squat form?',
  'Is it okay to workout every day?',
  'What supplements should I take for muscle gain?',
  'How do I lose belly fat fast?',
];

export default function ChatPage() {
  const { userId, profile } = useUser();
  const [messages, setMessages] = useState([]);
  const [input, setInput]       = useState('');
  const [loading, setLoading]   = useState(false);
  const [loadingHistory, setLoadingHistory] = useState(true);
  const bottomRef = useRef(null);

  const scrollToBottom = () => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    if (!userId) return;
    getChatHistory(userId)
      .then(r => {
        // Reverse so oldest first
        const history = r.data.reverse().map(c => ([
          { role: 'user',  text: c.question, time: c.created_at },
          { role: 'ai',    text: c.answer,   time: c.created_at, isSafety: c.is_safety_response },
        ])).flat();
        setMessages(history);
      })
      .catch(() => {})
      .finally(() => setLoadingHistory(false));
  }, [userId]);

  useEffect(() => { scrollToBottom(); }, [messages]);

  const sendMessage = async (text) => {
    const q = text || input.trim();
    if (!q || loading) return;
    setInput('');

    const isSafetyQ = INJURY_KEYWORDS.some(kw => q.toLowerCase().includes(kw));

    setMessages(prev => [...prev, {
      role: 'user', text: q, time: new Date().toISOString()
    }]);

    setLoading(true);
    try {
      const r = await sendChat(userId, q);
      setMessages(prev => [...prev, {
        role: 'ai',
        text: r.data.answer,
        time: new Date().toISOString(),
        isSafety: r.data.is_safety
      }]);
    } catch (err) {
      toast.error('Failed to get response');
      setMessages(prev => [...prev, {
        role: 'ai',
        text: '❌ Sorry, I could not process your request. Please try again.',
        time: new Date().toISOString(),
        isError: true
      }]);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  return (
    <div className="flex flex-col h-[calc(100vh-6rem)] animate-fade-in">
      {/* Header */}
      <div className="glass-card p-5 mb-4 flex items-center gap-4 flex-shrink-0">
        <div className="w-12 h-12 rounded-2xl bg-purple-500/20 border border-purple-500/30 flex items-center justify-center">
          <FiMessageCircle className="text-purple-400" size={22} />
        </div>
        <div className="flex-1">
          <h1 className="font-display font-bold text-xl text-white">AI Fitness Chat</h1>
          <p className="text-xs text-white/40">Ask anything about fitness, nutrition, or your goals</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-brand-400 animate-pulse" />
          <span className="text-xs text-brand-400 font-medium">AI Online</span>
        </div>
      </div>

      {/* Quick questions */}
      {messages.length === 0 && !loadingHistory && (
        <div className="mb-4 flex-shrink-0">
          <p className="text-xs text-white/30 mb-2 px-1">💡 Quick questions</p>
          <div className="flex flex-wrap gap-2">
            {QUICK_QUESTIONS.map(q => (
              <button key={q} onClick={() => sendMessage(q)}
                className="text-xs px-3 py-1.5 rounded-full border border-white/10 text-white/50 hover:text-white hover:border-brand-500/50 hover:bg-brand-500/10 transition-all duration-200">
                {q}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Messages */}
      <div className="flex-1 overflow-y-auto space-y-4 pr-1 pb-4">
        {/* Welcome message */}
        {messages.length === 0 && !loadingHistory && (
          <div className="flex items-start gap-3">
            <div className="w-8 h-8 rounded-full bg-brand-500/20 border border-brand-500/30 flex items-center justify-center flex-shrink-0">
              <FiZap className="text-brand-400" size={14} />
            </div>
            <div className="chat-bubble-ai max-w-sm">
              <p>👋 Hey <strong>{profile?.name}</strong>! I'm your AI Fitness Coach.</p>
              <p className="mt-2 text-white/70">I'm personalized to your profile — {profile?.goal} goal, {profile?.experience} level. Ask me anything!</p>
            </div>
          </div>
        )}

        {loadingHistory && (
          <div className="flex items-center gap-3 justify-center py-8">
            <span className="spinner" />
            <span className="text-xs text-white/30">Loading chat history...</span>
          </div>
        )}

        {messages.map((msg, i) => (
          <div key={i} className={`flex items-end gap-2 ${msg.role === 'user' ? 'justify-end' : 'justify-start'} animate-fade-in`}>
            {msg.role === 'ai' && (
              <div className="w-7 h-7 rounded-full bg-brand-500/20 border border-brand-500/30 flex items-center justify-center flex-shrink-0 mb-0.5">
                <FiZap className="text-brand-400" size={12} />
              </div>
            )}
            <div className="max-w-xs md:max-w-md">
              {msg.isSafety && (
                <div className="flex items-center gap-1 text-yellow-400 text-xs mb-1 px-1">
                  <FiAlertTriangle size={11} /> Safety Response
                </div>
              )}
              <div className={msg.role === 'user' ? 'chat-bubble-user' : 'chat-bubble-ai'}>
                <p className="whitespace-pre-wrap text-sm leading-relaxed">{msg.text}</p>
              </div>
              <div className={`text-xs text-white/20 mt-1 ${msg.role === 'user' ? 'text-right' : 'text-left'} px-1`}>
                {new Date(msg.time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </div>
            </div>
            {msg.role === 'user' && (
              <div className="w-7 h-7 rounded-full bg-white/10 flex items-center justify-center flex-shrink-0 mb-0.5">
                <FiUser className="text-white/60" size={12} />
              </div>
            )}
          </div>
        ))}

        {/* AI typing indicator */}
        {loading && (
          <div className="flex items-end gap-2 animate-fade-in">
            <div className="w-7 h-7 rounded-full bg-brand-500/20 border border-brand-500/30 flex items-center justify-center flex-shrink-0">
              <FiZap className="text-brand-400" size={12} />
            </div>
            <div className="chat-bubble-ai">
              <div className="flex items-center gap-1.5">
                <div className="w-1.5 h-1.5 rounded-full bg-white/40 animate-bounce" style={{ animationDelay: '0ms' }} />
                <div className="w-1.5 h-1.5 rounded-full bg-white/40 animate-bounce" style={{ animationDelay: '150ms' }} />
                <div className="w-1.5 h-1.5 rounded-full bg-white/40 animate-bounce" style={{ animationDelay: '300ms' }} />
              </div>
            </div>
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      {/* Input area */}
      <div className="flex-shrink-0 mt-2">
        <div className="glass-card p-3 flex items-end gap-3">
          <textarea
            className="input-field resize-none flex-1 min-h-[44px] max-h-32 py-2.5"
            placeholder="Ask your AI fitness coach anything..."
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            rows={1}
            disabled={loading}
          />
          <button
            className="btn-primary w-11 h-11 flex-shrink-0 rounded-xl p-0"
            onClick={() => sendMessage()}
            disabled={loading || !input.trim()}
          >
            <FiSend size={16} />
          </button>
        </div>
        <p className="text-xs text-white/20 text-center mt-2">
          Press Enter to send · Shift+Enter for new line
        </p>
      </div>
    </div>
  );
}
