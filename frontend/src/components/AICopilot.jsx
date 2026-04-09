import React, { useState, useRef, useEffect } from "react";
import { useApp } from "../context/AppContext";
import { 
  Bot, 
  User, 
  MapPin, 
  Layers, 
  SendHorizonal, 
  Building2,
  Sparkles
} from "lucide-react";

const QUICK_PROMPTS = [
  "Show areas with highest rent growth",
  "Where are new permits concentrated?",
  "Find low vacancy neighborhoods",
  "Which areas have best job growth?",
];

function ChatMessage({ message }) {
  const isUser = message.role === "user";
  return (
    <div className={`chat-message flex gap-3 ${isUser ? "flex-row-reverse" : "flex-row"}`}>
      {/* Avatar */}
      <div
        className={`flex-shrink-0 w-8 h-8 rounded-xl flex items-center justify-center
          ${isUser ? "bg-indigo-600/20 text-indigo-400 border border-indigo-500/20" : "bg-white/5 text-slate-400 border border-white/10"}`}
      >
        {isUser ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
      </div>
      {/* Bubble */}
      <div
        className={`max-w-[80%] px-4 py-2.5 rounded-2xl text-[13px] leading-relaxed
          ${isUser
            ? "bg-indigo-600 text-white rounded-tr-none shadow-lg shadow-indigo-900/20"
            : "bg-white/5 border border-white/10 text-slate-300 rounded-tl-none"
          }`}
      >
        {message.text}
        {message.action && message.action.type !== "toggle_layer" && (
          <div className="mt-2 pt-2 border-t border-white/10 text-[10px] font-bold uppercase tracking-wider text-indigo-400 flex items-center gap-1.5">
            <MapPin className="w-3 h-3" />
            <span>Map Updated: {message.action.type.replace("_", " ")}</span>
          </div>
        )}
        {message.action && message.action.layer && (
          <div className="mt-1.5 text-[10px] font-bold uppercase tracking-wider text-cyan-400 flex items-center gap-1.5">
            <Layers className="w-3 h-3" />
            <span>Layer → {message.action.layer.replace("_", " ")}</span>
          </div>
        )}
      </div>
    </div>
  );
}

function TypingIndicator() {
  return (
    <div className="chat-message flex gap-3">
      <div className="flex-shrink-0 w-8 h-8 rounded-xl bg-white/5 text-slate-400 border border-white/10 flex items-center justify-center">
        <Bot className="w-4 h-4" />
      </div>
      <div className="bg-white/5 border border-white/10 rounded-2xl rounded-tl-none px-4 py-3 flex items-center gap-1.5">
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            className="w-1 h-1 rounded-full bg-indigo-500 animate-bounce"
            style={{ animationDelay: `${i * 0.15}s` }}
          />
        ))}
      </div>
    </div>
  );
}

export default function AICopilot() {
  const { state, sendCopilotQuery } = useApp();
  const { copilotHistory, copilotLoading, city } = state;
  const [input, setInput] = useState("");
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [copilotHistory, copilotLoading]);

  const handleSend = async () => {
    const q = input.trim();
    if (!q) return;
    setInput("");
    await sendCopilotQuery(q);
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="flex flex-col h-full bg-[#020205]">
      {/* Header */}
      <div className="flex items-center gap-3 px-6 py-4 border-b border-white/5 flex-shrink-0">
        <div className="w-10 h-10 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center">
          <Sparkles className="w-5 h-5 text-indigo-400" />
        </div>
        <div>
          <div className="text-sm font-bold text-white tracking-tight uppercase">AI Market Expert</div>
          <div className="flex items-center gap-2 mt-0.5">
            <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest leading-none">
              {city ? `Evaluating ${city}` : "Operational"}
            </span>
          </div>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-6 space-y-6 min-h-0 custom-scrollbar">
        {copilotHistory.length === 0 && (
          <div className="h-full flex flex-col items-center justify-center text-center px-4">
            <div className="w-16 h-16 rounded-3xl bg-white/5 border border-white/10 flex items-center justify-center mb-6">
              <Building2 className="w-8 h-8 text-slate-600" />
            </div>
            <h3 className="text-sm font-bold text-white mb-2 uppercase tracking-wide">Ready for Analysis</h3>
            <p className="text-xs text-slate-500 max-w-[200px] leading-relaxed mb-8">
              Ask about rent growth, vacancy rates, or development clusters in {city || "a city"}.
            </p>
            {/* Quick prompts */}
            <div className="w-full grid grid-cols-1 gap-2">
              {QUICK_PROMPTS.map((p, i) => (
                <button
                  key={i}
                  onClick={() => { setInput(p); inputRef.current?.focus(); }}
                  className="text-xs text-left px-4 py-2.5 rounded-xl bg-white/[0.03] border border-white/5 
                             text-slate-400 hover:text-white hover:bg-white/10 transition-all"
                >
                  {p}
                </button>
              ))}
            </div>
          </div>
        )}
        {copilotHistory.map((msg, i) => (
          <ChatMessage key={i} message={msg} />
        ))}
        {copilotLoading && <TypingIndicator />}
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="flex-shrink-0 p-4 bg-white/3 border-t border-white/5">
        <div className="relative group">
          <div className="absolute -inset-0.5 bg-gradient-to-r from-indigo-500 to-cyan-500 rounded-2xl opacity-0 group-focus-within:opacity-20 transition duration-500"></div>
          <div className="relative flex gap-2 p-1.5 bg-white/5 border border-white/10 rounded-2xl">
            <input
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={city ? `Ask about ${city} market…` : "Establish market focus first…"}
              disabled={!city || copilotLoading}
              className="flex-1 bg-transparent text-[13px] text-white placeholder-slate-600
                         px-3 py-2 outline-none disabled:opacity-40"
            />
            <button
              onClick={handleSend}
              disabled={!city || !input.trim() || copilotLoading}
              className="w-10 h-10 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white 
                         flex items-center justify-center transition-all shadow-lg 
                         shadow-indigo-900/40 disabled:opacity-40"
            >
              <SendHorizonal className="w-5 h-5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

