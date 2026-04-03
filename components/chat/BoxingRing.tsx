'use client';

import { useChatStore } from '@/lib/stores/useChatStore';
import { useMemo } from 'react';
import { X, Swords, Trophy, Skull } from 'lucide-react';
import { motion } from 'framer-motion';
import { ParsedMessage } from '@/lib/parser/whatsappParser';

export default function BoxingRing({ onClose }: { onClose: () => void }) {
  const activeChatId = useChatStore(s => s.activeChatId);
  const session = useChatStore(s => activeChatId ? s.chats[activeChatId] : null);

  const argumentData = useMemo(() => {
    if (!session || session.messages.length < 10) return null;

    let longestStreak: ParsedMessage[] = [];
    let currentStreak: ParsedMessage[] = [];
    let currentPair: [string, string] | null = null;
    
    // Simplistic heuristic: Find longest streak of alternating messages between exactly two people
    for (let i = 0; i < session.messages.length; i++) {
        const msg = session.messages[i];
        if (msg.type === 'system' || !msg.sender) {
            currentStreak = [];
            currentPair = null;
            continue;
        }

        if (currentStreak.length === 0) {
            currentStreak.push(msg);
        } else if (currentStreak.length === 1) {
            if (msg.sender !== currentStreak[0].sender) {
                currentPair = [currentStreak[0].sender as string, msg.sender as string];
                currentStreak.push(msg);
            } else {
                currentStreak = [msg]; // reset
            }
        } else {
            // We have a pair established
            if (msg.sender === currentPair![0] || msg.sender === currentPair![1]) {
                currentStreak.push(msg);
            } else {
                // Someone else interrupted
                if (currentStreak.length > longestStreak.length) {
                    longestStreak = [...currentStreak];
                }
                currentStreak = [msg]; // reset
                currentPair = null;
            }
        }
    }

    if (currentStreak.length > longestStreak.length) longestStreak = currentStreak;

    if (longestStreak.length < 5) return null; // No real arguments found

    // Calculate winner
    let p1Words = 0;
    let p2Words = 0;
    const p1 = longestStreak[0].sender!;
    const p2 = longestStreak.find(m => m.sender !== p1)?.sender! || 'Unknown';

    longestStreak.forEach(m => {
        const words = (m.message || '').split(' ').length;
        if (m.sender === p1) p1Words += words;
        if (m.sender === p2) p2Words += words;
    });

    return {
        messages: longestStreak,
        p1,
        p2,
        p1Score: p1Words,
        p2Score: p2Words,
        winner: p1Words > p2Words ? p1 : p2
    };
  }, [session]);

  if (!session) return null;

  return (
    <div className="fixed inset-0 z-[600] flex items-center justify-center bg-black/90 backdrop-blur-xl p-4 font-mono">
      <motion.div 
        initial={{ opacity: 0, scale: 0.8, rotate: -2 }}
        animate={{ opacity: 1, scale: 1, rotate: 0 }}
        className="w-full max-w-4xl bg-gradient-to-b from-[#8b0000] to-[#1a0000] border-4 border-[#ff4500] rounded-[16px] shadow-[0_0_50px_rgba(255,69,0,0.5)] flex flex-col overflow-hidden relative"
      >
        {/* Header Arcade */}
        <div className="flex items-center justify-between p-6 bg-black/50 border-b-4 border-[#ff4500]">
           <div className="flex items-center gap-4">
              <Swords className="w-10 h-10 text-[#ff4500] animate-pulse" />
              <div className="flex flex-col">
                 <h2 className="text-[#ffed4a] font-black text-3xl font-mono tracking-widest uppercase italic">
                   THE BOXING RING
                 </h2>
                 <p className="text-[#ff4500] text-xs font-bold tracking-[0.3em]">Longest Argument Detected</p>
              </div>
           </div>
           <button onClick={onClose} className="p-3 bg-red-900 border-2 border-red-500 hover:bg-red-700 text-white font-black translate-x-2 -translate-y-2 uppercase shadow-[4px_4px_0_0_#ff4500]">
              Exit
           </button>
        </div>

        {/* Body */}
        <div className="p-6 md:p-8 flex flex-col h-[500px] relative">
          {!argumentData ? (
             <div className="flex-1 flex flex-col items-center justify-center">
                 <Swords className="w-20 h-20 text-[#ff4500]/30 mb-4" />
                 <p className="text-white text-xl font-black">NO ARGUMENTS DETECTED</p>
                 <p className="text-white/50 text-sm mt-2">This group chat is entirely too peaceful.</p>
             </div>
          ) : (
            <div className="flex flex-col h-full w-full">
                
                {/* VS Header */}
                <div className="flex justify-between items-center w-full mb-6 relative">
                    <div className="text-white text-2xl font-black bg-blue-900 border-2 border-blue-500 p-3 shadow-[4px_4px_0_0_#3b82f6] uppercase flex flex-col items-center">
                         <span className="text-[10px] text-blue-300">PLAYER 1</span>
                         {argumentData.p1.split(' ')[0]} 
                         <span className="text-sm mt-1 text-blue-200">DLG: {argumentData.p1Score} HP</span>
                    </div>
                    
                    <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 text-5xl font-black text-[#ffed4a] drop-shadow-[0_0_15px_#ff4500] italic">
                        VS
                    </div>

                    <div className="text-white text-2xl font-black bg-red-900 border-2 border-red-500 p-3 shadow-[-4px_4px_0_0_#ef4444] uppercase flex flex-col items-center">
                         <span className="text-[10px] text-red-300">PLAYER 2</span>
                         {argumentData.p2.split(' ')[0]}
                         <span className="text-sm mt-1 text-red-200">DLG: {argumentData.p2Score} HP</span>
                    </div>
                </div>

                {/* The Hits (Messages) */}
                <div className="flex-1 overflow-y-auto bg-black/80 border-2 border-[#ff4500] p-4 custom-scrollbar space-y-4 shadow-inner">
                    <p className="text-center text-[#ff4500] text-xs font-bold mb-4">-- FIGHT STARTED --</p>
                    {argumentData.messages.map((m, i) => {
                        const isP1 = m.sender === argumentData.p1;
                        return (
                            <motion.div 
                               initial={{ opacity: 0, x: isP1 ? -50 : 50 }}
                               animate={{ opacity: 1, x: 0 }}
                               transition={{ delay: i * 0.1 }}
                               key={i} 
                               className={`flex flex-col w-[80%] ${isP1 ? 'self-start items-start' : 'self-end items-end ml-auto'}`}
                            >
                                <span className={`text-[10px] font-black uppercase tracking-wider mb-1 ${isP1 ? 'text-blue-400' : 'text-red-400'}`}>
                                    {m.sender?.split(' ')[0]}
                                </span>
                                <div className={`p-3 text-white font-bold leading-relaxed border-2 shadow-[2px_2px_0_0_#fff] ${isP1 ? 'bg-blue-800 border-blue-400' : 'bg-red-800 border-red-400'}`}>
                                    {m.message}
                                </div>
                            </motion.div>
                        )
                    })}
                     <p className="text-center text-[#ff4500] text-xs font-bold mt-4">-- K.O. --</p>
                </div>

                {/* Winner Declaration */}
                <motion.div 
                   initial={{ scale: 0 }}
                   animate={{ scale: 1 }}
                   transition={{ delay: Math.min(argumentData.messages.length * 0.1 + 0.5, 3) }}
                   className="mt-6 w-full bg-[#ffed4a] border-4 border-white p-4 flex flex-col items-center justify-center text-black shadow-[0_0_30px_#ffed4a]"
                >
                    <Trophy className="w-12 h-12 mb-2" />
                    <h3 className="text-3xl font-black uppercase tracking-widest leading-none text-center">
                        {argumentData.winner.split(' ')[0]} WINS
                    </h3>
                    <p className="text-xs font-bold mt-1">FATALITY BY YAPPING (HIGHER WORD COUNT)</p>
                </motion.div>
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
}
