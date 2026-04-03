'use client';

import { useChatStore } from '@/lib/stores/useChatStore';
import { useMemo, useState } from 'react';
import { X, RefreshCw, Trophy } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

// Common filler words to skip in phrase extraction
const STOP_WORDS = new Set(['the','a','an','and','or','but','in','on','at','to','for','of','with','is','it','this','that','was','be','are','i','you','we','they','he','she','my','your','our','their','have','has','had','do','did','not','so','as','up','out','if','its','me','him','her','us','them','what','which','who','when','where','why','how','all','no','yes','ok','okay','just','can','will','would','could','should','lol','haha','oh','ah','uh','yeah']);

function extractTopPhrases(messages: string[], n = 9): string[] {
  const phraseCounts: Record<string, number> = {};

  messages.forEach(msg => {
    const words = msg.toLowerCase()
      .replace(/[^\w\s']/g, '')
      .split(/\s+/)
      .filter(w => w.length > 2 && !STOP_WORDS.has(w));

    // 1-grams (single interesting words)
    words.forEach(w => { phraseCounts[w] = (phraseCounts[w] || 0) + 1; });

    // 2-grams
    for (let i = 0; i < words.length - 1; i++) {
      const phrase = `${words[i]} ${words[i + 1]}`;
      if (phrase.split(' ').every(p => !STOP_WORDS.has(p))) {
        phraseCounts[phrase] = (phraseCounts[phrase] || 0) + 1;
      }
    }
  });

  return Object.entries(phraseCounts)
    .filter(([, count]) => count >= 2)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 50)
    .map(([phrase]) => phrase);
}

function shuffleArray<T>(arr: T[]): T[] {
  return [...arr].sort(() => Math.random() - 0.5);
}

const BINGO_ROASTS = [
  "You've been in this group chat way too long. Seek help.",
  "Congratulations on knowing your friends' talking patterns. That's deeply concerning.",
  "BINGO! Your social life is fully documented. The FBI would be jealous.",
  "Winner! You've spent far too much time in this chat. Touch grass.",
  "BINGO! Have you considered going outside?",
];

export default function BingoCard({ onClose }: { onClose: () => void }) {
  const activeChatId = useChatStore(s => s.activeChatId);
  const session = useChatStore(s => activeChatId ? s.chats[activeChatId] : null);

  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [hasWon, setHasWon] = useState(false);

  const topPhrases = useMemo(() => {
    if (!session) return [];
    const textMsgs = session.messages
      .filter(m => m.type !== 'system' && m.message && !m.message.includes('omitted>') && !m.message.includes('http'))
      .map(m => m.message || '');
    const phrases = extractTopPhrases(textMsgs, 50);
    return shuffleArray(phrases).slice(0, 9);
  }, [session]);

  const [grid, setGrid] = useState<string[]>(() => topPhrases);

  const reroll = () => {
    if (!session) return;
    const textMsgs = session.messages
      .filter(m => m.type !== 'system' && m.message && !m.message.includes('omitted>'))
      .map(m => m.message || '');
    const phrases = extractTopPhrases(textMsgs, 50);
    setGrid(shuffleArray(phrases).slice(0, 9));
    setSelected(new Set());
    setHasWon(false);
  };

  const handleClick = (i: number) => {
    const next = new Set(selected);
    if (next.has(i)) next.delete(i); else next.add(i);
    setSelected(next);

    // Check win: any row, column, or diagonal
    const s = Array.from(next);
    const rows = [[0,1,2],[3,4,5],[6,7,8]];
    const cols = [[0,3,6],[1,4,7],[2,5,8]];
    const diags = [[0,4,8],[2,4,6]];
    const lines = [...rows, ...cols, ...diags];
    if (lines.some(line => line.every(idx => next.has(idx)))) setHasWon(true);
  };

  const roast = useMemo(() => BINGO_ROASTS[Math.floor(Math.random() * BINGO_ROASTS.length)], [hasWon]);

  if (!session) return null;

  const displayGrid = grid.length === 9 ? grid : topPhrases;

  return (
    <div className="fixed inset-0 z-[700] flex items-center justify-center p-4 bg-black/85 backdrop-blur-xl">
      <motion.div
        initial={{ opacity: 0, scale: 0.85, rotate: -2 }}
        animate={{ opacity: 1, scale: 1, rotate: 0 }}
        className="w-full max-w-lg bg-gradient-to-b from-[#003300] to-[#001a00] border-4 border-green-400 rounded-[20px] shadow-[0_0_60px_rgba(74,222,128,0.3)] overflow-hidden"
      >
        {/* Header */}
        <div className="bg-green-900/50 border-b-4 border-green-400 p-5 flex items-center justify-between">
          <div>
            <h2 className="text-green-300 font-black text-3xl tracking-[0.3em] font-mono">B I N G O</h2>
            <p className="text-green-500 text-[10px] font-bold uppercase tracking-widest">Chat Inside Jokes Edition</p>
          </div>
          <div className="flex items-center gap-3">
            <button onClick={reroll} className="p-2.5 bg-green-800/50 hover:bg-green-700 border border-green-500 rounded-xl text-green-300 transition-colors" title="New Card">
              <RefreshCw className="w-5 h-5" />
            </button>
            <button onClick={onClose} className="p-2.5 bg-red-900/50 hover:bg-red-700 border border-red-500 rounded-xl text-white transition-colors">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Win banner */}
        <AnimatePresence>
          {hasWon && (
            <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }}
              className="bg-yellow-400 text-black p-4 text-center border-b-4 border-yellow-600">
              <div className="flex items-center justify-center gap-2 font-black text-2xl mb-1">
                <Trophy className="w-7 h-7" /> BINGO!!!
              </div>
              <p className="text-sm font-bold">{roast}</p>
            </motion.div>
          )}
        </AnimatePresence>

        {/* The Grid */}
        <div className="p-5 grid grid-cols-3 gap-3">
          {displayGrid.length === 0 ? (
            <div className="col-span-3 text-center text-green-400 py-8">Not enough chat data for bingo. Upload a bigger chat!</div>
          ) : displayGrid.map((phrase, i) => (
            <motion.button
              key={`${phrase}-${i}`}
              whileHover={{ scale: 1.04 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => handleClick(i)}
              className={`aspect-square flex items-center justify-center text-center p-2 rounded-xl border-2 font-bold text-xs leading-tight transition-all ${
                selected.has(i)
                  ? 'bg-green-500 border-green-300 text-black shadow-[0_0_15px_rgba(74,222,128,0.6)]'
                  : 'bg-green-950/50 border-green-700/50 text-green-200 hover:border-green-500 hover:bg-green-900/50'
              }`}
            >
              {selected.has(i) && <div className="absolute w-12 h-12 rounded-full bg-green-400/20 animate-ping pointer-events-none" />}
              <span className="relative z-10">{phrase}</span>
            </motion.button>
          ))}
        </div>

        <p className="text-center text-green-600 text-[10px] pb-4 font-mono uppercase tracking-wider">
          Tap a square when you hear it in the chat
        </p>
      </motion.div>
    </div>
  );
}
