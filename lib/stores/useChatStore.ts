import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { ParsedMessage } from '../parser/whatsappParser';
import { get, set, del } from 'idb-keyval';

export interface ChatSession {
  id: string;
  title: string;
  messages: ParsedMessage[];
  participants: string[];
  youIdentifier?: string | null;
  customWallpaper?: string;
  mediaMap: Record<string, string>;
  visibleCount: number;
  playbackSpeed: number;
  // New V5 fields
  bookmarks: string[];                       // message IDs
  contactAliases: Record<string, string>;   // originalName → alias
  isRedactionMode?: boolean;
}

interface ChatState {
  chats: Record<string, ChatSession>;
  activeChatId: string | null;
  isUploading: boolean;
  searchQuery: string;
  activeSearchIndex: number | null;
  activeLightboxFile: string | null;
  isSnapshotMode: boolean;
  selectedSnapshotIds: string[];
  isRedactionModeGlobal: boolean;
  globalSearchQuery: string;
  isWrappedOpen: boolean;
  isBookmarksPanelOpen: boolean;
  isWhatIsMode: boolean;
  isCloneEngineOpen: boolean;
  isBoxingRingOpen: boolean;
  isReceiptModalOpen: boolean;
  isTriviaGameOpen: boolean;
  isBookExporterOpen: boolean;
  isFortuneTellerOpen: boolean;
  isBingoOpen: boolean;
  isSpellingBeeOpen: boolean;

  // Existing actions
  addChatSession: (id: string, title: string, msgs: ParsedMessage[], media: Record<string, string>) => void;
  deleteChatSession: (id: string) => void;
  setTransientMediaUrl: (chatId: string, fileName: string, url: string) => void;
  setActiveChat: (id: string | null) => void;
  setUploading: (status: boolean) => void;
  resetAll: () => void;
  setSearchQuery: (query: string) => void;
  setActiveSearchIndex: (index: number | null) => void;
  incrementVisible: (amount: number) => void;
  setPlaybackSpeed: (speed: number) => void;
  setVisibleCount: (count: number) => void;
  setYouIdentifier: (identifier: string) => void;
  setCustomWallpaper: (url: string | undefined) => void;
  setActiveLightboxFile: (file: string | null) => void;
  setSnapshotMode: (enabled: boolean) => void;
  toggleSnapshotId: (id: string) => void;
  clearSnapshots: () => void;

  // New V5 actions
  toggleBookmark: (messageId: string) => void;
  setContactAlias: (originalName: string, alias: string) => void;
  toggleRedactionMode: () => void;
  setGlobalSearchQuery: (q: string) => void;
  setWrappedOpen: (open: boolean) => void;
  setBookmarksPanelOpen: (open: boolean) => void;
  toggleWhatIsMode: () => void;
  setCloneEngineOpen: (open: boolean) => void;
  setBoxingRingOpen: (open: boolean) => void;
  setReceiptModalOpen: (open: boolean) => void;
  setTriviaGameOpen: (open: boolean) => void;
  setBookExporterOpen: (open: boolean) => void;
  setFortuneTellerOpen: (open: boolean) => void;
  setBingoOpen: (open: boolean) => void;
  setSpellingBeeOpen: (open: boolean) => void;
}

// Ensure old persisted sessions always have V5 fields so no component crashes on undefined
const normalizeSession = (s: ChatSession): ChatSession => ({
  ...s,
  bookmarks: s.bookmarks ?? [],
  contactAliases: s.contactAliases ?? {},
});

const patchSession = (state: ChatState, patcher: (s: ChatSession) => Partial<ChatSession>) => {
  const active = state.activeChatId ? state.chats[state.activeChatId] : null;
  if (!active) return state;
  const normalized = normalizeSession(active);
  return {
    chats: {
      ...state.chats,
      [normalized.id]: { ...normalized, ...patcher(normalized) }
    }
  };
};

export const useChatStore = create<ChatState>()(
  persist(
    (setter) => ({
      chats: {},
      activeChatId: null,
      isUploading: false,
      searchQuery: '',
      activeSearchIndex: null,
      activeLightboxFile: null,
      isSnapshotMode: false,
      selectedSnapshotIds: [],
      isRedactionModeGlobal: false,
      globalSearchQuery: '',
      isWrappedOpen: false,
      isBookmarksPanelOpen: false,
      isWhatIsMode: false,
      isCloneEngineOpen: false,
      isBoxingRingOpen: false,
      isReceiptModalOpen: false,
      isTriviaGameOpen: false,
      isBookExporterOpen: false,
      isFortuneTellerOpen: false,
      isBingoOpen: false,
      isSpellingBeeOpen: false,

      addChatSession: (id, title, msgs, media = {}) => {
        const uniqueSenders = Array.from(new Set(msgs.map(m => m.sender).filter(s => s !== null))) as string[];
        setter((state) => ({
          chats: {
            ...state.chats,
            [id]: {
              id, title, messages: msgs, participants: uniqueSenders,
              mediaMap: media, visibleCount: msgs.length, playbackSpeed: 1,
              youIdentifier: null, bookmarks: [], contactAliases: {},
            }
          },
          activeChatId: id,
          activeSearchIndex: null,
          searchQuery: '',
          isUploading: false
        }));
      },

      deleteChatSession: (id) => setter((state) => {
        const newChats = { ...state.chats };
        delete newChats[id];
        return { chats: newChats, activeChatId: state.activeChatId === id ? null : state.activeChatId };
      }),

      setTransientMediaUrl: (chatId, fileName, url) => setter((state) => {
        const chat = state.chats[chatId];
        if (!chat) return state;
        return {
          chats: { ...state.chats, [chatId]: { ...chat, mediaMap: { ...chat.mediaMap, [fileName]: url } } }
        };
      }),

      setActiveChat: (id) => setter({ activeChatId: id, activeSearchIndex: null, searchQuery: '' }),
      setUploading: (status) => setter({ isUploading: status }),
      resetAll: () => setter({ chats: {}, activeChatId: null, searchQuery: '', activeSearchIndex: null }),
      setSearchQuery: (query) => setter({ searchQuery: query }),
      setActiveSearchIndex: (index) => setter({ activeSearchIndex: index }),

      setYouIdentifier: (identifier) => setter((state) => patchSession(state, () => ({ youIdentifier: identifier }))),
      setCustomWallpaper: (url) => setter((state) => patchSession(state, () => ({ customWallpaper: url }))),

      incrementVisible: (amount) => setter((state) => patchSession(state, (s) => ({
        visibleCount: Math.min(s.visibleCount + amount, s.messages.length)
      }))),
      setPlaybackSpeed: (speed) => setter((state) => patchSession(state, () => ({ playbackSpeed: speed }))),
      setVisibleCount: (count) => setter((state) => patchSession(state, () => ({ visibleCount: count }))),

      setActiveLightboxFile: (file) => setter({ activeLightboxFile: file }),
      setSnapshotMode: (enabled) => setter({ isSnapshotMode: enabled, selectedSnapshotIds: [] }),
      toggleSnapshotId: (id) => setter((state) => {
        const exists = state.selectedSnapshotIds.includes(id);
        return { selectedSnapshotIds: exists ? state.selectedSnapshotIds.filter(x => x !== id) : [...state.selectedSnapshotIds, id] };
      }),
      clearSnapshots: () => setter({ selectedSnapshotIds: [], isSnapshotMode: false }),

      // V5 actions
      toggleBookmark: (messageId) => setter((state) => patchSession(state, (s) => ({
        bookmarks: (s.bookmarks ?? []).includes(messageId)
          ? (s.bookmarks ?? []).filter(b => b !== messageId)
          : [...(s.bookmarks ?? []), messageId]
      }))),

      setContactAlias: (originalName, alias) => setter((state) => patchSession(state, (s) => ({
        contactAliases: { ...(s.contactAliases ?? {}), [originalName]: alias }
      }))),

      toggleRedactionMode: () => setter((state) => ({ isRedactionModeGlobal: !state.isRedactionModeGlobal })),
      setGlobalSearchQuery: (q) => setter({ globalSearchQuery: q }),
      setWrappedOpen: (open) => setter({ isWrappedOpen: open }),
      setBookmarksPanelOpen: (open) => setter({ isBookmarksPanelOpen: open }),
      toggleWhatIsMode: () => setter((state) => ({ isWhatIsMode: !state.isWhatIsMode })),
      setCloneEngineOpen: (open) => setter({ isCloneEngineOpen: open }),
      setBoxingRingOpen: (open) => setter({ isBoxingRingOpen: open }),
      setReceiptModalOpen: (open) => setter({ isReceiptModalOpen: open }),
      setTriviaGameOpen: (open) => setter({ isTriviaGameOpen: open }),
      setBookExporterOpen: (open) => setter({ isBookExporterOpen: open }),
      setFortuneTellerOpen: (open) => setter({ isFortuneTellerOpen: open }),
      setBingoOpen: (open) => setter({ isBingoOpen: open }),
      setSpellingBeeOpen: (open) => setter({ isSpellingBeeOpen: open }),
    }),

    {
      name: 'whatis-v2-storage',
      storage: createJSONStorage(() => ({
        getItem: async (name: string) => (await get(name)) || null,
        setItem: async (name: string, value: string) => await set(name, value),
        removeItem: async (name: string) => await del(name),
      })),
      partialize: (state) => {
        const persistableChats: Record<string, ChatSession> = {};
        Object.keys(state.chats).forEach(key => {
          persistableChats[key] = {
            ...state.chats[key],
            mediaMap: {},
            visibleCount: state.chats[key].messages.length,
          };
        });
        return { chats: persistableChats, activeChatId: state.activeChatId };
      }
    }
  )
);
