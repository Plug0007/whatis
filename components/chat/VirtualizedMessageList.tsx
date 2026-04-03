'use client';

import { useRef, useEffect, useMemo, useState } from 'react';
import { useVirtualizer } from '@tanstack/react-virtual';
import { useChatStore } from '@/lib/stores/useChatStore';
import MessageBubble from './MessageBubble';
import MessageContextMenu from './MessageContextMenu';
import { X, Quote } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

// Patterns to redact
const REDACT_PATTERNS = [
  /\b\+?\d[\d\s\-().]{7,}\d\b/g,           // phone numbers
  /\b[\w.+-]+@[\w-]+\.[a-zA-Z]{2,}\b/g,    // emails
];

function redactText(text: string): string {
  let out = text;
  REDACT_PATTERNS.forEach(p => { out = out.replace(p, '[REDACTED]'); });
  return out;
}

// Detect gaps > 3 days between messages → "chapter" boundaries
function buildChapterMap(messages: { displayDate?: string | null }[]): Set<number> {
  const chapterStarts = new Set<number>();
  for (let i = 1; i < messages.length; i++) {
    const prev = messages[i - 1].displayDate;
    const curr = messages[i].displayDate;
    if (!prev || !curr) continue;
    try {
      const prevD = new Date(prev.replace(/(\w+),\s*(\d+)\s+(\w+)\s+(\d+)/, '$3 $2 $4'));
      const currD = new Date(curr.replace(/(\w+),\s*(\d+)\s+(\w+)\s+(\d+)/, '$3 $2 $4'));
      const gapDays = (currD.getTime() - prevD.getTime()) / (1000 * 60 * 60 * 24);
      if (gapDays >= 3) chapterStarts.add(i);
    } catch { /* skip */ }
  }
  return chapterStarts;
}

export default function VirtualizedMessageList() {
  const activeChatId = useChatStore(state => state.activeChatId);
  const activeSession = useChatStore(state => activeChatId ? state.chats[activeChatId] : null);
  const activeSearchIndex = useChatStore(state => state.activeSearchIndex);
  const isRedactionMode = useChatStore(state => state.isRedactionModeGlobal);
  const toggleBookmark = useChatStore(state => state.toggleBookmark);
  const isSnapshotMode = useChatStore(state => state.isSnapshotMode);
  const toggleSnapshotId = useChatStore(state => state.toggleSnapshotId);
  const selectedSnapshotIds = useChatStore(state => state.selectedSnapshotIds);
  const isWhatIsMode = useChatStore(state => state.isWhatIsMode);

  const [contextMenu, setContextMenu] = useState<{ x: number; y: number; msgId: string; text: string } | null>(null);
  const setSearchQuery = useChatStore(state => state.setSearchQuery);

  function handleContextMenu(e: React.MouseEvent, msgId: string, text: string) {
    e.preventDefault();
    setContextMenu({ x: e.clientX, y: e.clientY, msgId, text });
  }

  const messages = activeSession?.messages || [];
  const visibleCount = activeSession?.visibleCount || 0;
  const participants = activeSession?.participants || [];
  const aliases = activeSession?.contactAliases || {};
  const bookmarks = activeSession?.bookmarks || [];

  const youIdentifier = activeSession?.youIdentifier || participants.find(p => p.toLowerCase() === 'you') || participants[1];
  const [quoteDismissed, setQuoteDismissed] = useState(false);

  const visibleMessages = messages.slice(0, visibleCount);
  const parentRef = useRef<HTMLDivElement>(null);

  // Chapter boundaries
  const chapterStarts = useMemo(() => buildChapterMap(visibleMessages), [visibleMessages]);
  let chapterCount = 0;

  // Quote of the Day — pick one random non-system message on mount
  const quoteOfDay = useMemo(() => {
    const pool = messages.filter(m => m.type !== 'system' && m.message && m.message.length > 10 && m.message.length < 200);
    if (pool.length === 0) return null;
    return pool[Math.floor(Math.random() * pool.length)];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeChatId]);

  // First message
  const firstMsg = useMemo(() => messages.find(m => m.type !== 'system' && m.sender), [messages]);

  const rowVirtualizer = useVirtualizer({
    count: visibleMessages.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => 70,
    overscan: 20,
  });

  // Auto scroll to bottom
  useEffect(() => {
    const totalSize = rowVirtualizer.getTotalSize();
    if (activeSearchIndex === null && parentRef.current && totalSize > 0) {
      parentRef.current.scrollTo({ top: totalSize, behavior: 'smooth' });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visibleCount, activeSearchIndex]);

  // Jump on search
  useEffect(() => {
    if (activeSearchIndex !== null && parentRef.current) {
      if (activeSearchIndex >= visibleCount) {
        useChatStore.getState().setVisibleCount(activeSearchIndex + 20);
      }
      setTimeout(() => {
        rowVirtualizer.scrollToIndex(activeSearchIndex, { align: 'center', behavior: 'smooth' });
      }, 100);
    }
  }, [activeSearchIndex, visibleCount, rowVirtualizer]);

  // Reset dismissals when chat changes
  useEffect(() => { setQuoteDismissed(false); setContextMenu(null); }, [activeChatId]);

  const applyAlias = (name: string | null | undefined): string => {
    if (!name) return name || '';
    return aliases[name] || name;
  };

  return (
    <div ref={parentRef} className={`absolute inset-0 overflow-y-auto px-4 md:px-10 py-6 scroll-smooth custom-scrollbar ${isWhatIsMode ? 'font-mono tracking-tighter' : ''}`}>

      {/* Custom Context Menu */}
      <AnimatePresence>
        {contextMenu && (
          <MessageContextMenu
            x={contextMenu.x}
            y={contextMenu.y}
            messageId={contextMenu.msgId}
            messageText={contextMenu.text}
            isBookmarked={(bookmarks ?? []).includes(contextMenu.msgId)}
            onClose={() => setContextMenu(null)}
            onBookmark={() => toggleBookmark(contextMenu.msgId)}
            onCopy={() => navigator.clipboard.writeText(contextMenu.text).catch(() => { })}
            onSearch={() => { setSearchQuery(contextMenu.text.slice(0, 30)); setContextMenu(null); }}
          />
        )}
      </AnimatePresence>

      {/* First Message Archive Banner */}
      {firstMsg && (
        <motion.div 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex justify-center mb-8"
        >
          <div className="bg-[#182229]/90 backdrop-blur-sm border border-[#2a3942] rounded-xl px-6 py-4 max-w-sm text-center shadow-2xl relative overflow-hidden group">
            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/5 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-1000" />
            <p className="text-[#00a884] text-[10px] font-bold uppercase tracking-[0.2em] mb-2">🎉 Genesis Message</p>
            <p className="text-[#e9edef] text-sm italic leading-relaxed">
              "{isRedactionMode ? redactText(firstMsg.message || '') : firstMsg.message?.slice(0, 100)}"
            </p>
            <p className="text-[#8696a0] text-[10px] mt-2 font-medium">— {applyAlias(firstMsg.sender)}, {firstMsg.displayDate}</p>
          </div>
        </motion.div>
      )}

      {/* Quote of the Day */}
      <AnimatePresence>
        {quoteOfDay && !quoteDismissed && (
          <motion.div 
            initial={{ opacity: 0, y: -20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9, transition: { duration: 0.2 } }}
            className="flex justify-center mb-6"
          >
            <div className="relative bg-[#202c33]/95 backdrop-blur-md border border-white/10 rounded-2xl px-6 py-5 max-w-sm shadow-[0_20px_50px_rgba(0,0,0,0.3)]">
              <Quote className="w-5 h-5 text-[#00a884] mb-3 opacity-50" />
              <p className="text-[#e9edef] text-sm leading-relaxed font-medium">
                "{isRedactionMode ? redactText(quoteOfDay.message || '') : quoteOfDay.message?.slice(0, 150)}"
              </p>
              <div className="mt-4 flex items-center justify-between">
                <div>
                  <p className="text-[#8696a0] text-[10px] font-medium">— {applyAlias(quoteOfDay.sender)}</p>
                  <p className="text-[#00a884] text-[10px] mt-0.5 font-bold uppercase tracking-wider">✨ Artifact of the Day</p>
                </div>
                <button
                  onClick={() => setQuoteDismissed(true)}
                  className="p-2 text-[#8696a0] hover:text-white hover:bg-white/10 rounded-full transition-all"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Sticky date pill */}
      {(() => {
        const virtualItems = rowVirtualizer.getVirtualItems();
        if (virtualItems.length === 0 || visibleMessages.length === 0) return null;
        const scrollOffset = rowVirtualizer.scrollOffset || 0;
        const topItem = virtualItems.find(item => item.start + item.size > scrollOffset) || virtualItems[0];
        const dynamicDate = visibleMessages[topItem.index]?.displayDate || 'Unknown Date';
        return (
          <div className="sticky top-2 z-50 flex justify-center w-full pointer-events-none mb-4">
            <motion.span 
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-[#182229]/95 backdrop-blur-sm text-[#aebac1] text-[10px] font-bold uppercase tracking-[0.1em] px-4 py-1.5 rounded-full shadow-lg border border-white/5 opacity-90"
            >
              {dynamicDate}
            </motion.span>
          </div>
        );
      })()}

      <div style={{ height: `${rowVirtualizer.getTotalSize()}px`, width: '100%', position: 'relative' }}>
        {rowVirtualizer.getVirtualItems().map((virtualRow) => {
          const msg = visibleMessages[virtualRow.index];
          if (!msg) return null;

          const isSystem = msg.type === 'system';
          const isSender = !isSystem && (msg.sender === youIdentifier || msg.sender?.toLowerCase() === 'you');
          const prevMsg = virtualRow.index > 0 ? visibleMessages[virtualRow.index - 1] : null;
          const showTail = !prevMsg || prevMsg.sender !== msg.sender || prevMsg.type === 'system';
          const displayDate = msg.displayDate || 'Unknown Date';
          const showDateDivider = displayDate !== prevMsg?.displayDate;
          const isChapterStart = chapterStarts.has(virtualRow.index);
          const isBookmarked = bookmarks.includes(msg.id);
          const isSelected = selectedSnapshotIds.includes(msg.id);

          // Build a patched message with aliases + optional redaction applied
          const displayedSender = applyAlias(msg.sender);
          const displayedMsg = isRedactionMode ? { ...msg, message: redactText(msg.message || ''), sender: displayedSender } : { ...msg, sender: displayedSender };

          if (isChapterStart) chapterCount++;
          const chapterLabel = isChapterStart ? `Chapter ${chapterCount} · ${displayDate}` : null;

          const handleQuoteJump = (quoteText: string) => {
            for (let i = virtualRow.index - 1; i >= 0; i--) {
              if (visibleMessages[i].message?.includes(quoteText.substring(0, 20))) {
                useChatStore.getState().setActiveSearchIndex(i);
                setTimeout(() => useChatStore.getState().setActiveSearchIndex(null), 2500);
                return;
              }
            }
          };

          const handleClick = () => {
            if (isSnapshotMode) toggleSnapshotId(msg.id);
          };

          const isDrunkWobble = isWhatIsMode && / (2|3|4):\d{2}\s*am/i.test(msg.timestamp) && msg.message && msg.message.trim().length > 10;
          const isCap = isWhatIsMode && msg.message && /(5 mins away|on my way|pulling up|tomorrow|totally forgot|i promise)/i.test(msg.message);

          return (
            <div
              key={msg.id}
              data-index={virtualRow.index}
              ref={rowVirtualizer.measureElement}
              style={{ position: 'absolute', top: 0, left: 0, width: '100%', transform: `translateY(${virtualRow.start}px)` }}
              className="py-[2px] flex flex-col"
              onContextMenu={e => handleContextMenu(e, msg.id, msg.message || '')}
              onClick={handleClick}
            >
              {/* Chapter divider */}
              {chapterLabel && (
                <motion.div 
                  initial={{ opacity: 0, x: -20 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true }}
                  className="flex items-center gap-4 my-8 px-4"
                >
                  <div className="flex-1 h-px bg-gradient-to-r from-transparent to-[#2a3942]" />
                  <span className={`text-[10px] font-bold uppercase tracking-[0.2em] px-4 py-1.5 bg-[#0b141a] border rounded-full shadow-lg whitespace-nowrap ${isWhatIsMode ? 'text-[#ed64a6] border-[#ed64a6]/30' : 'text-[#00a884] border-[#00a884]/30'}`}>
                    {chapterLabel}
                  </span>
                  <div className="flex-1 h-px bg-gradient-to-l from-transparent to-[#2a3942]" />
                </motion.div>
              )}

              {/* Date divider */}
              {showDateDivider && !isChapterStart && (
                <div className="flex justify-center w-full my-6">
                  <span className="bg-[#182229]/50 text-[#8696a0] text-[10px] font-bold uppercase tracking-widest px-4 py-1 rounded-full border border-white/5">
                    {displayDate}
                  </span>
                </div>
              )}

              <motion.div
                layout
                className={`transition-all duration-300 rounded-xl relative
                  ${activeSearchIndex === virtualRow.index ? 'ring-2 ring-[#00a884] bg-white/5 scale-[1.02] shadow-[0_0_40px_rgba(0,168,132,0.2)] z-40' : ''}
                  ${isSelected ? 'bg-[#00a884]/10 ring-1 ring-[#00a884]/30' : ''}
                  ${isSnapshotMode ? 'cursor-pointer hover:bg-white/5' : ''}
                  ${isWhatIsMode ? 'hover:scale-[1.03] hover:rotate-1 z-10' : ''}
                  ${isDrunkWobble ? 'animate-[wobble_3s_ease-in-out_infinite] opacity-90 blur-[0.2px]' : ''}
                `}
              >
                {/* Cap Catcher Stamp */}
                {isCap && (
                  <motion.div 
                    initial={{ scale: 0, rotate: -45 }}
                    animate={{ scale: 1, rotate: 0 }}
                    transition={{ type: 'spring' }}
                    className="absolute -top-4 -right-2 z-50 cursor-help" title="LIE DETECTED 🧢"
                  >
                    <span className="text-4xl drop-shadow-2xl filter saturate-150">🧢</span>
                  </motion.div>
                )}
                {/* Bookmark indicator */}
                {isBookmarked && (
                  <motion.div 
                    initial={{ height: 0 }}
                    animate={{ height: 32 }}
                    className="absolute -left-2 top-1/2 -translate-y-1/2 w-1.5 bg-[#00a884] rounded-full z-10 shadow-[0_0_10px_rgba(0,168,132,0.5)]" 
                  />
                )}
                <MessageBubble
                  message={displayedMsg}
                  isSender={isSender}
                  isSystem={isSystem}
                  showTail={showTail}
                  onQuoteClick={handleQuoteJump}
                />
              </motion.div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
