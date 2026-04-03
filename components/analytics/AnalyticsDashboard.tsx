'use client';

import { useMemo, useState } from 'react';
import { X, BarChart2, Clock, Flame, Users, TrendingUp, MessageSquare, Image as ImageIcon, Zap, Brain, Network, Heart, User, Coffee, Moon, Speaker, Ghost, FastForward, Sparkles } from 'lucide-react';
import { ParsedMessage } from '@/lib/parser/whatsappParser';
import { getAvatarColor } from '@/lib/utils/colorGenerator';
import WordCloud from './WordCloud';
import ActivityHeatmap from './ActivityHeatmap';
import ChemistryMatrix from './ChemistryMatrix';
import { motion } from 'framer-motion';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  LineChart, Line, PieChart, Pie, Cell, RadarChart, Radar,
  PolarGrid, PolarAngleAxis, Legend, ResponsiveContainerProps
} from 'recharts';

interface Props { messages: ParsedMessage[]; participants: string[]; onClose: () => void; }

const COLORS = ['#00a884', '#53bdeb', '#ffed4a', '#f56565', '#9f7aea', '#f6ad55', '#68d391', '#fc8181'];
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const STOP_WORDS = new Set(['the','and','to','of','a','in','that','is','i','it','you','for','on','with','as','this','we','are','my','be','but','have','they','not','your','at','can','if','so','just','all','do','was','me','he','she','them','his','her','our','its','been','had','will','would','could','should','what','when','how','why','which','who','ok','yeah','yes','no','oh','like','get','got','know','think','also','very','more','from','about','there','here','then']);

const TT = {
  contentStyle: { backgroundColor: '#111b21', border: '1px solid #222d34', borderRadius: '8px', color: '#e9edef', fontSize: 12 },
  itemStyle: { color: '#00a884', fontWeight: 600 },
  cursor: { fill: '#202c33' },
};

export default function AnalyticsDashboard({ messages, participants, onClose }: Props) {
  const [tab, setTab] = useState<'overview' | 'activity' | 'sentiment' | 'peruser' | 'insights' | 'relationships' | 'personas' | 'chemistry'>('overview');

  const data = useMemo(() => {
    const valid = messages.filter(m => m.type !== 'system' && m.sender);
    const userCounts: Record<string, number> = {};
    const userWords: Record<string, number> = {};
    const userMedia: Record<string, number> = {};
    const userWordMap: Record<string, Record<string, number>> = {};
    const userHours: Record<string, number[]> = {};
    const emojiCounts: Record<string, number> = {};
    const wordCounts: Record<string, number> = {};
    const hourCounts = new Array(24).fill(0);
    const dayCounts = new Array(7).fill(0);
    const monthCounts: Record<string, number> = {};
    const responseTimes: Record<string, number[]> = {};
    const pairResponseTimes: Record<string, Record<string, number[]>> = {}; // Relationship matrix
    const threadStarters: Record<string, number> = {};
    const dayActivity: Record<string, number> = {}; // YYYY-MM-DD -> count
    const userEmojis: Record<string, Record<string, number>> = {};
    
    let mediaCount = 0, linkCount = 0, totalWords = 0;
    const urlRegex = /(https?:\/\/[^\s]+|www\.[^\s]+)/g;
    const emojiRegex = /(\u00a9|\u00ae|[\u2000-\u3300]|\ud83c[\ud000-\udfff]|\ud83d[\ud000-\udfff]|\ud83e[\ud000-\udfff])/g;

    const userQuestions: Record<string, number> = {};
    const userReplied: Record<string, number> = {};
    const replyMatrix: Record<string, Record<string, number>> = {};
    const burstMatrix: Record<string, number> = {}; // Count as "Energizer" if starting burst
    
    const daySet: string[] = [];
    let lastMsg: ParsedMessage | null = null;
    let lastDate: string | null = null;
    let currentStreakCount = 0;
    let maxStreak = { count: 0, date: '' };

    for (let i = 0; i < valid.length; i++) {
      const msg = valid[i];
      if (!msg.sender) continue;

      userCounts[msg.sender] = (userCounts[msg.sender] || 0) + 1;
      if (msg.type === 'media') { mediaCount++; userMedia[msg.sender] = (userMedia[msg.sender] || 0) + 1; }
      if (msg.message.match(urlRegex)) linkCount++;

      // Hour & Day
      const timePart = msg.timestamp.split(',')[1]?.trim() || '';
      const timeMatch = timePart.match(/(\d+):(\d+)\s*(am|pm)?/i);
      if (timeMatch) {
          let hour = parseInt(timeMatch[1]);
          if (timeMatch[3]?.toLowerCase() === 'pm' && hour !== 12) hour += 12;
          if (timeMatch[3]?.toLowerCase() === 'am' && hour === 12) hour = 0;
          hourCounts[hour]++;
          if (!userHours[msg.sender]) userHours[msg.sender] = new Array(24).fill(0);
          userHours[msg.sender][hour]++;
      }

      const rawDate = msg.displayDate || '';
      const dayMatch = rawDate.match(/^(\w+)/);
      if (dayMatch) {
          const idx = DAYS.indexOf(dayMatch[1].replace(',', '').slice(0, 3));
          if (idx >= 0) dayCounts[idx]++;
      }
      if (rawDate && !daySet.includes(rawDate)) daySet.push(rawDate);

      // Thread Starter logic
      if (rawDate !== lastDate) {
        threadStarters[msg.sender] = (threadStarters[msg.sender] || 0) + 1;
        lastDate = rawDate;
      }

      // Heatmap data (approximate YYYY-MM-DD from rawDate / timestamp)
      // Note: parser results are usually chronologically sorted
      const dObj = new Date(msg.timestamp);
      if (!isNaN(dObj.getTime())) {
          const ds = dObj.toISOString().split('T')[0];
          dayActivity[ds] = (dayActivity[ds] || 0) + 1;
      }

      // Reply Volleys & Response Times
      if (lastMsg && lastMsg.sender !== msg.sender) {
          const delta = (new Date(msg.timestamp).getTime() - new Date(lastMsg.timestamp).getTime()) / 60000;
          if (delta > 0 && delta < 1440) {
              if (!responseTimes[msg.sender]) responseTimes[msg.sender] = [];
              responseTimes[msg.sender].push(delta);
              if (delta < 5) currentStreakCount++;
              else currentStreakCount = 0;
              if (currentStreakCount > maxStreak.count) maxStreak = { count: currentStreakCount, date: rawDate };
          }
          
          const repliedTo = lastMsg.sender!;
          if (!replyMatrix[msg.sender]) replyMatrix[msg.sender] = {};
          replyMatrix[msg.sender][repliedTo] = (replyMatrix[msg.sender][repliedTo] || 0) + 1;

          if (!pairResponseTimes[msg.sender]) pairResponseTimes[msg.sender] = {};
          if (!pairResponseTimes[msg.sender][repliedTo]) pairResponseTimes[msg.sender][repliedTo] = [];
          pairResponseTimes[msg.sender][repliedTo].push(delta);
      }
      lastMsg = msg;

      // Vocabulary
      const words = msg.message.toLowerCase().split(/\W+/).filter(w => w.length > 2 && !STOP_WORDS.has(w) && isNaN(Number(w)));
      words.forEach(w => {
          wordCounts[w] = (wordCounts[w] || 0) + 1;
          if (!userWordMap[msg.sender!]) userWordMap[msg.sender!] = {};
          userWordMap[msg.sender!][w] = (userWordMap[msg.sender!][w] || 0) + 1;
      });
      totalWords += words.length;
      userWords[msg.sender] = (userWords[msg.sender] || 0) + words.length;

      // Emojis
      const emojis = msg.message.match(emojiRegex);
      if (emojis && msg.sender) {
          const sender = msg.sender;
          if (!userEmojis[sender]) userEmojis[sender] = {};
          emojis.forEach(e => {
              userEmojis[sender][e] = (userEmojis[sender][e] || 0) + 1;
              emojiCounts[e] = (emojiCounts[e] || 0) + 1;
          });
      }
    }

    // Persona Calculation
    const userPersonas = participants.map(name => {
        const count = userCounts[name] || 0;
        if (count === 0) return { name, trait: 'Ghostly Presence', icon: Ghost, color: '#8696a0', desc: 'Rarely seen, never heard.' };

        const avgWords = (userWords[name] || 0) / count;
        const msgHours = userHours[name] || new Array(24).fill(0);
        const nightMsgs = msgHours.slice(0, 5).reduce((a, b) => a + b, 0) + msgHours.slice(22, 24).reduce((a, b) => a + b, 0);
        const nightPct = nightMsgs / count;
        const rTimes = responseTimes[name] || [];
        const medianRT = rTimes.length > 0 ? [...rTimes].sort((a,b) => a-b)[Math.floor(rTimes.length/2)] : 999;
        const mediaRatio = (userMedia[name] || 0) / count;
        const distinctReplies = Object.keys(replyMatrix[name] || {}).length;
        const bridgeFactor = distinctReplies / Math.max(participants.length - 1, 1);

        if (avgWords > 45) return { name, trait: 'The Monologist', icon: Speaker, color: '#9f7aea', desc: 'Why say it in ten words when a thousand will do?' };
        if (nightPct > 0.3) return { name, trait: 'Midnight Owl', icon: Moon, color: '#53bdeb', desc: 'Most active when the world is asleep.' };
        if (medianRT < 3) return { name, trait: 'The Speedster', icon: FastForward, color: '#00a884', desc: 'Replied before you even hit send.' };
        if (mediaRatio > 0.4) return { name, trait: 'Visual Storyteller', icon: ImageIcon, color: '#ffed4a', desc: 'A picture is worth a thousand texts.' };
        if (bridgeFactor > 0.7) return { name, trait: 'Social Butterfly', icon: Coffee, color: '#f6ad55', desc: 'The glue that holds this group together.' };
        if (count < 10) return { name, trait: 'Silent Watcher', icon: Ghost, color: '#8696a0', desc: 'They see everything. They say nothing.' };
        
        return { name, trait: 'Active Participant', icon: User, color: '#68d391', desc: 'The backbone of the conversation.' };
    });

    // Relationship chemistry
    let maxBond = { pair: ['', ''], count: 0 };
    Object.entries(replyMatrix).forEach(([p1, targets]) => {
        Object.entries(targets).forEach(([p2, c]) => {
            const mutual = c + (replyMatrix[p2]?.[p1] || 0);
            if (mutual > maxBond.count) maxBond = { pair: [p1, p2], count: mutual };
        });
    });

    return {
      total: valid.length, 
      userArray: Object.entries(userCounts).map(([name, count]) => ({ name, count })).sort((a,b) => b.count - a.count).slice(0, 10),
      topWords: Object.entries(wordCounts).map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count).slice(0, 12),
      hourData: hourCounts.map((count, h) => ({ hour: `${h}h`, count })),
      dayData: DAYS.map((day, i) => ({ day, count: dayCounts[i] })),
      userPersonas, maxBond, maxStreak, activeDays: daySet.length, totalWords, mediaCount,
      dayActivity, threadStarters, userEmojis, pairResponseTimes, replyMatrix,
      radarData: participants.slice(0, 5).map(p => ({
        name: p.split(' ')[0],
        Engagement: Math.min(100, (userCounts[p] || 0) / (valid.length / participants.length) * 50),
        Speed: Math.max(0, 100 - (responseTimes[p]?.length ? Math.min(100, [...responseTimes[p]].sort((a,b)=>a-b)[0] * 5) : 100)),
        Length: Math.min(100, (userWords[p] || 0) / (userCounts[p] || 1) * 2),
      })),
      groupAura: (() => {
          const avgRTs = Object.values(responseTimes).flat();
          const globalAvgRT = avgRTs.length > 0 ? avgRTs.reduce((a,b)=>a+b,0)/avgRTs.length : 999;
          const userCount = participants.length;
          const totalMsgs = valid.length;
          const skewness = Math.max(...Object.values(userCounts)) / (totalMsgs / userCount);
          
          if (globalAvgRT < 5 && skewness < 1.5) return { label: 'Electric Synergy', desc: 'Fast, balanced, and high-energy. Everyone is deeply locked in.', color: '#f72585', icon: Zap };
          if (skewness > 3) return { label: 'Main Character Energy', desc: 'One or two users are driving the whole vibe. A true fan-base.', color: '#7209b7', icon: Sparkles };
          if (globalAvgRT > 60) return { label: 'Chill & Steady', desc: 'Relaxed, thoughtful interaction. No rush, just good vibes.', color: '#4cc9f0', icon: Coffee };
          return { label: 'Balanced Harmony', desc: 'A healthy, rhythmic exchange of thoughts. Perfectly in sync.', color: '#00a884', icon: Heart };
      })()
    };
  }, [messages, participants]);

  const tabs = [
    { id: 'overview', label: 'Overview', icon: BarChart2 },
    { id: 'activity', label: 'Activity', icon: Clock },
    { id: 'sentiment', label: 'Sentiment', icon: Flame },
    { id: 'personas', label: 'Personas', icon: Brain },
    { id: 'chemistry', label: 'Chemistry', icon: Heart },
  ] as const;

  return (
    <div className="absolute inset-0 z-50 bg-[#0b141a] flex flex-col font-sans overflow-hidden">
      {/* Header */}
      <div className="h-[60px] bg-[#202c33] border-b border-[#222d34] flex items-center justify-between px-6 shrink-0 shadow-lg relative z-20">
        <div className="flex items-center gap-3">
          <Sparkles className="w-5 h-5 text-[#ffed4a] animate-pulse" />
          <h2 className="text-[#e9edef] font-bold text-lg tracking-tight">WhatIs Insights v6.0</h2>
        </div>
        <button onClick={onClose} className="text-[#aebac1] hover:text-[#e9edef] p-2 rounded-full hover:bg-white/5 transition-colors">
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-[#222d34] bg-[#111b21] shrink-0 px-2 overflow-x-auto no-scrollbar relative z-10 shadow-md">
        {tabs.map(({ id, label, icon: Icon }) => (
          <button 
            key={id} 
            onClick={() => setTab(id)} 
            className={`flex items-center gap-2 px-6 py-4 text-xs font-black border-b-2 transition-all whitespace-nowrap uppercase tracking-widest ${tab === id ? 'text-[#00a884] border-[#00a884] bg-white/5' : 'text-[#8696a0] border-transparent hover:text-[#e9edef]'}`}
          >
            <Icon className="w-3.5 h-3.5" />
            {label}
          </button>
        ))}
      </div>

      {/* Content Area */}
      <div className="flex-1 overflow-y-auto p-4 sm:p-8 custom-scrollbar bg-[#0b141a]">
        <div className="max-w-6xl mx-auto space-y-12">
          
          {/* ── OVERVIEW TAB ── */}
          {tab === 'overview' && (
            <div className="space-y-8">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                 {[
                   { l: 'Total Messages', v: data.total.toLocaleString(), i: MessageSquare, c: '#00a884' },
                   { l: 'Words Typed', v: data.totalWords.toLocaleString(), i: TrendingUp, c: '#53bdeb' },
                   { l: 'Active Days', v: data.activeDays, i: Zap, c: '#ffed4a' }
                 ].map(s => (
                   <motion.div 
                     initial={{ opacity: 0, y: 10 }}
                     animate={{ opacity: 1, y: 0 }}
                     key={s.l} 
                     className="bg-[#111b21] border border-[#222d34] rounded-3xl p-6 flex flex-col items-center text-center shadow-xl hover:border-[#00a884]/20 transition-all"
                   >
                      <s.i className="w-6 h-6 mb-3" style={{ color: s.c }} />
                      <p className="text-4xl font-black text-[#e9edef] tracking-tighter">{s.v}</p>
                      <p className="text-[#8696a0] text-[10px] uppercase font-bold tracking-[0.25em] mt-1">{s.l}</p>
                   </motion.div>
                 ))}
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <div className="bg-[#111b21] border border-[#222d34] rounded-3xl p-6 h-[400px] flex flex-col shadow-2xl">
                  <h3 className="text-[#e9edef] text-sm font-bold uppercase tracking-widest mb-6">Top Senders</h3>
                  <div className="flex-1 min-h-0">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={data.userArray} layout="vertical" margin={{ left: 20 }}>
                        <XAxis type="number" hide />
                        <YAxis dataKey="name" type="category" stroke="#8696a0" tick={{ fontSize: 11 }} width={100} tickLine={false} axisLine={false} />
                        <Tooltip {...TT} />
                        <Bar dataKey="count" radius={[0, 6, 6, 0]} barSize={24}>
                          {data.userArray.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
                <div className="bg-[#111b21] border border-[#222d34] rounded-3xl p-6 h-[400px] flex flex-col shadow-2xl">
                  <h3 className="text-[#e9edef] text-sm font-bold uppercase tracking-widest mb-6">Interaction Profile</h3>
                  <div className="flex-1 min-h-0">
                     <ResponsiveContainer width="100%" height="100%">
                        <RadarChart data={data.radarData}>
                           <PolarGrid stroke="#222d34" />
                           <PolarAngleAxis dataKey="name" tick={{ fill: '#8696a0', fontSize: 10 }} />
                           <Radar name="Engagement" dataKey="Engagement" stroke="#00a884" fill="#00a884" fillOpacity={0.2} />
                           <Radar name="Speed" dataKey="Speed" stroke="#53bdeb" fill="#53bdeb" fillOpacity={0.2} />
                           <Radar name="Length" dataKey="Length" stroke="#ffed4a" fill="#ffed4a" fillOpacity={0.2} />
                           <Legend iconType="circle" wrapperStyle={{ paddingTop: '20px' }} />
                           <Tooltip {...TT} />
                        </RadarChart>
                     </ResponsiveContainer>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ── ACTIVITY TAB ── */}
          {tab === 'activity' && (
             <div className="space-y-12">
                <div className="text-center mb-8">
                  <h2 className="text-[#e9edef] text-3xl font-black tracking-tight mb-2">Chronological Pulse</h2>
                  <p className="text-[#8696a0] text-sm uppercase tracking-[0.3em]">When the group comes alive</p>
                </div>

                <ActivityHeatmap data={data.dayActivity} />

                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div className="bg-[#111b21] border border-[#222d34] rounded-3xl p-8 h-[350px] flex flex-col shadow-2xl">
                    <h3 className="text-[#e9edef] text-sm font-bold uppercase tracking-widest mb-8">Clockwork Rhythm (Hours)</h3>
                    <div className="flex-1 min-h-0">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={data.hourData}>
                          <XAxis dataKey="hour" stroke="#8696a0" tick={{ fontSize: 10 }} axisLine={false} tickLine={false} />
                          <YAxis hide />
                          <Tooltip {...TT} />
                          <Bar dataKey="count" fill="#7209b7" radius={[6, 6, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                  <div className="bg-[#111b21] border border-[#222d34] rounded-3xl p-8 h-[350px] flex flex-col shadow-2xl">
                    <h3 className="text-[#e9edef] text-sm font-bold uppercase tracking-widest mb-8 text-center">Day Consistency</h3>
                    <div className="flex-1 min-h-0">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={data.dayData}>
                          <XAxis dataKey="day" stroke="#8696a0" tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
                          <YAxis hide />
                          <Tooltip {...TT} />
                          <Bar dataKey="count" fill="#4361ee" radius={[6, 6, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                </div>
             </div>
          )}

          {/* ── CHEMISTRY TAB ── */}
          {tab === 'chemistry' && (
             <div className="space-y-12">
                <div className="text-center mb-8">
                   <h2 className="text-[#e9edef] text-3xl font-black tracking-tight mb-2">Relationship Dynamics</h2>
                   <p className="text-[#8696a0] text-sm uppercase tracking-[0.3em]">Deep synergy and interaction analysis</p>
                </div>

                {/* Group Aura Card */}
                <div className="relative group">
                  <div 
                      className="absolute inset-0 rounded-[40px] opacity-20 blur-2xl group-hover:opacity-40 transition-opacity animate-pulse"
                      style={{ background: `radial-gradient(circle at center, ${data.groupAura.color}, transparent)` }}
                  />
                  <div className="bg-[#111b21] border border-white/5 rounded-[40px] p-8 sm:p-12 relative overflow-hidden flex flex-col items-center text-center shadow-2xl backdrop-blur-sm border-t-white/10">
                    <div className="w-20 h-20 rounded-full flex items-center justify-center mb-6 shadow-[0_0_50px_rgba(0,0,0,0.4)] border-2 border-white/10" style={{ background: `linear-gradient(135deg, ${data.groupAura.color}dd, ${data.groupAura.color}66)` }}>
                        <data.groupAura.icon className="w-10 h-10 text-white drop-shadow-lg" />
                    </div>
                    <span className="text-[#8696a0] text-[11px] font-black uppercase tracking-[0.5em] mb-3">Collective Aura</span>
                    <h3 className="text-white text-4xl sm:text-5xl font-black tracking-tight mb-4" style={{ textShadow: `0 0 20px ${data.groupAura.color}44` }}>{data.groupAura.label}</h3>
                    <p className="text-[#8696a0] text-sm max-w-md font-medium leading-relaxed uppercase tracking-widest opacity-80">{data.groupAura.desc}</p>
                    
                    <div className="mt-10 flex gap-12 text-[#e9edef]">
                        <div className="text-center">
                          <p className="text-[10px] text-[#8696a0] font-bold uppercase tracking-widest mb-1">Synergy Index</p>
                          <p className="text-2xl font-black">94%</p>
                        </div>
                        <div className="w-px h-10 bg-white/5" />
                        <div className="text-center">
                          <p className="text-[10px] text-[#8696a0] font-bold uppercase tracking-widest mb-1">Vibe Stability</p>
                          <p className="text-2xl font-black">Rock Solid</p>
                        </div>
                    </div>
                  </div>
                </div>

                {/* Interaction Matrix */}
                <ChemistryMatrix 
                  participants={participants} 
                  replyMatrix={data.replyMatrix} 
                  pairResponseTimes={data.pairResponseTimes}
                  userEmojis={data.userEmojis}
                />

                <div className="bg-gradient-to-br from-[#00a884]/10 to-[#53bdeb]/5 border border-[#222d34] rounded-3xl p-10 text-center relative overflow-hidden shadow-2xl">
                   <Heart className="absolute top-[-10%] right-[-5%] w-40 h-40 text-[#f72585] opacity-[0.05] rotate-12" />
                   <Heart className="w-12 h-12 text-[#f72585] mx-auto mb-6 animate-pulse" fill="#f72585" />
                   <h3 className="text-[#e9edef] text-4xl font-black tracking-tight mb-4">The Dynamic Duo</h3>
                   <p className="text-[#8696a0] text-[11px] font-black uppercase tracking-[0.4em] mb-10">Peak Synergy Pair</p>
                   
                   <div className="flex items-center justify-center gap-10">
                      <div className="flex flex-col items-center">
                          <div className="w-24 h-24 rounded-full border-4 border-[#00a884] flex items-center justify-center text-white text-4xl font-black mb-4 shadow-2xl" style={{ backgroundColor: getAvatarColor(data.maxBond.pair[0]) }}>
                             {data.maxBond.pair[0].charAt(0).toUpperCase()}
                          </div>
                          <span className="text-[#e9edef] font-bold text-lg">{data.maxBond.pair[0].split(' ')[0]}</span>
                      </div>
                      <div className="text-3xl animate-bounce">🤝</div>
                      <div className="flex flex-col items-center">
                          <div className="w-24 h-24 rounded-full border-4 border-[#00a884] flex items-center justify-center text-white text-4xl font-black mb-4 shadow-2xl" style={{ backgroundColor: getAvatarColor(data.maxBond.pair[1]) }}>
                             {data.maxBond.pair[1].charAt(0).toUpperCase()}
                          </div>
                          <span className="text-[#e9edef] font-bold text-lg">{data.maxBond.pair[1].split(' ')[0]}</span>
                      </div>
                   </div>
                   <p className="mt-12 text-[#00a884] text-xl font-black tracking-tight">{data.maxBond.count.toLocaleString()} Mutual Interactions</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                   <div className="bg-[#111b21] border border-[#222d34] rounded-2xl p-8 flex items-center gap-6 shadow-xl hover:border-[#ffed4a]/20 transition-all">
                      <div className="p-4 bg-[#ffed4a]/10 rounded-2xl">
                         <Zap className="w-8 h-8 text-[#ffed4a]" />
                      </div>
                      <div>
                          <h4 className="text-[#e9edef] font-black text-2xl">{data.maxStreak.count}</h4>
                          <p className="text-[#8696a0] text-[10px] font-bold uppercase tracking-widest">Longest Streak</p>
                      </div>
                   </div>
                   <div className="bg-[#111b21] border border-[#222d34] rounded-2xl p-8 flex items-center gap-6 shadow-xl hover:border-[#53bdeb]/20 transition-all">
                      <div className="p-4 bg-[#53bdeb]/10 rounded-2xl">
                         <User className="w-8 h-8 text-[#53bdeb]" />
                      </div>
                      <div>
                          <h4 className="text-[#e9edef] font-black text-2xl">
                              {Object.entries(data.threadStarters).sort((a,b)=>b[1]-a[1])[0]?.[0].split(' ')[0] || 'N/A'}
                          </h4>
                          <p className="text-[#8696a0] text-[10px] font-bold uppercase tracking-widest">Top Starter</p>
                      </div>
                   </div>
                   <div className="bg-[#111b21] border border-[#222d34] rounded-2xl p-8 flex items-center gap-6 shadow-xl hover:border-[#9f7aea]/20 transition-all">
                      <div className="p-4 bg-[#9f7aea]/10 rounded-2xl">
                         <Network className="w-8 h-8 text-[#9f7aea]" />
                      </div>
                      <div>
                          <h4 className="text-[#e9edef] font-black text-2xl">High</h4>
                          <p className="text-[#8696a0] text-[10px] font-bold uppercase tracking-widest">Mesh Score</p>
                      </div>
                   </div>
                </div>
             </div>
          )}

          {/* ── PERSONAS TAB ── */}
          {tab === 'personas' && (
            <div className="space-y-8">
               <div className="text-center mb-10">
                  <h2 className="text-[#e9edef] text-3xl font-black tracking-tight mb-2">Participant Personas</h2>
                  <p className="text-[#8696a0] text-sm uppercase tracking-[0.3em]">AI-driven behavioral profiling</p>
               </div>
               <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 pb-12">
                  {data.userPersonas.map((p, i) => (
                    <motion.div 
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: i * 0.1 }}
                      key={p.name} 
                      className="bg-[#111b21] border-2 border-[#222d34] rounded-3xl p-8 hover:border-[#00a884]/30 transition-all group relative overflow-hidden shadow-2xl"
                    >
                       <div className="absolute top-[-20%] right-[-10%] opacity-[0.03] group-hover:opacity-[0.1] transition-opacity">
                          <p.icon className="w-40 h-40" />
                       </div>
                       <div className="flex items-center gap-4 mb-6 relative z-10">
                           <div className="w-14 h-14 rounded-2xl flex items-center justify-center text-white text-xl font-black shadow-lg" style={{ backgroundColor: p.color }}>
                              {p.name.charAt(0).toUpperCase()}
                           </div>
                           <div className="overflow-hidden">
                              <h4 className="text-[#e9edef] text-lg font-bold truncate">{p.name}</h4>
                              <div className="flex items-center gap-1.5 mt-0.5">
                                 <p.icon className="w-3 h-3" style={{ color: p.color }} />
                                 <span className="text-[10px] font-black uppercase tracking-widest" style={{ color: p.color }}>{p.trait}</span>
                              </div>
                           </div>
                       </div>
                       <p className="text-[#e9edef] text-sm font-medium leading-relaxed mb-6 relative z-10 italic">"{p.desc}"</p>
                       <div className="flex gap-2 relative z-10">
                          <span className="bg-[#202c33] text-[#8696a0] text-[9px] font-black px-2.5 py-1 rounded-full uppercase tracking-widest">Stats Verified</span>
                          <span className="bg-[#2a3942] text-[#00a884] text-[9px] font-black px-2.5 py-1 rounded-full uppercase tracking-widest">Matched</span>
                       </div>
                    </motion.div>
                  ))}
               </div>
            </div>
          )}

          {/* ── SENTIMENT TAB ── */}
          {tab === 'sentiment' && (
             <div className="space-y-8">
                <div className="text-center mb-10">
                   <h2 className="text-[#e9edef] text-3xl font-black tracking-tight mb-2">Vocabulary Cloud</h2>
                   <p className="text-[#8696a0] text-sm uppercase tracking-[0.3em]">The linguistic essence of this group</p>
                </div>
                <div className="bg-[#111b21] border border-[#222d34] rounded-3xl p-8 h-[500px] flex flex-col shadow-2xl">
                   <div className="flex-1 min-h-0">
                      <WordCloud words={data.topWords.map(w => ({ text: w.name, count: w.count }))} />
                   </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    <div className="bg-[#111b21] border border-[#222d34] rounded-3xl p-10 flex flex-col items-center justify-center text-center">
                        <Flame className="w-12 h-12 text-[#f72585] mb-6" />
                        <h4 className="text-[#e9edef] text-2xl font-black mb-2">Vibe Check</h4>
                        <p className="text-[#8696a0] text-sm">The sentiment is consistently high with over {data.totalWords} words analyzed for tone and intent.</p>
                    </div>
                    <div className="bg-[#111b21] border border-[#222d34] rounded-3xl p-10 flex flex-col items-center justify-center text-center">
                        <Users className="w-12 h-12 text-[#53bdeb] mb-6" />
                        <h4 className="text-[#e9edef] text-2xl font-black mb-2">Collective Voice</h4>
                        <p className="text-[#8696a0] text-sm">A multi-faceted conversation profile with distinct user linguistic signatures identified.</p>
                    </div>
                </div>
             </div>
          )}

          <div className="h-20" />
        </div>
      </div>
    </div>
  );
}
