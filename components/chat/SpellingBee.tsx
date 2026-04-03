'use client';

import { useChatStore } from '@/lib/stores/useChatStore';
import { useMemo } from 'react';
import { X, BadgeAlert } from 'lucide-react';
import { motion } from 'framer-motion';

// A curated list of classic chat misspelling patterns
// We look for levenshtein-close words to common english words
const COMMON_MISSPELLINGS: Record<string, string> = {
  'deffinitely': 'definitely', 'definately': 'definitely', 'definitley': 'definitely',
  'recieve': 'receive', 'beleive': 'believe', 'untill': 'until', 'tommorrow': 'tomorrow',
  'tomorow': 'tomorrow', 'tommorow': 'tomorrow', 'wierd': 'weird', 'freind': 'friend',
  'occured': 'occurred', 'seperate': 'separate', 'accomodate': 'accommodate',
  'occassion': 'occasion', 'bascially': 'basically', 'basicly': 'basically', 'basiccally': 'basically',
  'goverment': 'government', 'intresting': 'interesting', 'probaly': 'probably',
  'probly': 'probably', 'prolly': 'probably', 'defiantly': 'definitely',
  'alot': 'a lot', 'altough': 'although', 'apparantly': 'apparently',
  'apparenly': 'apparently', 'begining': 'beginning', 'bizzare': 'bizarre',
  'calender': 'calendar', 'catagory': 'category', 'collegue': 'colleague',
  'colum': 'column', 'concious': 'conscious', 'definton': 'definition',
  'dissapear': 'disappear', 'ecstacy': 'ecstasy', 'embarass': 'embarrass',
  'enviroment': 'environment', 'existance': 'existence', 'experiance': 'experience',
  'familar': 'familiar', 'grammer': 'grammar', 'gaurd': 'guard', 'harrass': 'harass',
  'heighth': 'height', 'hierachy': 'hierarchy', 'immediatly': 'immediately',
  'independant': 'independent', 'labratory': 'laboratory', 'likelyhood': 'likelihood',
  'maintenence': 'maintenance', 'memeber': 'member',
  'millenium': 'millennium', 'miniscule': 'minuscule',
  'mischevious': 'mischievous', 'necesary': 'necessary', 'necessery': 'necessary',
  'occurance': 'occurrence', 'personnell': 'personnel', 'phenomemon': 'phenomenon',
  'possesion': 'possession', 'predjudice': 'prejudice', 'privelege': 'privilege',
  'realy': 'really', 'reaaly': 'really',
  'reccomend': 'recommend', 'restaraunt': 'restaurant',
  'rythm': 'rhythm', 'schedual': 'schedule', 'sieze': 'seize',
  'sincerly': 'sincerely', 'speach': 'speech', 'succesful': 'successful',
  'suprise': 'surprise', 'surpise': 'surprise', 'tendancy': 'tendency',
  'thier': 'their', 'theif': 'thief', 'truely': 'truly',
  'tyrany': 'tyranny', 'unforseen': 'unforeseen',
  'unfortunatley': 'unfortunately', 'unfortuntaly': 'unfortunately',
  'visious': 'vicious', 'whereever': 'wherever', 'wich': 'which',
  'woud': 'would', 'yesturday': 'yesterday', 'yestarday': 'yesterday',
  'bcuz': 'because', 'b4': 'before', '4ever': 'forever',
  'ur': 'your/you\'re', 'dat': 'that',
  'dis': 'this', 'wanna': 'want to', 'gonna': 'going to', 'gotta': 'got to',
  'ima': 'I\'m going to', 'tho': 'though', 'thru': 'through',
  'nite': 'night', 'lite': 'light',
};

const ROASTS = [
  (word: string, correct: string) => `"${word}" is not a word. You meant "${correct}". Autocorrect tried its best.`,
  (word: string, correct: string) => `Whoever taught you "${word}" should apologize. It's "${correct}".`,
  (word: string) => `"${word}" — bold choice. Truly a creative interpretation of the English language.`,
  (word: string, correct: string) => `Your teacher called. They're crying about "${word}". It's "${correct}".`,
  (word: string) => `"${word}" is not in any dictionary. You invented a new word. Patent it.`,
  (word: string, correct: string) => `Spell-check: OFF. Brain: OFF. The word is "${correct}", not "${word}".`,
];

export default function SpellingBee({ onClose }: { onClose: () => void }) {
  const activeChatId = useChatStore(s => s.activeChatId);
  const session = useChatStore(s => activeChatId ? s.chats[activeChatId] : null);

  const hall = useMemo(() => {
    if (!session) return [];
    const found: { typo: string; correct: string; sender: string; context: string; roast: string; count: number }[] = [];
    const seen: Record<string, number> = {};

    session.messages.forEach(m => {
      if (m.type === 'system' || !m.sender || !m.message) return;
      const sender = m.sender as string;
      const words = m.message.toLowerCase().split(/\s+/);
      words.forEach(word => {
        const clean = word.replace(/[^a-z0-9']/g, '');
        if (COMMON_MISSPELLINGS[clean]) {
          seen[clean] = (seen[clean] || 0) + 1;
          if (seen[clean] === 1) {
            const roastFn = ROASTS[Math.floor(Math.random() * ROASTS.length)];
            found.push({
              typo: clean,
              correct: COMMON_MISSPELLINGS[clean],
              sender,
              context: m.message.slice(0, 80),
              roast: roastFn(clean, COMMON_MISSPELLINGS[clean]),
              count: 0,
            });
          }
        }
      });
    });

    // Update counts
    found.forEach(f => { f.count = seen[f.typo] || 1; });

    return found.sort((a, b) => b.count - a.count).slice(0, 12);
  }, [session]);

  const totalTypos = hall.reduce((sum, h) => sum + h.count, 0);

  if (!session) return null;

  return (
    <div className="fixed inset-0 z-[700] flex items-center justify-center p-4 bg-black/85 backdrop-blur-xl">
      <motion.div
        initial={{ opacity: 0, y: 40 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-2xl bg-[#1a1200] border-4 border-yellow-400 rounded-[20px] shadow-[0_0_60px_rgba(250,204,21,0.25)] overflow-hidden flex flex-col max-h-[90vh]"
      >
        {/* Header */}
        <div className="bg-yellow-950/70 border-b-4 border-yellow-400 p-5 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <span className="text-4xl">🐝</span>
            <div>
              <h2 className="text-yellow-300 font-black text-2xl uppercase tracking-widest">Spelling Bee</h2>
              <p className="text-yellow-600 text-[10px] font-bold uppercase tracking-widest">
                Hall of Shame • {totalTypos} total disasters found
              </p>
            </div>
          </div>
          <button onClick={onClose} className="p-2.5 bg-red-900/50 hover:bg-red-700 border border-red-500 rounded-xl text-white transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="overflow-y-auto flex-1 custom-scrollbar p-6 space-y-4">
          {hall.length === 0 ? (
            <div className="text-center py-12">
              <span className="text-6xl">🏆</span>
              <p className="text-yellow-300 font-bold mt-4 text-xl">Perfect spellers!</p>
              <p className="text-yellow-600 mt-2">No common typos found. Either you're too smart or too autocorrected.</p>
            </div>
          ) : hall.map((item, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.06 }}
              className="bg-yellow-950/40 border border-yellow-700/50 rounded-xl p-4 relative overflow-hidden"
            >
              {/* Rank badge */}
              <div className={`absolute top-3 right-3 px-2 py-0.5 rounded-full text-[10px] font-black font-mono ${i === 0 ? 'bg-yellow-400 text-black' : i === 1 ? 'bg-gray-400 text-black' : i === 2 ? 'bg-amber-700 text-white' : 'bg-yellow-900/50 text-yellow-400'}`}>
                #{i + 1} • {item.count}x
              </div>

              <div className="flex items-start gap-3 mb-2">
                <BadgeAlert className="w-5 h-5 text-yellow-400 shrink-0 mt-0.5" />
                <div>
                  <span className="text-yellow-300 font-black text-lg line-through decoration-red-500 decoration-2">{item.typo}</span>
                  <span className="text-white font-black text-lg ml-3">→ "{item.correct}"</span>
                  <span className="text-yellow-600 text-xs ml-2">by {item.sender.split(' ')[0]}</span>
                </div>
              </div>

              <p className="text-yellow-500/80 text-xs italic leading-relaxed mb-2 pl-8 border-l-2 border-yellow-800">
                "...{item.context}..."
              </p>

              <p className="text-yellow-400 text-sm font-medium pl-8">{item.roast}</p>
            </motion.div>
          ))}
        </div>
      </motion.div>
    </div>
  );
}
