'use client';

import { useMemo, useState } from 'react';
import { useChatStore } from '@/lib/stores/useChatStore';
import { X, Bot, Sparkles, RefreshCw, Send } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

// High accuracy 2-gram local Markov Chain for unhinged sentence generation
class MarkovGenerator {
  chain: Record<string, string[]> = {};
  starts: string[] = [];
  n: number = 2; // 2-gram for high human-like coherence!

  constructor(messages: string[]) {
    messages.forEach(msg => {
      // Keep punctuation attached to words for more natural sound
      const words = msg.split(/\s+/).filter(w => w.trim() !== '');
      if (words.length < this.n) return;
      
      const startGram = words.slice(0, this.n).join(' ');
      this.starts.push(startGram);
      
      for (let i = 0; i < words.length - this.n; i++) {
        const gram = words.slice(i, i + this.n).join(' ');
        const nextWord = words[i + this.n];
        if (!this.chain[gram]) this.chain[gram] = [];
        this.chain[gram].push(nextWord);
      }
      
      // End marker for the last n-gram
      const lastGram = words.slice(words.length - this.n).join(' ');
      if (!this.chain[lastGram]) this.chain[lastGram] = [];
      this.chain[lastGram].push(''); // End marker
    });
  }

  generate(maxLength = 25): string {
    if (this.starts.length === 0) return 'bro idk what to say (not enough 2-word contexts)';
    let currentGram = this.starts[Math.floor(Math.random() * this.starts.length)];
    let result = currentGram.split(' ');
    
    for (let i = 0; i < maxLength - this.n; i++) {
      const nextOptions = this.chain[currentGram];
      if (!nextOptions || nextOptions.length === 0) break;
      
      const nextWord = nextOptions[Math.floor(Math.random() * nextOptions.length)];
      if (!nextWord) break; // Reached natural end
      
      result.push(nextWord);
      // Shift grammar window
      const currentWords = currentGram.split(' ');
      currentWords.shift();
      currentWords.push(nextWord);
      currentGram = currentWords.join(' ');
    }
    return result.join(' ');
  }
}

export default function CloneEngine({ onClose }: { onClose: () => void }) {
  const activeChatId = useChatStore(s => s.activeChatId);
  const session = useChatStore(s => activeChatId ? s.chats[activeChatId] : null);
  
  const [selectedUser, setSelectedUser] = useState<string | null>(null);
  const [generatedMsg, setGeneratedMsg] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);

  const parsedModels = useMemo(() => {
    if (!session) return {};
    const models: Record<string, MarkovGenerator> = {};
    const textsBySender: Record<string, string[]> = {};
    
    session.messages.forEach(m => {
      if (m.type === 'system' || !m.sender || !m.message) return;
      // Filter out pure links or pure media tags so we just get text
      if (m.message.includes('http') || m.message.length < 3) return;
      if (!textsBySender[m.sender]) textsBySender[m.sender] = [];
      textsBySender[m.sender].push(m.message.toLowerCase());
    });

    Object.keys(textsBySender).forEach(sender => {
      if (textsBySender[sender].length > 50) { // Only allow cloning if we have enough data
        models[sender] = new MarkovGenerator(textsBySender[sender]);
      }
    });
    return models;
  }, [session]);

  const handleGenerate = (user: string) => {
    setSelectedUser(user);
    setIsGenerating(true);
    setGeneratedMsg('');
    setTimeout(() => {
        setGeneratedMsg(parsedModels[user].generate(Math.floor(Math.random() * 10) + 5));
        setIsGenerating(false);
    }, 600); // Fake generation delay for visual effect
  };

  if (!session) return null;

  const validUsers = Object.keys(parsedModels);

  return (
    <div className="fixed inset-0 z-[600] flex items-center justify-center bg-black/80 backdrop-blur-md p-4">
      <motion.div 
        initial={{ opacity: 0, scale: 0.9, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        className="w-full max-w-2xl bg-[#0b141a] border border-[#222d34] rounded-[24px] shadow-2xl flex flex-col overflow-hidden relative"
      >
        {/* Header */}
        <div className="flex items-center justify-between p-6 bg-[#202c33] border-b border-[#222d34]">
           <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#ed64a6] to-[#9f7aea] flex items-center justify-center shadow-lg">
                 <Bot className="w-6 h-6 text-white" />
              </div>
              <div className="flex flex-col">
                 <h2 className="text-[#e9edef] font-black text-xl flex items-center gap-2">
                   The Clone Engine <Sparkles className="w-4 h-4 text-[#ed64a6]" />
                 </h2>
                 <p className="text-[#8696a0] text-[11px] uppercase tracking-widest font-bold">100% Local AI Simulation</p>
              </div>
           </div>
           <button onClick={onClose} className="p-2 hover:bg-white/10 rounded-full text-[#8696a0] hover:text-white transition-colors">
              <X className="w-6 h-6" />
           </button>
        </div>

        {/* Body */}
        <div className="p-6 md:p-8 flex flex-col items-center min-h-[400px]">
           
           <p className="text-[#8696a0] text-sm text-center max-w-md mb-8">
              We trained an unhinged local algorithm on your chat history. Select a friend below to simulate what they would say next.
           </p>

           <div className="flex flex-wrap gap-3 justify-center mb-10 w-full max-w-lg">
             {validUsers.length === 0 ? (
               <p className="text-[#ed64a6] font-bold text-center w-full">Ask your friends to text more. Need at least 50 messages to clone someone.</p>
             ) : (
               validUsers.map(u => (
                 <button
                   key={u}
                   onClick={() => handleGenerate(u)}
                   className={`px-5 py-3 rounded-xl border flex items-center gap-2 transition-all font-bold ${selectedUser === u ? 'bg-[#00a884] text-[#111b21] border-transparent scale-105' : 'bg-[#111b21] text-[#e9edef] border-[#222d34] hover:border-[#00a884]/50 hover:bg-[#202c33]'}`}
                 >
                   <Bot className="w-4 h-4 opacity-70" />
                   {u.split(' ')[0]}
                 </button>
               ))
             )}
           </div>

           {/* The Result Area */}
           <div className="w-full bg-[#111b21] border border-[#222d34] rounded-2xl h-[160px] flex items-center justify-center p-6 relative overflow-hidden">
             <AnimatePresence mode="wait">
               {!selectedUser ? (
                 <motion.p key="empty" className="text-[#8696a0] text-sm italic">Waiting for target selection...</motion.p>
               ) : isGenerating ? (
                 <motion.div key="loading" className="flex flex-col items-center gap-3">
                    <RefreshCw className="w-8 h-8 text-[#00a884] animate-spin" />
                    <p className="text-[#00a884] text-xs font-mono uppercase tracking-[0.2em] font-bold">Sequencing DNA...</p>
                 </motion.div>
               ) : (
                 <motion.div 
                    key="resolved"
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="flex flex-col w-full h-full"
                 >
                    <p className="text-[#8696a0] text-[10px] uppercase font-bold tracking-widest mb-2 flex items-center gap-2">
                       <Bot className="w-3 h-3" /> Simulated output for {selectedUser.split(' ')[0]}
                    </p>
                    <div className="bg-[#005c4b] text-[#e9edef] px-4 py-3 rounded-2xl rounded-tl-sm shadow-md self-start max-w-[85%] text-lg">
                       {generatedMsg}
                    </div>
                    
                    <button 
                       onClick={() => handleGenerate(selectedUser)}
                       className="absolute bottom-4 right-4 bg-[#202c33] hover:bg-[#2a3942] text-[#8696a0] rounded-full p-3 transition-colors shadow-lg border border-[#222d34]"
                       title="Reroll"
                    >
                       <RefreshCw className="w-4 h-4" />
                    </button>
                 </motion.div>
               )}
             </AnimatePresence>
           </div>
        </div>
      </motion.div>
    </div>
  );
}
