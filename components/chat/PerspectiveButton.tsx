'use client';

import { useState, useRef, useEffect } from 'react';
import { UserCircle2, CheckCircle2, ChevronDown } from 'lucide-react';
import { useChatStore } from '@/lib/stores/useChatStore';
import { getAvatarColor } from '@/lib/utils/colorGenerator';

export default function PerspectiveButton() {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  const activeChatId = useChatStore(s => s.activeChatId);
  const session = useChatStore(s => activeChatId ? s.chats[activeChatId] : null);
  const setYouIdentifier = useChatStore(s => s.setYouIdentifier);

  const youIdentifier = session?.youIdentifier;
  const participants = session?.participants || [];
  const aliases = session?.contactAliases || {};

  // Auto-detect label
  const currentLabel = youIdentifier
    ? (aliases[youIdentifier] || youIdentifier.split(' ')[0])
    : 'Auto';

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  if (!session) return null;

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen(o => !o)}
        className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#2a3942] hover:bg-[#3a4a52] border border-[#3a4a52] transition-all text-sm text-[#e9edef]"
        title="Switch perspective"
      >
        <UserCircle2 className="w-4 h-4 text-[#00a884]" />
        <span className="max-w-[90px] truncate">{currentLabel}</span>
        <ChevronDown className={`w-3.5 h-3.5 text-[#8696a0] transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div className="absolute top-full mt-2 right-0 bg-[#233138] border border-[#2a3942] rounded-xl shadow-2xl z-[200] min-w-[220px] overflow-hidden">
          <div className="px-4 py-3 border-b border-[#2a3942]">
            <p className="text-[#8696a0] text-xs font-medium uppercase tracking-wider">Viewing as</p>
            <p className="text-[#e9edef] text-xs mt-0.5">Messages from this person appear on the right in green</p>
          </div>

          <div className="py-1 max-h-[260px] overflow-y-auto">
            {/* Auto-detect option */}
            <button
              onClick={() => { setYouIdentifier(''); setOpen(false); }}
              className={`w-full flex items-center gap-3 px-4 py-2.5 hover:bg-[#2a3942] transition-colors text-left ${!youIdentifier ? 'bg-[#2a3942]/50' : ''}`}
            >
              <div className="w-8 h-8 rounded-full bg-[#8696a0]/20 flex items-center justify-center shrink-0">
                <UserCircle2 className="w-4 h-4 text-[#8696a0]" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-[#e9edef] text-sm font-medium">Auto-detect</p>
                <p className="text-[#8696a0] text-xs truncate">Let WhatIs guess</p>
              </div>
              {!youIdentifier && <CheckCircle2 className="w-4 h-4 text-[#00a884] shrink-0" />}
            </button>

            {/* Each participant */}
            {participants.map(p => {
              const label = aliases[p] || p;
              const selected = youIdentifier === p;
              return (
                <button
                  key={p}
                  onClick={() => { setYouIdentifier(p); setOpen(false); }}
                  className={`w-full flex items-center gap-3 px-4 py-2.5 hover:bg-[#2a3942] transition-colors text-left ${selected ? 'bg-[#2a3942]/50' : ''}`}
                >
                  <div
                    className="w-8 h-8 rounded-full flex items-center justify-center text-white text-sm font-semibold shrink-0"
                    style={{ backgroundColor: getAvatarColor(p) }}
                  >
                    {(aliases[p] || p).charAt(0).toUpperCase()}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-[#e9edef] text-sm font-medium truncate">{label}</p>
                    {aliases[p] && <p className="text-[#8696a0] text-xs truncate">{p}</p>}
                  </div>
                  {selected && <CheckCircle2 className="w-4 h-4 text-[#00a884] shrink-0" />}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
