'use client';

import { useChatStore } from '@/lib/stores/useChatStore';
import PlaybackControls from '../playback/PlaybackControls';
import VirtualizedMessageList from './VirtualizedMessageList';
import Dropzone from '../upload/Dropzone';
import GroupInfoPane from './GroupInfoPane';
import SearchBar from './SearchBar';
import AnalyticsDashboard from '../analytics/AnalyticsDashboard';
import ExportButton from '../export/ExportButton';
import MediaLightbox from '../lightbox/MediaLightbox';
import SnapshotToolbar from './SnapshotToolbar';
import MediaHydrator from './MediaHydrator';
import BookmarksPanel from './BookmarksPanel';
import ChatWrapped from './ChatWrapped';
import CloneEngine from './CloneEngine';
import BoxingRing from './BoxingRing';
import ReceiptGenerator from './ReceiptGenerator';
import TriviaGame from './TriviaGame';
import BookExporter from './BookExporter';
import WhatIsWidgetPanel from './WhatIsWidgetPanel';
import FortuneTeller from './FortuneTeller';
import BingoCard from './BingoCard';
import SpellingBee from './SpellingBee';
import PerspectiveButton from './PerspectiveButton';
import MobileToolsMenu from './MobileToolsMenu';
import {
  MessageSquare, MoreVertical, Plus, BarChart2, Camera,
  Trash2, Bookmark, EyeOff, Eye, Sparkles, Search, Ghost, Bot, Swords, Receipt, Dices, BookOpen, Wand2, Menu
} from 'lucide-react';
import { useState } from 'react';
import { keys, del } from 'idb-keyval';

export default function ChatLayout() {
  const chats = useChatStore(state => state.chats);
  const activeChatId = useChatStore(state => state.activeChatId);
  const setActiveChat = useChatStore(state => state.setActiveChat);
  const [isInfoOpen, setIsInfoOpen] = useState(false);
  const [isAnalyticsOpen, setIsAnalyticsOpen] = useState(false);
  const [globalSearchText, setGlobalSearchText] = useState('');
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [isMobileToolsOpen, setIsMobileToolsOpen] = useState(false);
  const {
    isSnapshotMode, setSnapshotMode, deleteChatSession,
    isRedactionModeGlobal, toggleRedactionMode,
    isWrappedOpen, setWrappedOpen,
    isBookmarksPanelOpen, setBookmarksPanelOpen,
    isWhatIsMode, toggleWhatIsMode,
    isCloneEngineOpen, setCloneEngineOpen,
    isBoxingRingOpen, setBoxingRingOpen,
    isReceiptModalOpen, setReceiptModalOpen,
    isTriviaGameOpen, setTriviaGameOpen,
    isBookExporterOpen, setBookExporterOpen,
    isFortuneTellerOpen, setFortuneTellerOpen,
    isBingoOpen, setBingoOpen,
    isSpellingBeeOpen, setSpellingBeeOpen,
    setActiveSearchIndex
  } = useChatStore();

  const handleDeleteChat = async (e: React.MouseEvent, chatId: string) => {
    e.stopPropagation();
    if (!confirm('Permanently delete this workspace and all its media from storage?')) return;
    const allKeys = await keys();
    const toDelete = allKeys.filter(k => typeof k === 'string' && k.startsWith(`media_${chatId}_`));
    await Promise.all(toDelete.map(k => del(k)));
    deleteChatSession(chatId);
  };

  const activeSession = activeChatId ? chats[activeChatId] : null;
  const bookmarkCount = activeSession?.bookmarks?.length || 0;

  // Filter chats by global search
  const filteredChats = globalSearchText.trim()
    ? Object.values(chats).filter(c =>
        c.title.toLowerCase().includes(globalSearchText.toLowerCase()) ||
        c.messages.some(m => m.message?.toLowerCase().includes(globalSearchText.toLowerCase()))
      )
    : Object.values(chats);

  return (
    <div className={`flex h-[100dvh] w-full overflow-hidden relative transition-all duration-700 ${isWhatIsMode ? 'bg-gradient-to-br from-[#1a0b2e] via-[#0f1b29] to-[#042f2e]' : 'bg-[#0b141a]'}`}>
      <SnapshotToolbar />
      <MediaHydrator />
      <ChatWrapped />
      {isCloneEngineOpen && <CloneEngine onClose={() => setCloneEngineOpen(false)} />}
      {isBoxingRingOpen && <BoxingRing onClose={() => setBoxingRingOpen(false)} />}
      {isReceiptModalOpen && <ReceiptGenerator onClose={() => setReceiptModalOpen(false)} />}
      {isTriviaGameOpen && <TriviaGame onClose={() => setTriviaGameOpen(false)} />}
      {isBookExporterOpen && <BookExporter onClose={() => setBookExporterOpen(false)} />}
      {isFortuneTellerOpen && <FortuneTeller onClose={() => setFortuneTellerOpen(false)} />}
      {isBingoOpen && <BingoCard onClose={() => setBingoOpen(false)} />}
      {isSpellingBeeOpen && <SpellingBee onClose={() => setSpellingBeeOpen(false)} />}

      {/* MOBILE SIDEBAR BACKDROP */}
      {isMobileSidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/60 backdrop-blur-sm md:hidden"
          onClick={() => setIsMobileSidebarOpen(false)}
        />
      )}

      {/* LEFT SIDEBAR — drawer on mobile, static on desktop */}
      <div className={`
        fixed md:relative inset-y-0 left-0 z-40 md:z-20
        flex flex-col border-r border-[#222d34] shadow-xl
        transition-transform duration-300 ease-in-out
        w-[85vw] sm:w-[340px] md:w-[30%] md:min-w-[280px] md:max-w-[400px]
        ${isMobileSidebarOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}
        ${isWhatIsMode ? 'bg-black/80 backdrop-blur-xl md:bg-black/40' : 'bg-[#111b21]'}
      `}>
        {/* Sidebar Header */}
        <div className={`h-[60px] border-b border-[#222d34] flex items-center justify-between px-4 shrink-0 ${isWhatIsMode ? 'bg-transparent' : 'bg-panel-header-background'}`}>
          <h2 className="text-[#e9edef] font-medium text-lg tracking-wide">WhatIs</h2>
          <div className="flex items-center gap-1">
            <button
              className="text-[#aebac1] hover:text-[#e9edef] hover:bg-[#202c33] transition-colors p-2 rounded-full"
              onClick={() => setActiveChat(null)}
              title="Upload new chat"
            >
              <Plus className="w-5 h-5" />
            </button>
            {/* Close drawer on mobile */}
            <button
              className="md:hidden text-[#aebac1] hover:text-white p-2 rounded-full hover:bg-white/10 transition-colors"
              onClick={() => setIsMobileSidebarOpen(false)}
            >
              <MessageSquare className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Dynamic Sidebar Content */}
        {isWhatIsMode ? (
          <WhatIsWidgetPanel />
        ) : (
          <>
            {/* Global Search */}
            <div className="px-3 py-2 border-b border-[#222d34] bg-[#111b21]">
              <div className="flex items-center gap-2 bg-[#202c33] rounded-lg px-3 py-2">
                <Search className="w-4 h-4 text-[#8696a0] shrink-0" />
                <input
                  value={globalSearchText}
                  onChange={e => setGlobalSearchText(e.target.value)}
                  placeholder="Search all workspaces…"
                  className="flex-1 bg-transparent text-[#e9edef] text-sm outline-none placeholder-[#8696a0]"
                />
              </div>
            </div>

            {/* Chat Search (within active chat) */}
            <SearchBar />

            {/* List of Chats */}
            <div className="flex-1 overflow-y-auto bg-[#111b21] custom-scrollbar overflow-x-hidden">
              {Object.values(chats).length === 0 && (
                <div className="flex flex-col items-center justify-center h-full text-center px-6 py-16 text-[#8696a0]">
                  <MessageSquare className="w-12 h-12 mb-4 opacity-20" />
                  <p className="text-sm leading-relaxed">No workspaces yet.<br />Upload a chat export to get started.</p>
                </div>
              )}
              {filteredChats.reverse().map((chat) => {
                const lastMsg = chat.messages.filter(m => m.type !== 'system').slice(-1)[0];
                return (
                  <div
                    key={chat.id}
                    onClick={() => setActiveChat(chat.id)}
                    className={`flex items-center px-3 py-3 w-full cursor-pointer transition-colors group relative ${activeChatId === chat.id ? 'bg-[#2a3942]' : 'hover:bg-[#202c33]'}`}
                  >
                    <div className="w-12 h-12 rounded-full flex-shrink-0 bg-[#00a884] flex items-center justify-center text-white mr-3 shadow-sm group-hover:scale-105 transition-transform shrink-0">
                      <MessageSquare className="w-6 h-6 text-[#111b21]" fill="currentColor" />
                    </div>
                    <div className="flex-1 min-w-0 pr-1 border-b border-[#222d34]/60 pb-3 pt-1">
                      <h3 className="text-[#e9edef] font-normal truncate text-[16px] leading-tight mb-0.5">{chat.title}</h3>
                      <p className="text-[#8696a0] text-xs truncate">
                        {lastMsg ? (lastMsg.sender ? `${lastMsg.sender.split(' ')[0]}: ` : '') + (lastMsg.message?.slice(0, 40) || '📷') : `${chat.messages.length.toLocaleString()} messages`}
                      </p>
                    </div>
                    <button
                      onClick={(e) => handleDeleteChat(e, chat.id)}
                      title="Delete workspace"
                      className="opacity-0 group-hover:opacity-100 transition-all ml-1 p-2 rounded-full text-[#8696a0] hover:text-[#f15c6d] hover:bg-[#f15c6d]/10 shrink-0"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>

      {/* MAIN VIEWPORT */}
      <div className={`flex-1 relative flex flex-col h-full w-full min-w-0 overflow-hidden transition-colors duration-500 ${isWhatIsMode ? 'bg-transparent' : 'bg-[#0b141a]'}`}>
        {!activeSession ? (
          <div className="flex-1 flex w-full h-full relative z-10">
            <Dropzone />
          </div>
        ) : (
          <>
            {/* ─── MOBILE HEADER (visible only on sm screens) ─── */}
            <div className={`h-[60px] flex md:hidden items-center px-3 shrink-0 z-20 sticky top-0 gap-2 transition-colors duration-500 ${isWhatIsMode ? 'bg-black/30 backdrop-blur-md border-b border-white/10' : 'bg-[#202c33]'}`}>
              {/* Hamburger */}
              <button onClick={() => setIsMobileSidebarOpen(true)}
                className="p-2 rounded-full text-[#aebac1] hover:text-white active:bg-white/10 transition-colors shrink-0">
                <Menu className="w-5 h-5" />
              </button>

              {/* Avatar + Title */}
              <button onClick={() => setIsInfoOpen(true)} className="flex items-center gap-2.5 flex-1 min-w-0 text-left py-1">
                <div className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${isWhatIsMode ? 'bg-gradient-to-br from-[#9f7aea] to-[#ed64a6]' : 'bg-[#00a884]'}`}>
                  {isWhatIsMode ? <Ghost className="w-4 h-4 text-white" /> : <MessageSquare className="w-4 h-4 text-[#111b21]" fill="currentColor" />}
                </div>
                <div className="min-w-0">
                  <h2 className="text-[#e9edef] font-semibold text-sm truncate leading-tight">{activeSession.title}</h2>
                  {isWhatIsMode && <span className="text-[9px] font-black uppercase tracking-widest bg-gradient-to-r from-[#9f7aea] to-[#ed64a6] bg-clip-text text-transparent">NUTTY MODE ON 🔥</span>}
                </div>
              </button>

              {/* WhatIs pill on mobile */}
              <button onClick={toggleWhatIsMode}
                className={`shrink-0 p-2 md:hidden rounded-full transition-all ${isWhatIsMode ? 'text-[#ed64a6]' : 'text-[#8696a0]'}`}>
                <Ghost className="w-5 h-5" />
              </button>

              {/* ⋮ More button opens bottom sheet */}
              <button 
                onClick={() => setIsMobileToolsOpen(true)}
                className={`p-2 rounded-full active:bg-white/10 transition-colors shrink-0 ${isMobileToolsOpen ? 'text-white' : 'text-[#aebac1]'}`}
              >
                <MoreVertical className="w-5 h-5" />
              </button>
            </div>

            {/* ─── DESKTOP HEADER (hidden on mobile) ─── */}
            <div className={`h-[60px] hidden md:flex items-center px-4 shrink-0 border-l border-[#222d34] z-20 sticky top-0 shadow-sm gap-2 transition-colors duration-500 ${isWhatIsMode ? 'bg-black/20 backdrop-blur-md border-b border-[#222d34]/50' : 'bg-panel-header-background'}`}>
              {/* Mobile hamburger */}
              <button
                onClick={() => setIsMobileSidebarOpen(true)}
                className="md:hidden p-2 rounded-full text-[#aebac1] hover:text-white hover:bg-white/10 transition-colors shrink-0 mr-1"
              >
                <MessageSquare className="w-5 h-5" />
              </button>
              <div className="w-8 h-8 md:w-10 md:h-10 rounded-full bg-[#00a884] text-[#111b21] flex items-center justify-center mr-1 md:mr-2 shrink-0">
                <MessageSquare className="w-4 h-4 md:w-5 md:h-5" fill="currentColor" />
              </div>
              <div onClick={() => setIsInfoOpen(true)} className="flex-1 overflow-hidden cursor-pointer hover:bg-white/5 px-2 py-1 rounded-md transition-colors select-none min-w-0">
                <h2 className="text-[#e9edef] font-medium text-sm md:text-[16px] truncate">{activeSession.title}</h2>
                <p className="text-[#8696a0] text-xs truncate hidden sm:block">
                  {activeSession.participants.slice(0, 3).join(', ')}{activeSession.participants.length > 3 ? ` +${activeSession.participants.length - 3}` : ''}
                </p>
              </div>

              {/* Perspective Button */}
              <PerspectiveButton />

              <div className="flex items-center text-[#aebac1] gap-0.5 md:gap-1 px-1 md:px-2 border-l border-[#222d34] pl-2 md:pl-3 ml-1 shrink-0 overflow-x-auto no-scrollbar">
                {/* Playback - Desktop only */}
                <div className="hidden md:block">
                  <PlaybackControls />
                </div>
                {/* Chat Wrapped */}
                <button
                  onClick={() => setWrappedOpen(true)}
                  className="hover:text-[#ffed4a] transition-colors p-1.5 md:p-2 rounded-full hover:bg-white/5"
                  title="Chat Wrapped ✨"
                >
                  <Sparkles className="w-4 h-4 md:w-5 md:h-5" />
                </button>
                {/* WhatIs Mode Toggle */}
                <button
                  onClick={toggleWhatIsMode}
                  className={`transition-all duration-300 flex items-center gap-1 md:gap-1.5 px-2 md:px-3 py-1 md:py-1.5 rounded-full border shadow-sm mx-0.5 md:mx-1 ${isWhatIsMode ? 'bg-gradient-to-r from-[#9f7aea] to-[#ed64a6] text-white border-transparent' : 'bg-[#202c33] text-[#8696a0] hover:text-[#e9edef] border-[#2a3942]'}`}
                  title="Toggle WhatIs Mode"
                >
                  <Ghost className="w-3.5 h-3.5 md:w-4 md:h-4" />
                  <span className="text-[9px] md:text-[10px] font-black uppercase tracking-wider hidden sm:inline">{isWhatIsMode ? 'NUTTY' : 'OFF'}</span>
                </button>
                {/* Clone Engine (Only in WhatIsMode) */}
                {isWhatIsMode && (
                  <>
                    <button
                      onClick={() => {
                        if (activeSession) {
                           setActiveSearchIndex(Math.floor(Math.random() * activeSession.messages.length));
                        }
                      }}
                      className="transition-colors p-2 rounded-full text-[#ffd700] hover:bg-white/5 animate-pulse"
                      title="Memory Roulette (Jump to random date)"
                    >
                      <Dices className="w-5 h-5" />
                    </button>
                    <button
                      onClick={() => setCloneEngineOpen(true)}
                      className="transition-colors p-2 rounded-full text-[#ed64a6] hover:bg-white/5"
                      title="Clone Engine AI"
                    >
                      <Bot className="w-5 h-5" />
                    </button>
                    <button
                      onClick={() => setBoxingRingOpen(true)}
                      className="transition-colors p-2 rounded-full text-[#ff4500] hover:bg-white/5"
                      title="Boxing Ring (Argument Analyzer)"
                    >
                      <Swords className="w-5 h-5" />
                    </button>
                    <button
                      onClick={() => setReceiptModalOpen(true)}
                      className="transition-colors p-2 rounded-full text-white hover:bg-white/5"
                      title="CVS Crime Receipt Generator"
                    >
                      <Receipt className="w-5 h-5" />
                    </button>
                    <button
                      onClick={() => setFortuneTellerOpen(true)}
                      className="transition-colors p-2 rounded-full text-purple-400 hover:bg-white/5"
                      title="Fortune Teller – Predict next texts!"
                    >
                      <Wand2 className="w-5 h-5" />
                    </button>
                  </>
                )}
                {/* Bookmarks */}
                <button
                  onClick={() => setBookmarksPanelOpen(!isBookmarksPanelOpen)}
                  className={`relative transition-colors p-2 rounded-full hover:bg-white/5 ${isBookmarksPanelOpen ? 'text-[#00a884]' : 'hover:text-[#00a884]'}`}
                  title="Bookmarks"
                >
                  <Bookmark className="w-5 h-5" />
                  {bookmarkCount > 0 && (
                    <span className="absolute -top-0.5 -right-0.5 bg-[#00a884] text-white text-[9px] rounded-full w-4 h-4 flex items-center justify-center font-bold">
                      {bookmarkCount > 9 ? '9+' : bookmarkCount}
                    </span>
                  )}
                </button>
                {/* Redaction */}
                <button
                  onClick={toggleRedactionMode}
                  className={`transition-colors p-2 rounded-full hover:bg-white/5 ${isRedactionModeGlobal ? 'text-[#f56565]' : 'hover:text-[#f56565]'}`}
                  title={isRedactionModeGlobal ? 'Redaction ON — click to disable' : 'Privacy Redaction Mode'}
                >
                  {isRedactionModeGlobal ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
                {/* Snapshot */}
                <button
                  onClick={() => setSnapshotMode(!isSnapshotMode)}
                  className={`transition-colors p-2 rounded-full hover:bg-white/5 ${isSnapshotMode ? 'text-[#00a884]' : 'hover:text-[#00a884]'}`}
                  title="PDF Snapshot Mode"
                >
                  <Camera className="w-5 h-5" />
                </button>
                {/* Book Exporter */}
                <button
                  onClick={() => setBookExporterOpen(true)}
                  className="hover:text-[#00a884] transition-colors p-2 rounded-full hover:bg-white/5"
                  title="Export Chat as a Book"
                >
                  <BookOpen className="w-5 h-5" />
                </button>
                {/* Analytics */}
                <button
                  onClick={() => setIsAnalyticsOpen(true)}
                  className="hover:text-[#00a884] transition-colors p-2 rounded-full hover:bg-white/5"
                  title="Analytics"
                >
                  <BarChart2 className="w-5 h-5" />
                </button>
                <ExportButton />
                <button className="hover:text-[#e9edef] transition-colors p-2 rounded-full hover:bg-white/5">
                  <MoreVertical className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Messages Area */}
            <div id="chat-scroll-viewport" className="flex-1 relative z-10 bg-[#0b141a] overflow-hidden">
              <div
                className="absolute inset-0 pointer-events-none z-0"
                style={{
                  backgroundImage: `url("${activeSession?.customWallpaper || '/wa-doodle.jpg'}")`,
                  backgroundRepeat: 'no-repeat',
                  backgroundSize: 'cover',
                  backgroundPosition: 'center',
                  opacity: activeSession?.customWallpaper ? 1 : 0.8
                }}
              />
              <VirtualizedMessageList />
            </div>{/* end desktop header */}

            {/* Mobile Tools Bottom Sheet */}
            <MobileToolsMenu
              isOpen={isMobileToolsOpen}
              onClose={() => setIsMobileToolsOpen(false)}
              isWhatIsMode={isWhatIsMode}
              toggleWhatIsMode={toggleWhatIsMode}
              activeSessionExists={!!activeSession}
              onBookmarks={() => setBookmarksPanelOpen(!isBookmarksPanelOpen)}
              onWrapped={() => setWrappedOpen(true)}
              onAnalytics={() => setIsAnalyticsOpen(true)}
              onSnapshot={() => setSnapshotMode(!isSnapshotMode)}
              onBook={() => setBookExporterOpen(true)}
              onRedaction={toggleRedactionMode}
              isRedactionOn={isRedactionModeGlobal}
              isSnapshotOn={isSnapshotMode}
              isBookmarksOn={isBookmarksPanelOpen}
              bookmarkCount={bookmarkCount}
              onMemoryRoulette={() => { 
                if (activeSession) { 
                  const randomIndex = Math.floor(Math.random() * activeSession.messages.length);
                  useChatStore.getState().setActiveSearchIndex(randomIndex); 
                  setIsMobileToolsOpen(false); 
                } 
              }}
              onCloneEngine={() => setCloneEngineOpen(true)}
              onBoxingRing={() => setBoxingRingOpen(true)}
              onReceipt={() => setReceiptModalOpen(true)}
              onFortuneTeller={() => setFortuneTellerOpen(true)}
            />

            {/* Bookmarks Panel overlay */}
            {isBookmarksPanelOpen && <BookmarksPanel />}
          </>
        )}
      </div>

      {/* ANALYTICS OVERLAY */}
      {isAnalyticsOpen && activeSession && (
        <AnalyticsDashboard
          messages={activeSession.messages}
          participants={activeSession.participants}
          onClose={() => setIsAnalyticsOpen(false)}
        />
      )}

      {/* RIGHT INFO SIDEBAR — full overlay on mobile, drawer on desktop */}
      {isInfoOpen && activeSession && (
        <div className="fixed md:relative inset-0 md:inset-auto z-50 md:z-30 md:w-[30%] md:min-w-[280px] md:max-w-[400px] transition-all">
          <GroupInfoPane
            title={activeSession.title}
            participants={activeSession.participants}
            youIdentifier={activeSession.youIdentifier}
            customWallpaper={activeSession.customWallpaper}
            onClose={() => setIsInfoOpen(false)}
          />
        </div>
      )}

      {/* THEATER LIGHTBOX */}
      <MediaLightbox />
    </div>
  );
}
