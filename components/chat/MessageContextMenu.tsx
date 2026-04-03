'use client';

import { useEffect, useRef } from 'react';
import { Bookmark, BookmarkMinus, Copy, Search } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

interface Props {
  x: number;
  y: number;
  messageId: string;
  messageText: string;
  isBookmarked: boolean;
  onClose: () => void;
  onBookmark: () => void;
  onCopy: () => void;
  onSearch: () => void;
}

export default function MessageContextMenu({ x, y, messageId, messageText, isBookmarked, onClose, onBookmark, onCopy, onSearch }: Props) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) onClose();
    };
    const keyHandler = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('mousedown', handler);
    document.addEventListener('keydown', keyHandler);
    return () => { document.removeEventListener('mousedown', handler); document.removeEventListener('keydown', keyHandler); };
  }, [onClose]);

  // Clamp to viewport
  const clampedX = Math.min(x, typeof window !== 'undefined' ? window.innerWidth - 200 : x);
  const clampedY = Math.min(y, typeof window !== 'undefined' ? window.innerHeight - 160 : y);

  const items = [
    {
      icon: isBookmarked ? BookmarkMinus : Bookmark,
      label: isBookmarked ? 'Remove Bookmark' : 'Bookmark',
      color: isBookmarked ? '#f15c6d' : '#00a884',
      action: () => { onBookmark(); onClose(); }
    },
    {
      icon: Copy,
      label: 'Copy Text',
      color: '#8696a0',
      action: () => { onCopy(); onClose(); }
    },
    {
      icon: Search,
      label: 'Search this text',
      color: '#53bdeb',
      action: () => { onSearch(); onClose(); }
    },
  ];

  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, scale: 0.9, y: 10 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.9 }}
      transition={{ type: 'spring', stiffness: 350, damping: 25 }}
      className="fixed z-[9999] bg-[#233138] border border-[#2a3942] rounded-xl shadow-2xl overflow-hidden min-w-[200px]"
      style={{ left: clampedX, top: clampedY }}
    >
      <div className="px-4 py-3 border-b border-[#2a3942] bg-[#111b21]/40">
        <p className="text-[#8696a0] text-[10px] uppercase font-bold tracking-wider mb-1">Actions</p>
        <p className="text-[#e9edef] text-[11px] truncate opacity-60">
          "{messageText?.slice(0, 30)}{(messageText?.length || 0) > 30 ? '…' : ''}"
        </p>
      </div>
      <div className="py-1">
        {items.map(({ icon: Icon, label, color, action }) => (
          <motion.button
            key={label}
            whileHover={{ backgroundColor: 'rgba(255,255,255,0.05)', x: 4 }}
            whileTap={{ scale: 0.98 }}
            onClick={action}
            className="w-full flex items-center gap-3 px-4 py-3 transition-colors text-left"
          >
            <div className="w-8 h-8 rounded-full flex items-center justify-center bg-white/5" style={{ color }}>
              <Icon className="w-4 h-4 shrink-0" />
            </div>
            <span className="text-[#e9edef] text-[13px] font-medium">{label}</span>
          </motion.button>
        ))}
      </div>
    </motion.div>
  );
}
