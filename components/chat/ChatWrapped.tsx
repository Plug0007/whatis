'use client';

import { useMemo, useState } from 'react';
import { useChatStore } from '@/lib/stores/useChatStore';
import { X, ChevronLeft, ChevronRight, Star, Sparkles, Heart, Zap, Moon, TrendingUp } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export default function ChatWrapped() {
  const isOpen = useChatStore(s => s.isWrappedOpen);
  const setOpen = useChatStore(s => s.setWrappedOpen);
  const activeChatId = useChatStore(s => s.activeChatId);
  const session = useChatStore(s => activeChatId ? s.chats[activeChatId] : null);
  const [slide, setSlide] = useState(0);

  const stats = useMemo(() => {
    if (!session) return null;
    const msgs = session.messages.filter(m => m.type !== 'system' && m.sender);

    // Total
    const total = msgs.length;

    // Top sender
    const senderCounts: Record<string, number> = {};
    msgs.forEach(m => { if (m.sender) senderCounts[m.sender] = (senderCounts[m.sender] || 0) + 1; });
    const topSender = Object.entries(senderCounts).sort((a, b) => b[1] - a[1])[0];

    // Top emoji
    const emojiCounts: Record<string, number> = {};
    msgs.forEach(m => {
      const emojis = m.message.match(/\p{Emoji_Presentation}/gu);
      if (emojis) emojis.forEach(e => emojiCounts[e] = (emojiCounts[e] || 0) + 1);
    });
    const topEmoji = Object.entries(emojiCounts).sort((a, b) => b[1] - a[1])[0];

    // Most active month
    const monthCounts: Record<string, number> = {};
    msgs.forEach(m => {
      const parts = (m.displayDate || '').split(' ');
      if (parts.length >= 3) {
        const key = `${parts[1]} ${parts[2]}`;
        monthCounts[key] = (monthCounts[key] || 0) + 1;
      }
    });
    const topMonth = Object.entries(monthCounts).sort((a, b) => b[1] - a[1])[0];

    // Total media
    const mediaCount = msgs.filter(m => m.type === 'media').length;

    // Midnight warriors
    const nightOwls: Record<string, number> = {};
    msgs.forEach(m => {
      const timePart = m.timestamp.split(',')[1]?.trim() || '';
      const match = timePart.match(/(\d+):(\d+)\s*(am|pm)?/i);
      if (match) {
        let hour = parseInt(match[1]);
        if (match[3]?.toLowerCase() === 'pm' && hour !== 12) hour += 12;
        if (match[3]?.toLowerCase() === 'am' && hour === 12) hour = 0;
        if ((hour >= 0 && hour < 4) && m.sender) {
          nightOwls[m.sender] = (nightOwls[m.sender] || 0) + 1;
        }
      }
    });
    const topNightOwl = Object.entries(nightOwls).sort((a, b) => b[1] - a[1])[0];

    // Dynamic Duo: Top 2 by mutual replies
    const interactionMap: Record<string, Record<string, number>> = {};
    for (let i = 1; i < msgs.length; i++) {
        const current = msgs[i].sender;
        const previous = msgs[i-1].sender;
        if (current && previous && current !== previous) {
            if (!interactionMap[current]) interactionMap[current] = {};
            interactionMap[current][previous] = (interactionMap[current][previous] || 0) + 1;
        }
    }
    let maxInteractions = 0;
    let duo = ['', ''];
    Object.entries(interactionMap).forEach(([p1, targets]) => {
        Object.entries(targets).forEach(([p2, count]) => {
            const mutualCount = count + (interactionMap[p2]?.[p1] || 0);
            if (mutualCount > maxInteractions) {
                maxInteractions = mutualCount;
                duo = [p1, p2];
            }
        });
    });

    return { total, topSender, topEmoji, topMonth, mediaCount, topNightOwl, duo, duoCount: maxInteractions };
  }, [session]);

  const slides = useMemo(() => {
    if (!stats || !session) return [];
    return [
      {
        id: 'intro',
        bg: 'from-[#00a884] to-[#005c4b]',
        emoji: '✨',
        title: 'Ready for your Wrapped?',
        subtitle: session.title,
        description: 'Take a cinematic trip down memory lane.',
        icon: Sparkles
      },
      {
        id: 'total',
        bg: 'from-[#53bdeb] to-[#1a6a8a]',
        emoji: '💬',
        title: stats.total.toLocaleString(),
        subtitle: 'Messages exchanged',
        description: `across ${session.participants.length} participants. That's a lot of typing!`,
        icon: TrendingUp
      },
      {
        id: 'top-sender',
        bg: 'from-[#ed64a6] to-[#97266d]',
        emoji: '👑',
        title: stats.topSender?.[0].split(' ')[0] || 'Unknown',
        subtitle: 'The Heavy Lifter',
        description: `sent ${stats.topSender?.[1].toLocaleString()} messages. Carry the team!`,
        icon: Zap
      },
      ...(stats.duoCount > 5 ? [{
          id: 'duo',
          bg: 'from-[#f56565] to-[#c53030]',
          emoji: '❤️',
          title: `${stats.duo[0].split(' ')[0]} & ${stats.duo[1].split(' ')[0]}`,
          subtitle: 'The Dynamic Duo',
          description: `exchanged ${stats.duoCount} replies. Soulmates? We think so.`,
          icon: Heart
      }] : []),
      {
        id: 'emoji',
        bg: 'from-[#9f7aea] to-[#553c9a]',
        emoji: stats.topEmoji?.[0] || '😊',
        title: stats.topEmoji?.[0] || '—',
        subtitle: 'Favorite Emoji',
        description: `Used ${stats.topEmoji?.[1]} times. We feel that too.`,
        icon: Sparkles,
        bigEmoji: true
      },
      ...(stats.topNightOwl ? [{
        id: 'night-owl',
        bg: 'from-[#4a5568] to-[#1a202c]',
        emoji: '🌙',
        title: stats.topNightOwl[0].split(' ')[0],
        subtitle: 'Midnight Warrior',
        description: `${stats.topNightOwl[1]} messages sent in the dead of night.`,
        icon: Moon
      }] : []),
      {
        id: 'outro',
        bg: 'from-[#68d391] to-[#276749]',
        emoji: '🎉',
        title: 'Share the Vibes',
        subtitle: 'Wrapped Complete!',
        description: `Chat history: ${session.messages[0]?.displayDate || 'long ago'} → Today.`,
        icon: Star
      }
    ];
  }, [stats, session]);

  if (!isOpen || !session || slides.length === 0) return null;

  const current = slides[slide];

  return (
    <div className="fixed inset-0 z-[500] flex items-center justify-center bg-black/80 backdrop-blur-md">
      <div className="relative w-[380px] h-[640px] rounded-[40px] overflow-hidden shadow-[0_0_80px_rgba(0,0,0,0.5)] select-none border border-white/10">
        
        {/* Cinematic Animated Background */}
        <div className={`absolute inset-0 bg-gradient-to-br ${current.bg} transition-all duration-700 ease-in-out`}>
            <motion.div 
               animate={{ scale: [1, 1.2, 1], opacity: [0.3, 0.5, 0.3] }}
               transition={{ duration: 8, repeat: Infinity }}
               className="absolute top-[-20%] left-[-20%] w-[140%] h-[140%] bg-[radial-gradient(circle_at_center,rgba(255,255,255,0.1)_0%,transparent_70%)]"
            />
        </div>

        {/* Top Progress System */}
        <div className="absolute top-6 left-6 right-6 flex gap-1.5 z-50">
          {slides.map((_, i) => (
            <div key={i} className="flex-1 h-[3px] rounded-full bg-white/20 overflow-hidden">
              <motion.div 
                initial={false}
                animate={{ width: i < slide ? '100%' : i === slide ? '100%' : '0%' }}
                transition={{ duration: i === slide ? 5 : 0.3, ease: 'linear' }}
                onAnimationComplete={() => {
                    if (i === slide && slide < slides.length - 1) setSlide(s => s + 1);
                }}
                className="h-full bg-white rounded-full" 
              />
            </div>
          ))}
        </div>

        {/* Close Interaction */}
        <button onClick={() => setOpen(false)} className="absolute top-10 right-6 z-50 p-2.5 text-white/60 hover:text-white transition-colors bg-white/5 rounded-full backdrop-blur-md border border-white/10">
          <X className="w-5 h-5" />
        </button>

        {/* Story Elements Container */}
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-10 z-10">
          <AnimatePresence mode="wait">
             <motion.div 
                key={current.id}
                initial={{ opacity: 0, scale: 0.8, y: 40 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 1.1, y: -40 }}
                transition={{ duration: 0.6, type: 'spring', damping: 20 }}
                className="flex flex-col items-center w-full"
             >
                {/* Floating Emoji */}
                <motion.div 
                    animate={{ y: [0, -15, 0], rotate: [0, 5, -5, 0] }}
                    transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
                    className="mb-8"
                >
                    <span className="text-[100px] leading-none drop-shadow-2xl filter saturate-[1.2]">{current.emoji}</span>
                </motion.div>

                {/* Typography Layer */}
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.2, duration: 0.5 }}
                >
                    <p className="text-white/60 text-xs font-bold uppercase tracking-[0.3em] mb-4">{current.subtitle}</p>
                    <h2 className="text-white text-5xl font-black leading-tight mb-6 tracking-tight drop-shadow-md">
                        {current.title}
                    </h2>
                    <p className="text-white/80 text-base font-medium leading-relaxed max-w-[280px] leading-relaxed italic">
                        "{current.description}"
                    </p>
                </motion.div>
             </motion.div>
          </AnimatePresence>
        </div>

        {/* Footer Branding */}
        <div className="absolute bottom-10 left-0 right-0 flex flex-col items-center gap-3 z-10">
           <motion.div 
             animate={{ opacity: [0.3, 0.8, 0.3], scale: [1, 1.1, 1] }} 
             transition={{ duration: 3, repeat: Infinity }}
             className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center border border-white/20"
           >
              <current.icon className="w-4 h-4 text-white" />
           </motion.div>
           <span className="text-white/30 text-[10px] font-bold tracking-[0.4em] uppercase">WhatIs 2024 Wrapped</span>
        </div>

        {/* Navigation Layers */}
        <div className="absolute inset-0 flex z-40">
           <button
             onClick={() => setSlide(s => Math.max(0, s - 1))}
             className="flex-1 cursor-pointer"
             aria-label="Previous Slide"
           />
           <button
             onClick={() => { if (slide < slides.length - 1) setSlide(s => s + 1); else setOpen(false); }}
             className="flex-[2] cursor-pointer"
             aria-label="Next Slide"
           />
        </div>

        {/* Navigation Indicators */}
        <div className="absolute inset-x-6 top-1/2 -translate-y-1/2 flex justify-between pointer-events-none opacity-30">
           <ChevronLeft className="w-8 h-8 text-white" />
           <ChevronRight className="w-8 h-8 text-white" />
        </div>

      </div>
    </div>
  );
}
