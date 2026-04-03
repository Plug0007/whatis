'use client';

import { useChatStore } from '@/lib/stores/useChatStore';
import { Search, X, ChevronUp, ChevronDown } from 'lucide-react';
import { useState, useEffect } from 'react';

export default function SearchBar() {
  const activeChatId = useChatStore(state => state.activeChatId);
  const chats = useChatStore(state => state.chats);
  const activeSession = activeChatId ? chats[activeChatId] : null;

  const searchQuery = useChatStore(state => state.searchQuery);
  const setSearchQuery = useChatStore(state => state.setSearchQuery);
  const setActiveSearchIndex = useChatStore(state => state.setActiveSearchIndex);
  
  const [localQuery, setLocalQuery] = useState(searchQuery);
  const [matchIndices, setMatchIndices] = useState<number[]>([]);
  const [currentMap, setCurrentMap] = useState(-1);

  // Debounced, high-performance search logic scaling over 50,000 array items
  useEffect(() => {
    const handler = setTimeout(() => {
       setSearchQuery(localQuery);
       if (!localQuery || !activeSession) {
          setMatchIndices([]);
          setCurrentMap(-1);
          setActiveSearchIndex(null);
          return;
       }
       const lowerQ = localQuery.toLowerCase();
       const matches: number[] = [];
       // Fast linear pointer scan across document
       for(let i=0; i<activeSession.messages.length; i++) {
          if (activeSession.messages[i].message.toLowerCase().includes(lowerQ)) {
             matches.push(i);
          }
       }
       setMatchIndices(matches);
       if (matches.length > 0) {
          setCurrentMap(0);
          setActiveSearchIndex(matches[0]);
       } else {
          setCurrentMap(-1);
       }
    }, 200); // 200ms debounce
    return () => clearTimeout(handler);
  }, [localQuery, activeSession, setSearchQuery, setActiveSearchIndex]);

  const handleNext = () => {
     if (matchIndices.length === 0) return;
     const next = (currentMap + 1) % matchIndices.length;
     setCurrentMap(next);
     setActiveSearchIndex(matchIndices[next]);
  }

  const handlePrev = () => {
     if (matchIndices.length === 0) return;
     const prev = (currentMap - 1 + matchIndices.length) % matchIndices.length;
     setCurrentMap(prev);
     setActiveSearchIndex(matchIndices[prev]);
  }

  const handleClear = () => {
     setLocalQuery('');
     setMatchIndices([]);
     setCurrentMap(-1);
     setActiveSearchIndex(null);
  }

  // Hide SearchBar if no workspace loaded
  if (!activeSession) return null;

  return (
    <div className="px-3 py-2 border-b border-[#222d34] bg-[#111b21] z-20">
      <div className="flex items-center bg-[#202c33] rounded-lg px-3 py-1.5 focus-within:bg-[#2a3942] transition-colors border border-transparent focus-within:border-[#00a884]/30">
        <Search className="w-5 h-5 text-[#8696a0] mr-3 shrink-0" />
        <input 
          type="text"
          value={localQuery}
          onChange={(e) => setLocalQuery(e.target.value)}
          placeholder={`Search ${activeSession.messages.length} messages...`}
          className="bg-transparent border-none outline-none text-[#e9edef] text-[15px] w-full font-light"
        />
        {localQuery && (
           <div className="flex items-center gap-2 ml-2shrink-0 min-w-max">
             <span className="text-[#8696a0] text-xs font-mono mr-1">
               {matchIndices.length > 0 ? `${currentMap + 1} of ${matchIndices.length}` : '0 of 0'}
             </span>
             <button onClick={handlePrev} className="text-[#aebac1] hover:text-[#00a884] p-0.5 transition-colors"><ChevronUp className="w-5 h-5" /></button>
             <button onClick={handleNext} className="text-[#aebac1] hover:text-[#00a884] p-0.5 transition-colors"><ChevronDown className="w-5 h-5" /></button>
             <button onClick={handleClear} className="text-[#aebac1] hover:text-red-400 p-0.5 transition-colors ml-1"><X className="w-4 h-4" /></button>
           </div>
        )}
      </div>
    </div>
  )
}
