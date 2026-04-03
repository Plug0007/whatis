'use client';

import { motion, AnimatePresence } from 'framer-motion';
import { X, Sparkles, Ghost, Dices, Bot, Swords, Receipt, Wand2, Bookmark, EyeOff, Eye, Camera, BookOpen, BarChart2, Zap } from 'lucide-react';
import { useChatStore } from '@/lib/stores/useChatStore';
import PlaybackControls from '../playback/PlaybackControls';
import ExportButton from '../export/ExportButton';

interface MobileToolsMenuProps {
  isOpen: boolean;
  onClose: () => void;
  isWhatIsMode: boolean;
  toggleWhatIsMode: () => void;
  activeSessionExists: boolean;
  onBookmarks: () => void;
  onWrapped: () => void;
  onAnalytics: () => void;
  onSnapshot: () => void;
  onBook: () => void;
  onRedaction: () => void;
  isRedactionOn: boolean;
  isSnapshotOn: boolean;
  isBookmarksOn: boolean;
  bookmarkCount: number;
  onMemoryRoulette: () => void;
  onCloneEngine: () => void;
  onBoxingRing: () => void;
  onReceipt: () => void;
  onFortuneTeller: () => void;
}

export default function MobileToolsMenu({
  isOpen, onClose,
  isWhatIsMode, toggleWhatIsMode,
  activeSessionExists,
  onBookmarks, onWrapped, onAnalytics, onSnapshot, onBook, onRedaction,
  isRedactionOn, isSnapshotOn, isBookmarksOn, bookmarkCount,
  onMemoryRoulette, onCloneEngine, onBoxingRing, onReceipt, onFortuneTeller,
}: MobileToolsMenuProps) {
  const action = (fn: () => void) => { fn(); onClose(); };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[200] bg-black/70 backdrop-blur-sm"
            onClick={onClose}
          />

          {/* Bottom Sheet */}
          <motion.div
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', damping: 28, stiffness: 300 }}
            className={`fixed bottom-0 left-0 right-0 z-[201] rounded-t-3xl overflow-hidden shadow-2xl border-t border-white/10 ${isWhatIsMode ? 'bg-gradient-to-b from-[#1a0b2e] to-[#0f0f1a]' : 'bg-[#111b21]'}`}
          >
            {/* Handle */}
            <div className="flex justify-center pt-3 pb-1">
              <div className="w-10 h-1 bg-white/20 rounded-full" />
            </div>

            {/* Header */}
            <div className="flex items-center justify-between px-5 py-3 border-b border-white/10">
              <div className="flex items-center gap-2">
                {isWhatIsMode && <Ghost className="w-4 h-4 text-[#ed64a6]" />}
                <span className="text-white font-bold text-base">{isWhatIsMode ? 'NUTTY MODE TOOLS' : 'Chat Tools'}</span>
              </div>
              <button onClick={onClose} className="p-2 rounded-full bg-white/10 text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="px-4 py-4 pb-8 space-y-5 overflow-y-auto max-h-[70vh] custom-scrollbar">

              {/* WhatIs Mode Toggle — always on top */}
              <button
                onClick={() => { toggleWhatIsMode(); onClose(); }}
                className={`w-full flex items-center justify-between px-4 py-3.5 rounded-2xl border font-bold text-sm transition-all ${isWhatIsMode ? 'bg-gradient-to-r from-[#9f7aea] to-[#ed64a6] border-transparent text-white shadow-[0_0_20px_rgba(159,122,234,0.4)]' : 'bg-[#202c33] border-[#2a3942] text-[#8696a0]'}`}
              >
                <div className="flex items-center gap-3">
                  <Ghost className="w-5 h-5" />
                  <div className="text-left">
                    <div className="font-black uppercase tracking-widest text-sm">{isWhatIsMode ? 'Mode: NUTTY 🔥' : 'Mode: OFF'}</div>
                    <div className="text-[11px] opacity-70 font-normal mt-0.5">{isWhatIsMode ? 'Tap to disable unhinged mode' : 'Tap to activate WhatIs Mode'}</div>
                  </div>
                </div>
                <div className={`w-12 h-6 rounded-full transition-colors relative ${isWhatIsMode ? 'bg-white/30' : 'bg-white/10'}`}>
                  <div className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-all ${isWhatIsMode ? 'left-7' : 'left-1'}`} />
                </div>
              </button>

              {/* NUTTY MODE TOOLS */}
              {isWhatIsMode && (
                <div>
                  <p className="text-[10px] font-black uppercase tracking-widest text-[#9f7aea] mb-3 px-1">🎮 Nutty Mode Features</p>
                  <div className="grid grid-cols-3 gap-3">
                    {[
                      { icon: Dices, label: 'Memory Roulette', color: 'text-yellow-400', bg: 'from-yellow-500/15', border: 'border-yellow-500/30', fn: onMemoryRoulette },
                      { icon: Bot, label: 'Clone Engine', color: 'text-[#ed64a6]', bg: 'from-pink-500/15', border: 'border-pink-500/30', fn: onCloneEngine },
                      { icon: Swords, label: 'Boxing Ring', color: 'text-orange-400', bg: 'from-orange-500/15', border: 'border-orange-500/30', fn: onBoxingRing },
                      { icon: Receipt, label: 'Crime Receipt', color: 'text-white', bg: 'from-white/5', border: 'border-white/20', fn: onReceipt },
                      { icon: Wand2, label: 'Fortune Teller', color: 'text-purple-400', bg: 'from-purple-500/15', border: 'border-purple-500/30', fn: onFortuneTeller },
                    ].map(({ icon: Icon, label, color, bg, border, fn }) => (
                      <button key={label} onClick={() => action(fn)}
                        className={`bg-gradient-to-b ${bg} to-transparent border ${border} rounded-2xl p-3 flex flex-col items-center gap-2 active:scale-95 transition-all`}>
                        <Icon className={`w-6 h-6 ${color}`} />
                        <span className="text-white font-bold text-[10px] text-center leading-tight">{label}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* STANDARD TOOLS */}
              <div>
                <p className="text-[10px] font-black uppercase tracking-widest text-[#8696a0] mb-3 px-1">⚡ Chat Tools</p>
                <div className="grid grid-cols-2 gap-3">
                  {[
                    { icon: Sparkles, label: 'Chat Wrapped', sublabel: 'Your year in review', color: 'text-yellow-400', fn: onWrapped },
                    { icon: BarChart2, label: 'Analytics', sublabel: 'Stats & insights', color: 'text-[#00a884]', fn: onAnalytics },
                    { icon: Bookmark, label: `Bookmarks${bookmarkCount > 0 ? ` (${bookmarkCount})` : ''}`, sublabel: 'Saved messages', color: isBookmarksOn ? 'text-[#00a884]' : 'text-[#aebac1]', fn: onBookmarks },
                    { icon: Camera, label: 'Snapshot Mode', sublabel: 'Export as PDF', color: isSnapshotOn ? 'text-[#00a884]' : 'text-[#aebac1]', fn: onSnapshot },
                    { icon: BookOpen, label: 'Book Exporter', sublabel: 'Full history PDF', color: 'text-[#aebac1]', fn: onBook },
                    { icon: isRedactionOn ? EyeOff : Eye, label: isRedactionOn ? 'Redaction ON' : 'Privacy Mode', sublabel: 'Hide sensitive text', color: isRedactionOn ? 'text-[#f56565]' : 'text-[#aebac1]', fn: onRedaction },
                  ].map(({ icon: Icon, label, sublabel, color, fn }) => (
                    <button key={label} onClick={() => action(fn)}
                      className="bg-[#202c33]/60 border border-[#2a3942] rounded-2xl px-4 py-3.5 flex items-center gap-3 active:scale-95 transition-all hover:bg-[#202c33]">
                      <Icon className={`w-5 h-5 shrink-0 ${color}`} />
                      <div className="text-left min-w-0">
                        <div className="text-white font-bold text-sm truncate">{label}</div>
                        <div className="text-[#8696a0] text-[11px]">{sublabel}</div>
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Action Rows */}
              <div className="space-y-3">
                {/* Playback Row */}
                <div className="bg-[#202c33]/60 border border-[#2a3942] rounded-2xl px-4 py-3 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <Zap className="w-5 h-5 text-[#aebac1] shrink-0" />
                    <div>
                      <div className="text-white font-bold text-sm">Playback</div>
                      <div className="text-[#8696a0] text-[11px]">Control speed</div>
                    </div>
                  </div>
                  <PlaybackControls isInline={true} />
                </div>

                {/* Export Row */}
                <div className="bg-[#202c33]/60 border border-[#2a3942] rounded-2xl px-4 py-3 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <BookOpen className="w-5 h-5 text-[#aebac1] shrink-0" />
                    <div>
                      <div className="text-white font-bold text-sm">Export Data</div>
                      <div className="text-[#8696a0] text-[11px]">Save chat history</div>
                    </div>
                  </div>
                  <ExportButton />
                </div>
              </div>

            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
