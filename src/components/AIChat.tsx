import React, { useState, useRef, useEffect } from 'react';
import { GoogleGenAI } from "@google/genai";
import { Send, Bot, User, Sparkles, Loader2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useFirebase } from './FirebaseProvider';

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || '' });

export default function AIChat() {
  const { userProfile } = useFirebase();
  const [messages, setMessages] = useState([
    { role: 'assistant', content: "Hello! I'm your FitPlay AI Coach. How can I help you reach your fitness goals today?" }
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSend = async () => {
    if (!input.trim() || isLoading) return;

    const userMessage = { role: 'user', content: input };
    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);

    try {
      const userContext = userProfile ? `
        The user's current fitness profile:
        - XP: ${userProfile.xp}
        - Current Streak: ${userProfile.streak} days
        - Last Workout: ${userProfile.lastWorkoutAt || 'None'}
      ` : '';

      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: input,
        config: {
          systemInstruction: `You are FitPlay AI Coach, a motivating and expert fitness trainer. 
          Your goal is to provide personalized, encouraging, and scientifically sound fitness advice.
          Keep responses concise, energetic, and focused on the user's progress.
          ${userContext}
          If the user asks about their progress, use the provided context to give specific feedback.
          Always encourage them to keep their streak alive! Keep responses under 100 words.`
        }
      });

      const assistantMessage = { role: 'assistant', content: response.text || "I'm sorry, I couldn't process that. Let's try another question!" };
      setMessages(prev => [...prev, assistantMessage]);
    } catch (error) {
      console.error('AI Error:', error);
      setMessages(prev => [...prev, { role: 'assistant', content: "Oops! My brain hit a snag. Let's try again in a moment." }]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto h-[calc(100vh-12rem)] flex flex-col bg-[#0a0a0a] border border-white/5 rounded-3xl overflow-hidden shadow-2xl">
      {/* Header */}
      <div className="p-6 border-b border-white/5 flex items-center justify-between bg-gradient-to-r from-emerald-500/10 to-cyan-500/10">
        <div className="flex items-center gap-4">
          <div className="h-12 w-12 rounded-2xl bg-emerald-500 flex items-center justify-center text-black">
            <Bot className="w-7 h-7" />
          </div>
          <div>
            <h3 className="font-bold text-lg">AI Coach</h3>
            <div className="flex items-center gap-2">
              <div className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
              <span className="text-xs text-emerald-400 font-mono uppercase tracking-widest">Active Intelligence</span>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2 text-zinc-500 text-sm">
          <Sparkles className="w-4 h-4" />
          <span>Powered by Gemini</span>
        </div>
      </div>

      {/* Messages */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto p-6 space-y-6 scrollbar-hide">
        <AnimatePresence initial={false}>
          {messages.map((msg, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 10, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div className={`flex gap-4 max-w-[80%] ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}>
                <div className={`h-8 w-8 rounded-lg flex items-center justify-center shrink-0 ${
                  msg.role === 'user' ? 'bg-zinc-800 text-white' : 'bg-emerald-500/10 text-emerald-500'
                }`}>
                  {msg.role === 'user' ? <User className="w-5 h-5" /> : <Bot className="w-5 h-5" />}
                </div>
                <div className={`p-4 rounded-2xl text-sm leading-relaxed ${
                  msg.role === 'user' 
                    ? 'bg-emerald-500 text-black font-medium rounded-tr-none' 
                    : 'bg-white/5 text-zinc-300 border border-white/5 rounded-tl-none'
                }`}>
                  {msg.content}
                </div>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
        {isLoading && (
          <div className="flex justify-start">
            <div className="flex gap-4 items-center bg-white/5 p-4 rounded-2xl border border-white/5">
              <Loader2 className="w-4 h-4 text-emerald-500 animate-spin" />
              <span className="text-xs text-zinc-500 font-mono uppercase tracking-widest">Processing Intelligence...</span>
            </div>
          </div>
        )}
      </div>

      {/* Input */}
      <div className="p-6 bg-[#050505] border-t border-white/5">
        <div className="relative flex items-center">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSend()}
            placeholder="Ask about form, nutrition, or motivation..."
            className="w-full bg-[#0a0a0a] border border-white/10 rounded-2xl px-6 py-4 pr-16 text-sm focus:border-emerald-500/50 focus:ring-1 focus:ring-emerald-500/20 outline-none transition-all"
          />
          <button
            onClick={handleSend}
            disabled={!input.trim() || isLoading}
            className={`absolute right-2 p-3 rounded-xl transition-all ${
              input.trim() && !isLoading 
                ? 'bg-emerald-500 text-black hover:scale-105 active:scale-95' 
                : 'bg-zinc-800 text-zinc-500'
            }`}
          >
            <Send className="w-5 h-5" />
          </button>
        </div>
        <p className="text-center text-[10px] text-zinc-600 mt-4 uppercase tracking-widest">
          FitPlay AI can make mistakes. Verify important health information.
        </p>
      </div>
    </div>
  );
}
