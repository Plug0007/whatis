'use client';

import { useMemo } from 'react';
import { motion } from 'framer-motion';
import { Heart, Clock, Zap, Coffee, Sparkles, Flame } from 'lucide-react';
import { getAvatarColor } from '@/lib/utils/colorGenerator';

interface ChemistryMatrixProps {
  participants: string[];
  replyMatrix: Record<string, Record<string, number>>;
  pairResponseTimes: Record<string, Record<string, number[]>>;
  userEmojis: Record<string, Record<string, number>>;
}

export default function ChemistryMatrix({ participants, replyMatrix, pairResponseTimes, userEmojis }: ChemistryMatrixProps) {
  const pList = useMemo(() => participants.slice(0, 8), [participants]); // Limit to 8 for UI sanity

  const matrixData = useMemo(() => {
    const scores: Record<string, number> = {};
    
    pList.forEach(p1 => {
      pList.forEach(p2 => {
        if (p1 === p2) return;
        
        // 1. Interaction count (normalized)
        const count = (replyMatrix[p1]?.[p2] || 0) + (replyMatrix[p2]?.[p1] || 0);
        
        // 2. Response Time (lower is better, max score 40)
        const rtimes = [...(pairResponseTimes[p1]?.[p2] || []), ...(pairResponseTimes[p2]?.[p1] || [])];
        const avgRT = rtimes.length > 0 ? rtimes.reduce((a, b) => a + b, 0) / rtimes.length : 999;
        const rtScore = Math.max(0, 40 - Math.min(40, avgRT / 2));

        // 3. Vibe Check (Emoji mirror, max score 30)
        const e1 = userEmojis[p1] ? Object.keys(userEmojis[p1]) : [];
        const e2 = userEmojis[p2] ? Object.keys(userEmojis[p2]) : [];
        const common = e1.filter(e => e2.includes(e)).length;
        const vibeScore = Math.min(30, (common / Math.max(1, (e1.length + e2.length) / 2)) * 100);

        const totalScore = Math.min(100, (count * 2) + rtScore + vibeScore);
        
        scores[`${p1}-${p2}`] = totalScore;
        
        // Metadata for badges
        const details: any = { score: totalScore, count, avgRT, vibeScore };
        if (count > 50) details.isFlame = true;
        if (avgRT < 5) details.isFast = true;
        if (vibeScore > 20) details.isMirror = true;
        
        scores[`${p1}-${p2}-meta`] = details as any;
      });
    });

    return scores;
  }, [pList, replyMatrix, pairResponseTimes, userEmojis]);

  return (
    <div className="flex flex-col gap-6">
      <div className="p-1">
        <h4 className="text-[#e9edef] text-sm font-bold uppercase tracking-widest flex items-center gap-2">
            Relationship Chemistry Matrix
            <span className="bg-[#f72585] text-white text-[8px] px-1.5 py-0.5 rounded-full animate-pulse">BETA</span>
        </h4>
        <p className="text-[#8696a0] text-[10px] uppercase font-medium tracking-widest">A deep dive into participant synergy levels</p>
      </div>

      <div className="bg-[#111b21] border border-[#222d34] rounded-3xl p-6 overflow-hidden relative shadow-2xl">
        <div className="overflow-x-auto no-scrollbar">
           <table className="border-collapse mx-auto">
              <thead>
                <tr>
                  <th className="p-2"></th>
                  {pList.map(p => (
                    <th key={p} className="p-2 min-w-[60px] text-center">
                       <div className="w-8 h-8 rounded-full border-2 border-[#202c33] shrink-0 flex items-center justify-center text-white text-[10px] font-black mx-auto" style={{ backgroundColor: getAvatarColor(p) }}>
                          {p.charAt(0).toUpperCase()}
                       </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {pList.map(p1 => (
                  <tr key={p1}>
                    <td className="p-2 text-right">
                       <span className="text-[#8696a0] text-[9px] font-black uppercase tracking-tighter truncate block max-w-[60px]">{p1.split(' ')[0]}</span>
                    </td>
                    {pList.map(p2 => {
                       if (p1 === p2) return <td key={p2} className="p-1"><div className="w-10 h-10 rounded-xl bg-[#0b141a]/30"></div></td>;
                       
                       const score = matrixData[`${p1}-${p2}`] || 0;
                       const meta = matrixData[`${p1}-${p2}-meta`] as any || {};
                       
                       let color = '#182229';
                       if (score > 80) color = '#f72585';
                       else if (score > 60) color = '#7209b7';
                       else if (score > 40) color = '#3f37c9';
                       else if (score > 20) color = '#4361ee';
                       else if (score > 0) color = '#4cc9f0';

                       return (
                         <td key={p2} className="p-1">
                           <motion.div 
                             whileHover={{ scale: 1.15 }}
                             className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl relative group cursor-help transition-all shadow-lg flex items-center justify-center overflow-hidden"
                             style={{ backgroundColor: color }}
                           >
                              <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity bg-black/40 backdrop-blur-[2px] z-10">
                                 <span className="text-white text-[9px] font-black">{Math.floor(score)}%</span>
                              </div>
                              
                              <div className="flex flex-wrap gap-0.5 justify-center p-1 pointer-events-none">
                                {score > 80 && <Heart className="w-2.5 h-2.5 text-white/90 fill-current" />}
                                {meta.isFlame && <Flame className="w-2.5 h-2.5 text-white/80 fill-current" />}
                                {meta.isFast && <Zap className="w-2.5 h-2.5 text-white/80 fill-current" />}
                                {meta.isMirror && <Sparkles className="w-2.5 h-2.5 text-white/80 fill-current" />}
                              </div>
                           </motion.div>
                         </td>
                       );
                    })}
                  </tr>
                ))}
              </tbody>
           </table>
        </div>

        <div className="mt-8 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-y-4 gap-x-2 px-2 border-t border-white/5 pt-6">
            {[
                { i: Heart, l: 'Soulmates', c: '#f72585' },
                { i: Flame, l: 'Heavy Volley', c: '#7209b7' },
                { i: Zap, l: 'Quick Fire', c: '#3f37c9' },
                { i: Sparkles, l: 'Emoji Mirror', c: '#4cc9f0' },
            ].map(s => (
                <div key={s.l} className="flex items-center gap-2">
                    <div className="w-5 h-5 rounded-lg flex items-center justify-center bg-[#182229]" >
                        <s.i className="w-3 h-3" style={{ color: s.c }} />
                    </div>
                    <span className="text-[10px] text-[#8696a0] font-black uppercase tracking-tighter">{s.l}</span>
                </div>
            ))}
        </div>
      </div>
    </div>
  );
}
