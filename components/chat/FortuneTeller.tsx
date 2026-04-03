'use client';

import { useChatStore } from '@/lib/stores/useChatStore';
import { useMemo, useState } from 'react';
import { X, Sparkles, RefreshCw } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

// Reuse same 2-gram Markov model from CloneEngine for predictions
class MarkovGenerator {
  chain: Record<string, string[]> = {};
  starts: string[] = [];
  n: number = 2;

  constructor(messages: string[]) {
    messages.forEach(msg => {
      const words = msg.split(/\s+/).filter(w => w.trim() !== '');
      if (words.length < this.n) return;
      this.starts.push(words.slice(0, this.n).join(' '));
      for (let i = 0; i < words.length - this.n; i++) {
        const gram = words.slice(i, i + this.n).join(' ');
        const next = words[i + this.n];
        if (!this.chain[gram]) this.chain[gram] = [];
        this.chain[gram].push(next);
      }
      const lastGram = words.slice(words.length - this.n).join(' ');
      if (!this.chain[lastGram]) this.chain[lastGram] = [];
      this.chain[lastGram].push('');
    });
  }

  generate(maxLength = 20): string {
    if (this.starts.length === 0) return 'the spirits are silent...';
    let gram = this.starts[Math.floor(Math.random() * this.starts.length)];
    const result = gram.split(' ');
    for (let i = 0; i < maxLength; i++) {
      const opts = this.chain[gram];
      if (!opts || opts.length === 0) break;
      const next = opts[Math.floor(Math.random() * opts.length)];
      if (!next) break;
      result.push(next);
      const words = gram.split(' ');
      words.shift(); words.push(next);
      gram = words.join(' ');
    }
    return result.join(' ');
  }
}

const CRYSTAL_INTROS = [
  "🔮 The spirits reveal...",
  "✨ The oracle foresees...",
  "💫 The mists part to show...",
  "🌀 The ancients whisper...",
  "⚡ The future screams...",
];

export default function FortuneTeller({ onClose }: { onClose: () => void }) {
  const activeChatId = useChatStore(s => s.activeChatId);
  const session = useChatStore(s => activeChatId ? s.chats[activeChatId] : null);

  const [selectedUser, setSelectedUser] = useState<string | null>(null);
  const [predictions, setPredictions] = useState<string[]>([]);
  const [isGazing, setIsGazing] = useState(false);
  const [orbPulse, setOrbPulse] = useState(false);

  const models = useMemo(() => {
    if (!session) return {};
    const textsBySender: Record<string, string[]> = {};
    session.messages.forEach(m => {
      if (m.type === 'system' || !m.sender || !m.message) return;
      if (m.message.includes('http') || m.message.length < 3) return;
      if (!textsBySender[m.sender]) textsBySender[m.sender] = [];
      textsBySender[m.sender].push(m.message.toLowerCase());
    });
    const models: Record<string, MarkovGenerator> = {};
    Object.keys(textsBySender).forEach(s => {
      if (textsBySender[s].length > 30) models[s] = new MarkovGenerator(textsBySender[s]);
    });
    return models;
  }, [session]);

  const gaze = (user: string) => {
    setSelectedUser(user);
    setIsGazing(true);
    setPredictions([]);
    setOrbPulse(true);
    setTimeout(() => {
      const gen = models[user];
      const preds = Array.from({ length: 3 }, () => gen.generate(Math.floor(Math.random() * 12) + 6));
      setPredictions(preds);
      setIsGazing(false);
      setOrbPulse(false);
    }, 2000);
  };

  if (!session) return null;
  const validUsers = Object.keys(models);

  return (
    <div className="fixed inset-0 z-[700] flex items-center justify-center p-4"
      style={{ background: 'radial-gradient(ellipse at center, #1a0533 0%, #000 70%)' }}>
      <motion.div
        initial={{ opacity: 0, scale: 0.8 }}
        animate={{ opacity: 1, scale: 1 }}
        className="relative w-full max-w-2xl rounded-3xl overflow-hidden border border-purple-500/30 shadow-[0_0_80px_rgba(168,85,247,0.4)]"
        style={{ background: 'linear-gradient(135deg, #0d0020 0%, #1a0533 50%, #0d001a 100%)' }}
      >
        {/* Stars background */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          {Array.from({ length: 40 }).map((_, i) => (
            <div key={i} className="absolute w-0.5 h-0.5 bg-white rounded-full animate-pulse"
              style={{ left: `${Math.random() * 100}%`, top: `${Math.random() * 100}%`, animationDelay: `${Math.random() * 3}s`, animationDuration: `${1 + Math.random() * 3}s`, opacity: Math.random() * 0.8 + 0.2 }} />
          ))}
        </div>

        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-purple-500/20 relative z-10">
          <div className="flex items-center gap-3">
            <span className="text-3xl">🔮</span>
            <div>
              <h2 className="text-white font-black text-2xl tracking-widest">THE FORTUNE TELLER</h2>
              <p className="text-purple-300 text-xs tracking-[0.3em]">PEER INTO THE FUTURE OF YOUR CHAT</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 rounded-full bg-purple-900/50 hover:bg-purple-700/50 text-white transition-colors border border-purple-500/30">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-8 flex flex-col items-center relative z-10">
          {/* Select a victim */}
          <p className="text-purple-200 text-sm mb-6 text-center">Choose a mortal whose future texts shall be revealed...</p>

          <div className="flex flex-wrap gap-3 justify-center mb-8">
            {validUsers.length === 0 ? (
              <p className="text-purple-400 italic">The spirits need more messages to read. (min 30)</p>
            ) : validUsers.map(u => (
              <button key={u} onClick={() => gaze(u)}
                className={`px-5 py-2.5 rounded-full border font-bold transition-all text-sm ${selectedUser === u ? 'bg-purple-600 border-purple-400 text-white shadow-[0_0_15px_rgba(168,85,247,0.6)]' : 'border-purple-500/40 text-purple-200 hover:border-purple-400 hover:bg-purple-900/50'}`}>
                {u.split(' ')[0]}
              </button>
            ))}
          </div>

          {/* Crystal Ball Orb */}
          <motion.div
            animate={{ boxShadow: orbPulse ? ['0 0 30px rgba(168,85,247,0.8)', '0 0 80px rgba(168,85,247,1)', '0 0 30px rgba(168,85,247,0.8)'] : '0 0 30px rgba(168,85,247,0.4)' }}
            transition={{ duration: 0.8, repeat: orbPulse ? Infinity : 0 }}
            className="w-40 h-40 rounded-full mb-8 flex items-center justify-center relative"
            style={{ background: 'radial-gradient(circle at 35% 35%, rgba(200,150,255,0.8) 0%, rgba(100,40,160,0.9) 40%, rgba(30,0,60,1) 100%)' }}
          >
            {isGazing ? (
              <motion.div className="flex flex-col items-center gap-2">
                <RefreshCw className="w-8 h-8 text-white animate-spin" />
                <span className="text-white text-xs font-bold">GAZING...</span>
              </motion.div>
            ) : predictions.length > 0 ? (
              <Sparkles className="w-12 h-12 text-white/80 animate-pulse" />
            ) : (
              <span className="text-5xl">🔮</span>
            )}
            {/* Orb shine */}
            <div className="absolute top-4 left-7 w-6 h-4 bg-white/30 rounded-full blur-sm rotate-[-30deg]" />
          </motion.div>

          {/* Predictions */}
          <AnimatePresence>
            {predictions.length > 0 && (
              <motion.div key="preds" initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} className="w-full space-y-4">
                <p className="text-center text-purple-300 text-xs uppercase tracking-widest mb-4">
                  {CRYSTAL_INTROS[Math.floor(Math.random() * CRYSTAL_INTROS.length)]}
                </p>
                {predictions.map((pred, i) => (
                  <motion.div key={i} initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.15 }}
                    className="bg-purple-900/30 border border-purple-500/30 rounded-2xl p-4 text-white relative overflow-hidden">
                    <div className="absolute top-2 right-3 text-purple-400 font-mono text-xs">prediction #{i + 1}</div>
                    <p className="text-base leading-relaxed mt-3 font-medium">"{pred}"</p>
                  </motion.div>
                ))}
                <button onClick={() => gaze(selectedUser!)}
                  className="w-full mt-4 py-3 border border-purple-500/40 rounded-xl text-purple-300 hover:bg-purple-900/30 transition-colors flex items-center justify-center gap-2 font-bold">
                  <RefreshCw className="w-4 h-4" /> Consult the oracle again
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </motion.div>
    </div>
  );
}
