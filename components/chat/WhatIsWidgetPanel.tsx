'use client';

import { useChatStore } from '@/lib/stores/useChatStore';
import { useMemo, useState } from 'react';
import { Flame, HandCoins, Frown, Landmark, Gamepad2, SquareStack, ExternalLink, Music, CloudSun, BadgeAlert, ChevronDown, ChevronUp } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const SWEAR_WORDS = ['fuck', 'shit', 'bitch', 'asshole', 'damn', 'crap', 'hell', 'dick', 'piss'];
const NEGATIVE_REGEX = new RegExp(`\\b(${SWEAR_WORDS.join('|')})\\b`, 'gi');
const HAPPY_WORDS = ['haha', 'lol', 'love', 'amazing', 'awesome', 'great', 'omg', 'yay', 'woohoo', 'excited', 'happy', 'fun', 'best', 'fantastic', 'wonderful'];
const ANGRY_WORDS = ['wtf', 'hate', 'angry', 'frustrated', 'stupid', 'annoyed', 'seriously', 'ridiculous', 'terrible', 'worst'];
const SAD_WORDS = ['miss', 'sad', 'unfortunately', 'sorry', 'ugh', 'sigh', 'depressing', 'lonely', 'cry', 'tired'];

// ─────────────────────────────────────────
// Reusable Accordion Card
// ─────────────────────────────────────────
function AccordionCard({
  id,
  icon,
  title,
  subtitle,
  accentColor,
  bgFrom,
  openId,
  setOpenId,
  children,
}: {
  id: string;
  icon: React.ReactNode;
  title: string;
  subtitle?: string;
  accentColor: string;
  bgFrom: string;
  openId: string | null;
  setOpenId: (id: string | null) => void;
  children: React.ReactNode;
}) {
  const isOpen = openId === id;

  return (
    <motion.div
      layout
      className={`rounded-2xl border overflow-hidden shadow-lg transition-colors duration-300 ${isOpen ? 'border-white/20' : 'border-[#222d34] hover:border-white/10'}`}
      style={{ background: isOpen ? `linear-gradient(135deg, ${bgFrom}, #111b21 80%)` : '#111b21CC' }}
    >
      {/* Always-visible header — click to expand */}
      <button
        onClick={() => setOpenId(isOpen ? null : id)}
        className="w-full flex items-center justify-between p-4 gap-3 group"
      >
        <div className="flex items-center gap-3 min-w-0">
          <div className={`p-2.5 rounded-xl shrink-0 bg-white/5 group-hover:bg-white/10 transition-colors`}>
            {icon}
          </div>
          <div className="text-left min-w-0">
            <div className={`font-black text-base leading-tight ${accentColor} truncate`}>{title}</div>
            {subtitle && <div className="text-[10px] text-[#8696a0] font-bold uppercase tracking-widest mt-0.5 truncate">{subtitle}</div>}
          </div>
        </div>
        <div className={`shrink-0 transition-transform duration-300 ${isOpen ? 'rotate-180' : ''}`}>
          <ChevronDown className="w-4 h-4 text-[#8696a0]" />
        </div>
      </button>

      {/* Expandable content */}
      <AnimatePresence initial={false}>
        {isOpen && (
          <motion.div
            key="content"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25, ease: 'easeInOut' }}
            className="overflow-hidden"
          >
            <div className="px-4 pb-5 pt-1">
              {children}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

// ─────────────────────────────────────────
// Main Panel
// ─────────────────────────────────────────
export default function WhatIsWidgetPanel() {
  const activeChatId = useChatStore(s => s.activeChatId);
  const session = useChatStore(s => activeChatId ? s.chats[activeChatId] : null);
  const [openId, setOpenId] = useState<string | null>(null);

  const swearJarData = useMemo(() => {
    if (!session) return [];
    const counts: Record<string, number> = {};
    session.messages.forEach(m => {
      if (m.type === 'system' || !m.sender || !m.message) return;
      const sender = m.sender;
      if (!counts[sender]) counts[sender] = 0;
      const msg = m.message;
      const alphas = msg.replace(/[^a-zA-Z]/g, '');
      if (alphas.length > 10) {
        const uppers = alphas.replace(/[^A-Z]/g, '');
        if (uppers.length / alphas.length > 0.8) counts[sender] += 5;
      }
      const matches = msg.match(NEGATIVE_REGEX);
      if (matches) counts[sender] += matches.length;
    });
    return Object.entries(counts).map(([name, cost]) => ({ name, cost })).filter(x => x.cost > 0).sort((a, b) => b.cost - a.cost);
  }, [session]);

  const leftOnReadData = useMemo(() => {
    if (!session) return [];
    const crimes: { sender: string; message: string; hoursIgnored: number }[] = [];
    for (let i = 0; i < session.messages.length - 1; i++) {
      const cur = session.messages[i];
      const nxt = session.messages[i + 1];
      if (cur.type === 'system' || nxt.type === 'system' || !cur.sender || !nxt.sender) continue;
      if (cur.sender === nxt.sender) continue;
      try {
        const d1 = new Date(cur.timestamp.replace(/(\w+),\s*(\d+)\s+(\w+)\s+(\d+)/, '$3 $2 $4'));
        const d2 = new Date(nxt.timestamp.replace(/(\w+),\s*(\d+)\s+(\w+)\s+(\d+)/, '$3 $2 $4'));
        const h = (d2.getTime() - d1.getTime()) / 3600000;
        if (h >= 24 && cur.message && cur.message.length > 3)
          crimes.push({ sender: cur.sender, message: cur.message, hoursIgnored: Math.round(h) });
      } catch {}
    }
    return crimes.sort((a, b) => b.hoursIgnored - a.hoursIgnored).slice(0, 5);
  }, [session]);

  const debtData = useMemo(() => {
    if (!session) return [];
    const debters: { sender: string; message: string }[] = [];
    const re = /(owe you|pay you|venmo|zelle|cashapp|send you money|borrow|lend me)/i;
    session.messages.forEach(m => {
      if (m.type === 'system' || !m.sender || !m.message) return;
      if (re.test(m.message)) debters.push({ sender: m.sender, message: m.message });
    });
    return debters.reverse().slice(0, 6);
  }, [session]);

  const moodData = useMemo(() => {
    if (!session) return null;
    let happy = 0, angry = 0, sad = 0;
    session.messages.forEach(m => {
      if (!m.message) return;
      const lower = m.message.toLowerCase();
      HAPPY_WORDS.forEach(w => { if (lower.includes(w)) happy++; });
      ANGRY_WORDS.forEach(w => { if (lower.includes(w)) angry++; });
      SAD_WORDS.forEach(w => { if (lower.includes(w)) sad++; });
    });
    const total = happy + angry + sad || 1;
    if (angry / total > 0.35) return { icon: '⛈️', label: 'STORMY', desc: 'High pressure system detected. Somebody was very heated.', color: 'text-red-400', bgFrom: 'rgba(127,29,29,0.3)' };
    if (sad / total > 0.3) return { icon: '🌧️', label: 'RAINY', desc: 'Low vibes detected. Emotional precipitation likely.', color: 'text-blue-400', bgFrom: 'rgba(30,58,138,0.3)' };
    if (happy / total > 0.5) return { icon: '☀️', label: 'SUNNY', desc: 'Max serotonin. Genuinely wholesome energy.', color: 'text-yellow-400', bgFrom: 'rgba(120,53,15,0.3)' };
    return { icon: '⛅', label: 'PARTLY CLOUDY', desc: 'Mixed vibes. Standard group chat energy.', color: 'text-gray-300', bgFrom: 'rgba(30,31,34,0.3)' };
  }, [session]);

  const playlist = useMemo(() => {
    if (!session) return [];
    const links: { url: string; sender: string; platform: string }[] = [];
    const ytRe = /https?:\/\/(www\.)?(youtube\.com\/watch\?v=|youtu\.be\/)[\w\-]+/g;
    const spRe = /https?:\/\/open\.spotify\.com\/[\w\/]+/g;
    session.messages.forEach(m => {
      if (!m.message || !m.sender) return;
      (m.message.match(ytRe) || []).forEach(url => links.push({ url, sender: m.sender as string, platform: 'YouTube' }));
      (m.message.match(spRe) || []).forEach(url => links.push({ url, sender: m.sender as string, platform: 'Spotify' }));
    });
    return links.slice(0, 10);
  }, [session]);

  if (!session) return null;

  return (
    <div className="flex-1 overflow-y-auto custom-scrollbar p-3 sm:p-4 space-y-2">

      {/* GAME LAUNCHER GRID - always visible, no accordion */}
      <div className="grid grid-cols-3 gap-2 shrink-0 mb-3">
        <button onClick={() => useChatStore.getState().setTriviaGameOpen(true)}
          className="bg-gradient-to-b from-[#ed64a6]/20 to-[#9f7aea]/10 border border-[#ed64a6]/30 hover:border-[#ed64a6] rounded-2xl p-3 flex flex-col items-center gap-2 transition-all hover:scale-105 active:scale-95 group">
          <Gamepad2 className="w-5 h-5 sm:w-6 sm:h-6 text-[#ed64a6] group-hover:animate-bounce" />
          <span className="text-white font-black text-[9px] sm:text-[10px] uppercase tracking-wider text-center leading-tight">Who Said It?</span>
        </button>
        <button onClick={() => useChatStore.getState().setBingoOpen(true)}
          className="bg-gradient-to-b from-green-500/20 to-green-900/10 border border-green-500/30 hover:border-green-400 rounded-2xl p-3 flex flex-col items-center gap-2 transition-all hover:scale-105 active:scale-95 group">
          <SquareStack className="w-5 h-5 sm:w-6 sm:h-6 text-green-400 group-hover:animate-bounce" />
          <span className="text-white font-black text-[9px] sm:text-[10px] uppercase tracking-wider text-center leading-tight">Bingo Card</span>
        </button>
        <button onClick={() => useChatStore.getState().setSpellingBeeOpen(true)}
          className="bg-gradient-to-b from-yellow-500/20 to-yellow-900/10 border border-yellow-500/30 hover:border-yellow-400 rounded-2xl p-3 flex flex-col items-center gap-2 transition-all hover:scale-105 active:scale-95 group">
          <BadgeAlert className="w-5 h-5 sm:w-6 sm:h-6 text-yellow-400 group-hover:animate-bounce" />
          <span className="text-white font-black text-[9px] sm:text-[10px] uppercase tracking-wider text-center leading-tight">Spelling Bee</span>
        </button>
      </div>

      {/* ACCORDION CARDS — stacked, click title to expand */}

      {/* 🌦 Mood Weather */}
      {moodData && (
        <AccordionCard id="mood" icon={<CloudSun className={`w-5 h-5 ${moodData.color}`} />} title="Mood Weather" subtitle="Overall group vibes" accentColor={moodData.color} bgFrom={moodData.bgFrom} openId={openId} setOpenId={setOpenId}>
          <div className="flex items-center gap-4 mt-2">
            <span className="text-5xl">{moodData.icon}</span>
            <div>
              <div className={`font-black text-2xl ${moodData.color}`}>{moodData.label}</div>
              <p className="text-[#8696a0] text-xs mt-1 leading-relaxed">{moodData.desc}</p>
            </div>
          </div>
        </AccordionCard>
      )}

      {/* 🎵 Playlist */}
      <AccordionCard id="playlist" icon={<Music className="w-5 h-5 text-green-400" />} title="Shared Playlist" subtitle={`${playlist.length} links found`} accentColor="text-green-400" bgFrom="rgba(6,78,59,0.25)" openId={openId} setOpenId={setOpenId}>
        <div className="space-y-2 mt-2">
          {playlist.length === 0 ? (
            <p className="text-[#8696a0] text-sm italic">No music links yet. Tell your friends to be less boring.</p>
          ) : playlist.map((item, i) => (
            <a key={i} href={item.url} target="_blank" rel="noopener noreferrer"
              className="flex items-center justify-between bg-[#202c33]/60 p-3 rounded-xl hover:bg-[#202c33] group transition-colors">
              <div className="flex items-center gap-3 min-w-0">
                <span className="text-base shrink-0">{item.platform === 'Spotify' ? '🎧' : '🎬'}</span>
                <div className="min-w-0">
                  <span className={`text-[10px] font-bold uppercase px-1.5 py-0.5 rounded ${item.platform === 'Spotify' ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'}`}>{item.platform}</span>
                  <p className="text-[#8696a0] text-xs mt-0.5 truncate">by {item.sender.split(' ')[0]}</p>
                </div>
              </div>
              <ExternalLink className="w-4 h-4 text-[#8696a0] group-hover:text-green-400 transition-colors shrink-0 ml-2" />
            </a>
          ))}
        </div>
      </AccordionCard>

      {/* 💸 Swear Jar */}
      <AccordionCard id="swearjar" icon={<Flame className="w-5 h-5 text-[#f15c6d]" />} title="The Swear Jar" subtitle={`${swearJarData.reduce((s, x) => s + x.cost, 0)} total fine`} accentColor="text-[#f15c6d]" bgFrom="rgba(127,29,29,0.2)" openId={openId} setOpenId={setOpenId}>
        <div className="space-y-2 mt-2">
          {swearJarData.length === 0 ? (
            <p className="text-[#8696a0] text-sm italic">Perfectly innocent group chat? Impossible.</p>
          ) : swearJarData.slice(0, 6).map((data, i) => (
            <div key={data.name} className="flex items-center justify-between bg-[#202c33]/60 px-3 py-2.5 rounded-xl">
              <div className="flex items-center gap-3">
                <span className="font-mono text-[#8696a0] text-sm font-bold">#{i + 1}</span>
                <span className="text-[#e9edef] font-medium text-sm">{data.name.split(' ')[0]}</span>
              </div>
              <span className="text-[#f15c6d] font-black font-mono text-sm">${data.cost.toLocaleString()}</span>
            </div>
          ))}
        </div>
      </AccordionCard>

      {/* 🦗 Left on Read */}
      <AccordionCard id="leftonread" icon={<Frown className="w-5 h-5 text-[#8696a0]" />} title="Left On Read" subtitle={`${leftOnReadData.length} hall of shame entries`} accentColor="text-[#e9edef]" bgFrom="rgba(30,31,34,0.3)" openId={openId} setOpenId={setOpenId}>
        <div className="space-y-3 mt-2">
          {leftOnReadData.length === 0 ? (
            <p className="text-[#8696a0] text-sm italic">Everyone replies fast! No crickets here.</p>
          ) : leftOnReadData.map((crime, i) => (
            <div key={i} className="flex flex-col bg-[#202c33]/60 p-3 rounded-xl">
              <div className="flex justify-between items-start mb-2 gap-2 flex-wrap">
                <span className="text-[#e9edef] font-bold text-sm">{crime.sender.split(' ')[0]}</span>
                <span className="text-[#8696a0] text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#182229] border border-[#222d34] whitespace-nowrap">
                  🦗 {crime.hoursIgnored}h ignored
                </span>
              </div>
              <p className="text-[#8696a0] text-xs italic border-l-2 border-[#8696a0]/30 pl-3">
                "{crime.message.length > 55 ? crime.message.slice(0, 55) + '…' : crime.message}"
              </p>
            </div>
          ))}
        </div>
      </AccordionCard>

      {/* 💣 Debt Ledger */}
      <AccordionCard id="debt" icon={<Landmark className="w-5 h-5 text-green-500" />} title="The Debt Ledger" subtitle={`${debtData.length} unpaid promises`} accentColor="text-green-500" bgFrom="rgba(6,78,59,0.2)" openId={openId} setOpenId={setOpenId}>
        <div className="space-y-3 mt-2">
          {debtData.length === 0 ? (
            <p className="text-[#8696a0] text-sm italic">Everyone paid up! Suspiciously clean.</p>
          ) : debtData.map((d, i) => (
            <div key={i} className="bg-[#202c33]/60 p-3 rounded-xl border-l-4 border-l-green-500/40">
              <span className="text-white font-bold text-sm block mb-1">{d.sender.split(' ')[0]} owes someone</span>
              <p className="text-[#8696a0] text-xs italic leading-relaxed">"{d.message.length > 80 ? d.message.slice(0, 80) + '…' : d.message}"</p>
            </div>
          ))}
        </div>
      </AccordionCard>

    </div>
  );
}
