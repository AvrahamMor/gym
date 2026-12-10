import React, { useState, useRef, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { askCoach } from '../services/geminiService';
import { Send, Bot, Trash2 } from 'lucide-react';

function FormattedMessage({ text }) {
  if (!text) return null;
  const paragraphs = text.split('\n\n');

  return (
    <div className="space-y-2.5">
      {paragraphs.map((para, pIdx) => (
        <div key={pIdx} className="leading-relaxed">
          {para.split('\n').map((line, lIdx) => {
            const isBullet = line.trim().startsWith('- ') || line.trim().startsWith('* ');
            const cleanLine = isBullet ? line.trim().substring(2) : line;
            const parts = cleanLine.split(/(\*\*.*?\*\*)/g);

            return (
              <div key={lIdx} className={isBullet ? 'flex items-start gap-2 mr-1 my-0.5' : ''}>
                {isBullet && <span className="text-accent font-bold shrink-0">•</span>}
                <span>
                  {parts.map((part, k) =>
                    part.startsWith('**') && part.endsWith('**') ? (
                      <strong key={k} className="font-bold text-white">
                        {part.slice(2, -2)}
                      </strong>
                    ) : (
                      part
                    )
                  )}
                </span>
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}

const QUICK_PROMPTS = [
  { label: 'דגשים לסקוואט', text: 'תן לי דגשים לביצוע נכון של הסקוואט ביום ג׳' },
  { label: 'אכלתי כבד היום', text: 'אכלתי ארוחה כבדה היום, איך כדאי לאזן את שאר היום?' },
  { label: 'רעיונות לחלבון', text: 'תן לי רעיונות פשוטים להגיע ליעד החלבון היומי' },
  { label: 'עייפות והתאוששות', text: 'אני מרגיש תפוס ועייף, איך להתאושש טוב לאימון הבא?' },
];

export function CoachChatTab() {
  const { currentProfile, apiKey, chatMessages, addChatMessage, clearChat, workoutDays } = useApp();
  const [inputText, setInputText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages, isLoading]);

  const handleSend = async (textToSend = inputText) => {
    const message = textToSend.trim();
    if (!message || isLoading) return;

    addChatMessage('user', message);
    setInputText('');
    setIsLoading(true);

    try {
      const response = await askCoach({
        apiKey,
        profile: currentProfile,
        message,
        chatHistory: chatMessages,
        workoutDays,
      });
      addChatMessage('model', response.text, response.tokens);
    } catch (err) {
      console.error('Coach chat error:', err);
      addChatMessage('model', 'הייתה בעיה בתקשורת. בדוק את מפתח ה-API בהגדרות ונסה שוב.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div
      className="flex flex-col px-4 pt-3 pb-3 animate-fadeIn"
      style={{ height: 'calc(100dvh - var(--header-h) - var(--nav-h))' }}
    >
      {/* כותרת */}
      <div className="flex items-center justify-between pb-2.5 shrink-0">
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-2xl bg-accent text-on-accent flex items-center justify-center">
            <Bot className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-lg font-bold leading-tight">המאמן של {currentProfile.nickname}</h2>
            <p className="text-xs text-muted">זמין לשאלות אימון ותזונה</p>
          </div>
        </div>
        {chatMessages.length > 0 && (
          <button
            onClick={clearChat}
            className="p-2 text-muted hover:text-white rounded-xl"
            aria-label="נקה שיחה"
          >
            <Trash2 className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* שאלות מהירות */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2.5 shrink-0 no-scrollbar">
        {QUICK_PROMPTS.map((q, i) => (
          <button
            key={i}
            onClick={() => handleSend(q.text)}
            disabled={isLoading}
            className="text-sm font-medium whitespace-nowrap bg-surface border border-line px-3.5 py-2 rounded-full shrink-0 active:scale-95"
          >
            {q.label}
          </button>
        ))}
      </div>

      {/* הודעות */}
      <div className="flex-1 overflow-y-auto space-y-3 py-2">
        {chatMessages.length === 0 && (
          <div className="text-center py-12 px-4 space-y-2">
            <Bot className="w-10 h-10 mx-auto text-accent" />
            <div className="text-lg font-bold">היי {currentProfile.nickname}!</div>
            <p className="text-[15px] text-muted">
              שאל אותי על תרגילים מהתוכנית, מה אכלת היום, או איך לשמור על עקביות.
            </p>
          </div>
        )}

        {chatMessages.map((msg) => {
          const isUser = msg.role === 'user';
          return (
            <div key={msg.id} className={`flex ${isUser ? 'justify-start' : 'justify-end'}`}>
              <div
                className={`max-w-[85%] rounded-2xl px-4 py-3 text-[15px] ${
                  isUser
                    ? 'bg-accent text-on-accent font-medium rounded-tr-sm'
                    : 'bg-surface border border-line text-slate-100 rounded-tl-sm'
                }`}
              >
                {isUser ? (
                  <p className="leading-relaxed whitespace-pre-wrap">{msg.text}</p>
                ) : (
                  <FormattedMessage text={msg.text} />
                )}
              </div>
            </div>
          );
        })}

        {isLoading && (
          <div className="flex justify-end">
            <div className="bg-surface border border-line rounded-2xl px-4 py-3 text-[15px] text-muted">
              המאמן מקליד...
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* שורת שליחה */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSend();
        }}
        className="flex items-center gap-2 pt-2 shrink-0"
      >
        <input
          type="text"
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          placeholder="כתוב למאמן..."
          className="flex-1 bg-surface border border-line rounded-2xl px-4 py-3.5 text-base text-white placeholder-muted focus:outline-none focus:border-accent"
        />
        <button
          type="submit"
          disabled={isLoading || !inputText.trim()}
          className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 transition-transform active:scale-90 ${
            isLoading || !inputText.trim()
              ? 'bg-surface-2 text-muted cursor-not-allowed'
              : 'bg-accent text-on-accent'
          }`}
          aria-label="שלח"
        >
          <Send className="w-5 h-5 rotate-180" />
        </button>
      </form>
    </div>
  );
}
