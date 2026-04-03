'use client';

import { useChatStore } from '@/lib/stores/useChatStore';
import { X, Bookmark, ArrowRight } from 'lucide-react';

export default function BookmarksPanel() {
  const isOpen = useChatStore(s => s.isBookmarksPanelOpen);
  const setOpen = useChatStore(s => s.setBookmarksPanelOpen);
  const activeChatId = useChatStore(s => s.activeChatId);
  const session = useChatStore(s => activeChatId ? s.chats[activeChatId] : null);
  const setActiveSearchIndex = useChatStore(s => s.setActiveSearchIndex);
  const toggleBookmark = useChatStore(s => s.toggleBookmark);
  const aliases = session?.contactAliases || {};

  if (!isOpen || !session) return null;

  const bookmarkedMessages = session.messages.filter(m => (session.bookmarks ?? []).includes(m.id));

  const jumpTo = (msgId: string) => {
    const idx = session.messages.findIndex(m => m.id === msgId);
    if (idx >= 0) {
      setActiveSearchIndex(idx);
      setTimeout(() => setActiveSearchIndex(null), 2500);
      setOpen(false);
    }
  };

  return (
    <div className="absolute inset-0 z-[100] flex justify-end pointer-events-none">
      <div className="w-[380px] h-full bg-[#111b21] border-l border-[#222d34] flex flex-col shadow-2xl pointer-events-auto">
        {/* Header */}
        <div className="h-[60px] bg-[#202c33] flex items-center px-5 gap-3 shrink-0 border-b border-[#222d34]">
          <Bookmark className="w-5 h-5 text-[#00a884]" />
          <h2 className="text-[#e9edef] font-medium flex-1">Bookmarks</h2>
          <span className="text-[#8696a0] text-sm">{bookmarkedMessages.length}</span>
          <button onClick={() => setOpen(false)} className="p-2 text-[#aebac1] hover:text-[#e9edef] rounded-full hover:bg-white/5 transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* List */}
        <div className="flex-1 overflow-y-auto custom-scrollbar">
          {bookmarkedMessages.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-center px-8 py-12 text-[#8696a0]">
              <Bookmark className="w-12 h-12 mb-4 opacity-20" />
              <p className="text-sm">No bookmarks yet.</p>
              <p className="text-xs mt-1 opacity-60">Right-click any message to bookmark it.</p>
            </div>
          ) : (
            <div className="flex flex-col divide-y divide-[#222d34]">
              {bookmarkedMessages.map(msg => {
                const senderLabel = aliases[msg.sender || ''] || msg.sender || 'System';
                return (
                  <div key={msg.id} className="flex items-start gap-3 px-4 py-3 hover:bg-[#202c33] transition-colors group">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-[#53bdeb] text-xs font-semibold truncate">{senderLabel}</span>
                        <span className="text-[#8696a0] text-[10px]">{msg.displayDate}</span>
                      </div>
                      <p className="text-[#e9edef] text-sm line-clamp-3 break-words">{msg.message || '📷 Media'}</p>
                    </div>
                    <div className="flex flex-col gap-1 shrink-0">
                      <button
                        onClick={() => jumpTo(msg.id)}
                        className="p-1.5 rounded-lg bg-[#00a884]/10 text-[#00a884] hover:bg-[#00a884]/20 transition-colors"
                        title="Jump to message"
                      >
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => toggleBookmark(msg.id)}
                        className="p-1.5 rounded-lg bg-[#f15c6d]/10 text-[#f15c6d] hover:bg-[#f15c6d]/20 transition-colors opacity-0 group-hover:opacity-100"
                        title="Remove bookmark"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
