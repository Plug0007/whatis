'use client';

import { X, User, Image as ImageIcon, Link2, Pencil, Check } from 'lucide-react';
import { getAvatarColor } from '@/lib/utils/colorGenerator';
import { useChatStore } from '@/lib/stores/useChatStore';
import { useState, useMemo } from 'react';
import { keys, del } from 'idb-keyval';

interface GroupInfoPaneProps {
  title: string;
  participants: string[];
  youIdentifier?: string | null;
  customWallpaper?: string;
  onClose: () => void;
}

export default function GroupInfoPane({ title, participants, youIdentifier, customWallpaper, onClose }: GroupInfoPaneProps) {
  const [activeTab, setActiveTab] = useState<'overview' | 'contacts' | 'media' | 'timeline'>('overview');
  const [editingName, setEditingName] = useState<string | null>(null);
  const [editValue, setEditValue] = useState('');

  const activeChatId = useChatStore(state => state.activeChatId);
  const session = useChatStore(state => activeChatId ? state.chats[activeChatId] : null);
  const setActiveLightboxFile = useChatStore(state => state.setActiveLightboxFile);
  const deleteChatSession = useChatStore(state => state.deleteChatSession);
  const setContactAlias = useChatStore(state => state.setContactAlias);

  const aliases = session?.contactAliases || {};

  const handleDeleteWorkspace = async () => {
    if (!activeChatId) return;
    if (confirm('Permanently delete this workspace and all associated media?')) {
      const allKeys = await keys();
      const promises = allKeys
        .filter(k => typeof k === 'string' && k.startsWith(`media_${activeChatId}_`))
        .map(k => del(k));
      await Promise.all(promises);
      deleteChatSession(activeChatId);
      onClose();
    }
  };

  const startEdit = (p: string) => {
    setEditingName(p);
    setEditValue(aliases[p] || p);
  };

  const commitEdit = (p: string) => {
    if (editValue.trim() && editValue.trim() !== p) {
      setContactAlias(p, editValue.trim());
    }
    setEditingName(null);
  };

  const mediaFiles = useMemo(() => {
    if (!session) return [];
    const files: string[] = [];
    session.messages.forEach(msg => {
      if (msg.type === 'media') {
        if (msg.groupedFiles) files.push(...msg.groupedFiles);
        else if (msg.fileName && !msg.fileName.match(/\.(opus|m4a|mp3)$/i)) files.push(msg.fileName);
      }
    });
    return files;
  }, [session]);

  const extractedLinks = useMemo(() => {
    if (!session) return [];
    const links: { url: string; msg: string; date: string }[] = [];
    const urlRegex = /(https?:\/\/[^\s]+|www\.[^\s]+)/g;
    session.messages.forEach(msg => {
      const matches = msg.message.match(urlRegex);
      if (matches) matches.forEach(url => links.push({ url, msg: msg.message, date: msg.displayDate || '' }));
    });
    return links;
  }, [session]);

  const tabs = [
    { id: 'overview', label: 'Overview' },
    { id: 'contacts', label: 'Contacts' },
    { id: 'timeline', label: 'Timeline Heatmap' },
    { id: 'media', label: 'Media & Links' },
  ] as const;

  return (
    <div className="flex flex-col h-full bg-[#111b21] w-full shadow-2xl border-l border-[#222d34]">
      {/* Header */}
      <div className="h-[60px] bg-[#202c33] flex items-center px-4 shrink-0 shadow-sm gap-4 border-b border-[#222d34]">
        <button onClick={onClose} className="text-[#aebac1] hover:text-[#e9edef] transition-colors p-1 rounded-full hover:bg-white/5">
          <X className="w-5 h-5" />
        </button>
        <h2 className="text-[#e9edef] font-medium text-base">Workspace Info</h2>
      </div>

      {/* Tab bar */}
      <div className="flex border-b border-[#222d34] bg-[#111b21] shrink-0">
        {tabs.map(t => (
          <button
            key={t.id}
            className={`flex-1 py-3 text-xs font-medium transition-colors ${activeTab === t.id ? 'text-[#00a884] border-b-2 border-[#00a884]' : 'text-[#8696a0] hover:bg-[#202c33]'}`}
            onClick={() => setActiveTab(t.id)}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="flex-1 overflow-y-auto custom-scrollbar">

        {/* ── OVERVIEW TAB ── */}
        {activeTab === 'overview' && (
          <>
            <div className="flex flex-col items-center justify-center py-8 bg-[#111b21] border-b border-[#222d34] mb-2">
              <div className="w-28 h-28 rounded-full bg-[#00a884] flex items-center justify-center text-white shadow-xl mb-4">
                <User className="w-14 h-14 text-[#111b21]" fill="currentColor" />
              </div>
              <h1 className="text-[#e9edef] text-xl font-normal text-center px-6 truncate w-full">{title}</h1>
              <p className="text-[#8696a0] text-sm mt-1">{participants.length} participants</p>
            </div>

            {/* Wallpaper */}
            <div className="px-6 py-4 border-b border-[#222d34]">
              <h3 className="text-[#00a884] text-xs font-medium mb-2 tracking-wide uppercase">Custom Wallpaper URL</h3>
              <input
                type="url"
                placeholder="https://images.unsplash.com/..."
                defaultValue={customWallpaper || ''}
                onBlur={(e) => useChatStore.getState().setCustomWallpaper(e.target.value || undefined)}
                className="w-full bg-[#202c33] text-[#e9edef] border border-[#222d34] rounded-lg p-2.5 outline-none focus:border-[#00a884]/50 transition-colors text-sm"
              />
            </div>

            {/* Participant list */}
            <div className="py-2">
              <div className="px-6 py-2 mb-1">
                <h3 className="text-[#8696a0] text-xs uppercase tracking-wide">{participants.length} participants</h3>
              </div>
              {participants.map(p => {
                const label = aliases[p] || p;
                return (
                  <div key={p} className="flex items-center px-6 py-3 hover:bg-[#202c33] transition-colors">
                    <div className="w-10 h-10 rounded-full flex-shrink-0 flex items-center justify-center text-white font-medium mr-3 shadow-sm" style={{ backgroundColor: getAvatarColor(p) }}>
                      {label.charAt(0).toUpperCase()}
                    </div>
                    <div className="flex-1 min-w-0 border-b border-[#222d34]/30 pb-2 pt-2">
                      <h4 className="text-[#e9edef] font-normal text-[15px] truncate">{label}</h4>
                      {aliases[p] && <p className="text-[#8696a0] text-xs truncate">{p}</p>}
                    </div>
                    {youIdentifier === p && (
                      <span className="text-[10px] text-[#00a884] bg-[#00a884]/10 px-2 py-0.5 rounded-full ml-2 shrink-0">You</span>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Danger Zone */}
            <div className="pb-8 pt-4 border-t border-[#222d34] flex justify-center mt-4">
              <button
                onClick={handleDeleteWorkspace}
                className="flex items-center gap-2 px-6 py-2.5 text-[#f15c6d] border border-[#f15c6d] rounded-lg hover:bg-[#f15c6d] hover:text-white transition-colors"
              >
                <X className="w-4 h-4" />
                <span className="font-medium text-sm">Delete Workspace</span>
              </button>
            </div>
          </>
        )}

        {/* ── CONTACTS TAB (RENAME) ── */}
        {activeTab === 'contacts' && (
          <div className="flex flex-col">
            <div className="px-5 py-4 border-b border-[#222d34] bg-[#111b21]">
              <p className="text-[#8696a0] text-xs leading-relaxed">
                Rename phone numbers or contacts to display names throughout this workspace. Changes are local only.
              </p>
            </div>
            {participants.map(p => {
              const isEditing = editingName === p;
              const label = aliases[p] || p;
              return (
                <div key={p} className="flex items-center gap-3 px-5 py-3 border-b border-[#222d34]/50 hover:bg-[#202c33] transition-colors">
                  <div className="w-10 h-10 rounded-full flex-shrink-0 flex items-center justify-center text-white text-sm font-semibold shadow-sm" style={{ backgroundColor: getAvatarColor(p) }}>
                    {label.charAt(0).toUpperCase()}
                  </div>
                  <div className="flex-1 min-w-0">
                    {isEditing ? (
                      <input
                        autoFocus
                        value={editValue}
                        onChange={e => setEditValue(e.target.value)}
                        onKeyDown={e => { if (e.key === 'Enter') commitEdit(p); if (e.key === 'Escape') setEditingName(null); }}
                        className="w-full bg-[#2a3942] text-[#e9edef] border border-[#00a884]/50 rounded-lg px-3 py-1.5 text-sm outline-none"
                      />
                    ) : (
                      <>
                        <p className="text-[#e9edef] text-sm font-medium truncate">{label}</p>
                        {aliases[p] && <p className="text-[#8696a0] text-xs truncate mt-0.5">{p}</p>}
                      </>
                    )}
                  </div>
                  {isEditing ? (
                    <button onClick={() => commitEdit(p)} className="p-1.5 text-[#00a884] hover:bg-[#00a884]/10 rounded-full transition-colors shrink-0">
                      <Check className="w-4 h-4" />
                    </button>
                  ) : (
                    <button onClick={() => startEdit(p)} className="p-1.5 text-[#8696a0] hover:text-[#e9edef] hover:bg-white/5 rounded-full transition-colors shrink-0">
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* ── MEDIA & LINKS TAB ── */}
        {activeTab === 'media' && (
          <div className="flex flex-col">
            <div className="p-4 border-b border-[#222d34]">
              <h3 className="text-[#e9edef] text-sm flex items-center gap-2"><ImageIcon className="w-4 h-4" /> Media ({mediaFiles.length})</h3>
            </div>
            <div className="grid grid-cols-3 gap-1 p-1">
              {mediaFiles.map((fname, idx) => {
                const url = session?.mediaMap[fname];
                return (
                  <div key={idx} className="aspect-square bg-[#202c33] cursor-pointer hover:opacity-80 transition-opacity flex items-center justify-center overflow-hidden" onClick={() => setActiveLightboxFile(fname)}>
                    {url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={url} alt={fname} className="w-full h-full object-cover" />
                    ) : (
                      <span className="text-[10px] text-center text-[#8696a0]">📷 {fname.slice(0, 10)}</span>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="mt-4 p-4 border-y border-[#222d34]">
              <h3 className="text-[#e9edef] text-sm flex items-center gap-2"><Link2 className="w-4 h-4" /> Links ({extractedLinks.length})</h3>
            </div>
            <div className="flex flex-col pt-2 pb-6 px-4 gap-3">
              {extractedLinks.map((link, idx) => (
                <a key={idx} href={link.url.startsWith('http') ? link.url : `https://${link.url}`} target="_blank" rel="noopener noreferrer" className="flex flex-col hover:bg-[#202c33] p-3 rounded-lg transition-colors border border-[#222d34]">
                  <span className="text-[#53bdeb] text-sm truncate">{link.url}</span>
                  <span className="text-[#8696a0] text-xs mt-1 truncate">{link.msg}</span>
                  <span className="text-[#8696a0] text-[10px] mt-2 block">{link.date}</span>
                </a>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
