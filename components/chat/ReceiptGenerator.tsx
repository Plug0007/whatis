'use client';

import { useChatStore } from '@/lib/stores/useChatStore';
import { useState, useMemo } from 'react';
import { X, Receipt, Download, Share } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export default function ReceiptGenerator({ onClose }: { onClose: () => void }) {
  const activeChatId = useChatStore(s => s.activeChatId);
  const session = useChatStore(s => activeChatId ? s.chats[activeChatId] : null);

  const [selectedUser, setSelectedUser] = useState<string | null>(null);

  const parsedCrimes = useMemo(() => {
    if (!session) return {};
    const stats: Record<string, any> = {};

    session.participants.forEach(p => {
        stats[p] = { doubleTexts: 0, oneWordReplies: 0, longVoiceNotes: 0, maxWords: 0, totalCrimes: 0, leftOnRead: 0 };
    });

    let currentStreakCount = 0;
    
    for (let i = 0; i < session.messages.length; i++) {
        const msg = session.messages[i];
        if (msg.type === 'system' || !msg.sender) continue;
        const s = msg.sender;

        // Double text counting
        if (i > 0 && session.messages[i-1].sender === s) {
            currentStreakCount++;
            if (currentStreakCount > stats[s].doubleTexts) {
                 stats[s].doubleTexts = currentStreakCount;
            }
        } else {
            currentStreakCount = 0;
        }

        const len = (msg.message || '').split(' ').filter(w => w.length > 0).length;
        
        // 1 Word Reply
        if (len === 1 || len === 2) stats[s].oneWordReplies += 1;
        
        // Yapper max words
        if (len > stats[s].maxWords) stats[s].maxWords = len;

        // Voice note / Media abuser
        if (msg.message?.includes('omitted>')) stats[s].longVoiceNotes += 1;
    }

    // Process Left On Read (if message ignored for 24h)
    for (let i = 0; i < session.messages.length - 1; i++) {
        const current = session.messages[i];
        const next = session.messages[i+1];
        if (current.type !== 'system' && next.type !== 'system' && current.sender && current.sender !== next.sender) {
            try {
                const h1 = new Date(current.timestamp.replace(/(\w+),\s*(\d+)\s+(\w+)\s+(\d+)/, '$3 $2 $4')).getTime();
                const h2 = new Date(next.timestamp.replace(/(\w+),\s*(\d+)\s+(\w+)\s+(\d+)/, '$3 $2 $4')).getTime();
                if ((h2 - h1) / 3600000 > 24) {
                    stats[current.sender].leftOnRead += 1;
                }
            } catch {}
        }
    }

    return stats;
  }, [session]);

  const getDate = () => new Date().toLocaleDateString('en-US', { year: 'numeric', month: '2-digit', day: '2-digit' });
  const getTime = () => new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });

  // Generate fake barcode
  const barcode = Array.from({ length: 45 }).map(() => Math.random() > 0.5 ? '█' : ' ').join('');

  if (!session) return null;

  const users = session.participants;
  const targetStats = selectedUser ? parsedCrimes[selectedUser] : null;

  return (
    <div className="fixed inset-0 z-[600] flex items-center justify-center bg-black/80 backdrop-blur-md p-4">
      <motion.div 
        initial={{ opacity: 0, scale: 0.9, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        className="w-full max-w-4xl bg-[#0b141a] border border-[#222d34] rounded-[24px] shadow-2xl flex flex-col md:flex-row overflow-hidden relative h-[80vh]"
      >
        {/* Left Side: Selection */}
        <div className="w-full md:w-[40%] bg-[#111b21] border-r border-[#222d34] flex flex-col h-full shrink-0">
           <div className="p-6 border-b border-[#222d34]">
                <h2 className="text-[#e9edef] font-black text-xl flex items-center gap-2 mb-2">
                    <Receipt className="w-6 h-6 text-[#00a884]" /> Crime Receipt
                </h2>
                <p className="text-[#8696a0] text-sm">Select a user to pull up their permanent texting record and generate their fine.</p>
           </div>
           
           <div className="flex-1 overflow-y-auto p-4 custom-scrollbar space-y-2">
               {users.map(u => (
                   <button
                     key={u}
                     onClick={() => setSelectedUser(u)}
                     className={`w-full p-4 rounded-xl text-left border transition-colors flex items-center gap-3 ${selectedUser === u ? 'bg-[#00a884] text-[#111b21] border-transparent font-bold shadow-md' : 'bg-transparent text-[#e9edef] border-[#222d34] hover:bg-[#202c33]'}`}
                   >
                      <Receipt className="w-4 h-4 opacity-50" /> {u}
                   </button>
               ))}
           </div>
           
           <div className="p-4 border-t border-[#222d34]">
              <button onClick={onClose} className="w-full py-3 bg-[#202c33] hover:bg-[#2a3942] text-[#e9edef] rounded-xl transition-colors font-bold flex items-center justify-center gap-2">
                 <X className="w-4 h-4" /> Exit
              </button>
           </div>
        </div>

        {/* Right Side: The Receipt Canva */}
        <div className="flex-1 bg-black flex flex-col items-center justify-center p-6 md:p-10 relative overflow-y-auto">
            
            <AnimatePresence mode="wait">
                {!selectedUser ? (
                    <motion.div key="empty" className="flex flex-col items-center opacity-50">
                        <Receipt className="w-20 h-20 text-[#8696a0] mb-4" />
                        <p className="text-[#8696a0]">Select a friend to print their receipt</p>
                    </motion.div>
                ) : (
                    <motion.div 
                        key="receipt"
                        initial={{ y: 50, opacity: 0 }}
                        animate={{ y: 0, opacity: 1 }}
                        className="bg-white text-black p-8 w-full max-w-sm rounded-[2px] shadow-[0_0_25px_rgba(255,255,255,0.1)] relative font-mono uppercase text-xs"
                        style={{ fontFamily: "'Courier New', Courier, monospace" }}
                    >
                        {/* Receipt Jagged Edge Top/Bottom */}
                        <div className="absolute top-0 left-0 w-full h-2 bg-black" style={{ clipPath: 'polygon(0% 0%, 5% 100%, 10% 0%, 15% 100%, 20% 0%, 25% 100%, 30% 0%, 35% 100%, 40% 0%, 45% 100%, 50% 0%, 55% 100%, 60% 0%, 65% 100%, 70% 0%, 75% 100%, 80% 0%, 85% 100%, 90% 0%, 95% 100%, 100% 0%)' }} />
                        <div className="absolute bottom-0 left-0 w-full h-2 bg-black" style={{ clipPath: 'polygon(0% 100%, 5% 0%, 10% 100%, 15% 0%, 20% 100%, 25% 0%, 30% 100%, 35% 0%, 40% 100%, 45% 0%, 50% 100%, 55% 0%, 60% 100%, 65% 0%, 70% 100%, 75% 0%, 80% 100%, 85% 0%, 90% 100%, 95% 0%, 100% 100%)' }} />

                        {/* Top Boilerplate */}
                        <div className="text-center mb-6">
                            <h1 className="text-2xl font-black mb-1 tracking-tighter">WHATIS PHARMACY</h1>
                            <p className="opacity-70">STORE #1337</p>
                            <p className="opacity-70">DATE: {getDate()} TIME: {getTime()}</p>
                            <div className="w-full border-t border-dashed border-black mt-4 mb-2"></div>
                            <p className="font-bold">&gt; PATIENT: {selectedUser.toUpperCase()}</p>
                            <div className="w-full border-t border-dashed border-black mt-2"></div>
                        </div>

                        {/* Items */}
                        <div className="space-y-4 mb-6">
                            <div className="flex justify-between">
                                <span>DOUBLE TEXTING MISTEMEANOR</span>
                                <span>${targetStats.doubleTexts * 5}.00</span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-[10px] ml-4">({targetStats.doubleTexts} in a row)</span>
                            </div>

                            <div className="flex justify-between">
                                <span>DRY TEXTING FINE ("K")</span>
                                <span>${targetStats.oneWordReplies}.00</span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-[10px] ml-4">({targetStats.oneWordReplies} offenses)</span>
                            </div>

                            <div className="flex justify-between">
                                <span>YAPPING TAX</span>
                                <span>${targetStats.maxWords * 2}.00</span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-[10px] ml-4">(Longest text: {targetStats.maxWords} words)</span>
                            </div>

                            <div className="flex justify-between text-red-600 font-bold">
                                <span>GHOSTING FELONY</span>
                                <span>${targetStats.leftOnRead * 100}.00</span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-[10px] ml-4">({targetStats.leftOnRead} people left on read)</span>
                            </div>
                        </div>

                        <div className="w-full border-t border-dashed border-black my-4"></div>

                        {/* Total */}
                        <div className="flex justify-between items-center text-lg font-black mb-1">
                            <span>TOTAL FINE</span>
                            <span>${(
                                targetStats.doubleTexts * 5 + 
                                targetStats.oneWordReplies + 
                                targetStats.maxWords * 2 + 
                                targetStats.leftOnRead * 100
                            ).toLocaleString()}.00</span>
                        </div>
                        <p className="text-center text-[10px] mb-8">DUE IMMEDIATELY.</p>

                        {/* Footer */}
                        <div className="text-center mt-6">
                            <p className="font-bold">HAVE YOU CHANGED?</p>
                            <p>PROBABLY NOT.</p>
                            <div className="mt-4 break-all overflow-hidden tracking-tighter opacity-70">
                                {barcode}
                                <br/>{barcode}
                            </div>
                        </div>

                        {/* Fake Download Overlay (just for UX feel) */}
                        <div className="absolute -bottom-8 left-1/2 -translate-x-1/2 flex items-center gap-2">
                             <button className="bg-[#00a884] text-white p-3 rounded-full shadow-lg hover:scale-110 transition-transform">
                                <Download className="w-5 h-5" />
                             </button>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>

        </div>
      </motion.div>
    </div>
  );
}
