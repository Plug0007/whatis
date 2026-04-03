'use client';

import { useMemo } from 'react';
import { motion } from 'framer-motion';

interface ActivityHeatmapProps {
  data: Record<string, number>; // YYYY-MM-DD -> count
}

const LEVEL_COLORS = [
  '#182229', // 0
  '#3c1053', // 1-5
  '#7209b7', // 6-15
  '#b5179e', // 16-30
  '#f72585', // 31-50
  '#4cc9f0', // 51+ (Electric Blue)
];

function getLevel(count: number): number {
  if (count <= 0) return 0;
  if (count <= 5) return 1;
  if (count <= 15) return 2;
  if (count <= 30) return 3;
  if (count <= 50) return 4;
  return 5;
}

export default function ActivityHeatmap({ data }: ActivityHeatmapProps) {
  const { weeks, totalActivity } = useMemo(() => {
    const today = new Date();
    const resultWeeks: { date: string; count: number; level: number }[][] = [];
    let currentWeek: { date: string; count: number; level: number }[] = [];
    let total = 0;

    // Start from 52 weeks ago, starting on a Sunday
    const startDate = new Date();
    startDate.setDate(today.getDate() - 364);
    while (startDate.getDay() !== 0) {
      startDate.setDate(startDate.getDate() - 1);
    }

    const tempDate = new Date(startDate);
    while (tempDate <= today) {
        const dateStr = tempDate.toISOString().split('T')[0];
        const count = data[dateStr] || 0;
        total += count;
        
        currentWeek.push({
            date: dateStr,
            count,
            level: getLevel(count)
        });

        if (currentWeek.length === 7) {
            resultWeeks.push(currentWeek);
            currentWeek = [];
        }
        tempDate.setDate(tempDate.getDate() + 1);
    }
    
    if (currentWeek.length > 0) {
        // Pad the last week
        while(currentWeek.length < 7) {
            currentWeek.push({ date: '', count: 0, level: 0 });
        }
        resultWeeks.push(currentWeek);
    }

    return { weeks: resultWeeks, totalActivity: total };
  }, [data]);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 px-1">
        <div>
          <h4 className="text-[#e9edef] text-sm font-bold uppercase tracking-widest">Chat Pulse Heatmap</h4>
          <p className="text-[#8696a0] text-[10px] uppercase font-medium tracking-widest">Activity over the last 52 weeks ({totalActivity.toLocaleString()} msgs)</p>
        </div>
        <div className="flex items-center gap-1.5 self-end">
            <span className="text-[9px] text-[#8696a0] uppercase font-black mr-1">Less</span>
            {LEVEL_COLORS.map((color, i) => (
                <div key={i} className="w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: color }} />
            ))}
            <span className="text-[9px] text-[#8696a0] uppercase font-black ml-1">More</span>
        </div>
      </div>

      <div className="bg-[#111b21] border border-[#222d34] rounded-2xl p-4 sm:p-6 overflow-x-auto no-scrollbar shadow-inner">
        <div className="flex gap-[3px] min-w-max">
          {weeks.map((week, weekIdx) => (
            <div key={weekIdx} className="flex flex-col gap-[3px]">
              {week.map((day, dayIdx) => (
                day.date ? (
                  <motion.div
                    key={day.date}
                    initial={{ scale: 0.8, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ delay: (weekIdx * 0.01) + (dayIdx * 0.005) }}
                    className="w-[10px] h-[10px] sm:w-[12px] sm:h-[12px] rounded-[2px] transition-all hover:ring-2 hover:ring-white/20 relative group"
                    style={{ backgroundColor: LEVEL_COLORS[day.level] }}
                  >
                    {/* Tooltip */}
                    <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 hidden group-hover:block z-[100] pointer-events-none">
                      <div className="bg-black text-white text-[10px] rounded px-2 py-1 whitespace-nowrap border border-white/10 shadow-2xl">
                        <span className="font-bold">{day.count} messages</span> on {new Date(day.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                      </div>
                    </div>
                  </motion.div>
                ) : (
                  <div key={`empty-${weekIdx}-${dayIdx}`} className="w-[10px] h-[10px] sm:w-[12px] sm:h-[12px]" />
                )
              ))}
            </div>
          ))}
        </div>
        
        {/* Months labels */}
        <div className="flex gap-[3px] mt-3 min-w-max text-[9px] text-[#8696a0] font-black uppercase tracking-tighter opacity-50">
            {weeks.map((week, i) => {
                const firstDay = week.find(d => d.date);
                if (!firstDay) return <div key={i} className="w-[10px] sm:w-[12px]" />;
                const d = new Date(firstDay.date);
                // Show month if it's the first week of a month
                if (d.getDate() <= 7) {
                    return <div key={i} className="w-[10px] sm:w-[12px] text-center">{d.toLocaleString('default', { month: 'short' }).charAt(0)}</div>;
                }
                return <div key={i} className="w-[10px] sm:w-[12px]" />;
            })}
        </div>
      </div>
    </div>
  );
}
