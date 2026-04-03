'use client';

import { useChatStore } from '@/lib/stores/useChatStore';
import { useState, useMemo, useEffect } from 'react';
import { X, BookOpen, Printer } from 'lucide-react';
import { motion } from 'framer-motion';

export default function BookExporter({ onClose }: { onClose: () => void }) {
  const activeChatId = useChatStore(s => s.activeChatId);
  const session = useChatStore(s => activeChatId ? s.chats[activeChatId] : null);

  const [isPreparing, setIsPreparing] = useState(true);

  // Group messages into chapters by Month and Year
  const chapters = useMemo(() => {
    if (!session) return [];
    const grouped: Record<string, any[]> = {};
    
    session.messages.forEach(m => {
        if (m.type === 'system') return;
        try {
            const d = new Date(m.timestamp.replace(/(\w+),\s*(\d+)\s+(\w+)\s+(\d+)/, '$3 $2 $4'));
            if (isNaN(d.getTime())) return;
            // Format: "January 2024"
            const chapterKey = d.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
            if (!grouped[chapterKey]) grouped[chapterKey] = [];
            grouped[chapterKey].push(m);
        } catch {}
    });

    return Object.entries(grouped).map(([title, messages]) => ({ title, messages }));
  }, [session]);

  useEffect(() => {
     // Give react a moment to mount the massive DOM before revealing
     setTimeout(() => setIsPreparing(false), 800);
  }, []);

  if (!session) return null;

  return (
    <div className="fixed inset-0 z-[1000] flex items-center justify-center bg-white text-black overflow-hidden font-serif">
      
      {/* Non-printable Control Header */}
      <div className="fixed top-0 left-0 w-full bg-[#111b21] text-white p-4 flex justify-between items-center z-50 print:hidden shadow-lg border-b border-[#222d34]">
         <div className="flex items-center gap-3">
             <BookOpen className="w-5 h-5 text-[#00a884]" />
             <h2 className="font-sans font-bold">The Book Exporter</h2>
             <span className="bg-[#202c33] text-xs px-2 py-1 rounded hidden md:block">
                 {chapters.length} Chapters • {session.messages.length.toLocaleString()} Messages
             </span>
         </div>
         <div className="flex gap-3">
             <button 
                 onClick={() => window.print()}
                 disabled={isPreparing}
                 className="flex items-center gap-2 bg-[#00a884] hover:bg-[#00c59b] text-black px-4 py-2 rounded-lg font-bold transition-colors disabled:opacity-50"
             >
                 <Printer className="w-4 h-4" /> {isPreparing ? 'Formatting...' : 'Print to PDF'}
             </button>
             <button 
                 onClick={onClose}
                 className="flex items-center justify-center w-10 h-10 bg-[#202c33] hover:bg-[#f15c6d] text-white rounded-lg transition-colors"
             >
                 <X className="w-5 h-5" />
             </button>
         </div>
      </div>

      {isPreparing ? (
          <div className="flex flex-col items-center justify-center gap-4 mt-16 print:hidden">
              <div className="w-12 h-12 border-4 border-gray-200 border-t-[#00a884] rounded-full animate-spin"></div>
              <p className="font-sans text-gray-500">Typesetting your book... this might take a moment.</p>
          </div>
      ) : (
          <div className="w-full h-full overflow-y-auto bg-gray-100 pt-24 pb-20 px-4 md:px-8 print:p-0 print:bg-white custom-scrollbar">
              
              {/* Typeset Book Container */}
              <div className="max-w-[1000px] mx-auto bg-white shadow-2xl print:shadow-none print:max-w-none">
                 
                 {/* Title Page */}
                 <div className="flex flex-col items-center justify-center min-h-[900px] border-b border-gray-200 print:break-after-page px-10 text-center">
                    <h4 className="text-gray-400 uppercase tracking-[0.3em] mb-12">The Complete History</h4>
                    <h1 className="text-6xl md:text-8xl font-black tracking-tighter mb-8 leading-none">
                        {session.title || "The Group Chat"}
                    </h1>
                    <div className="w-32 border-t-2 border-black mb-12"></div>
                    <p className="text-xl text-gray-600 mb-2">A timeline of events</p>
                    <p className="text-sm text-gray-400">Featuring: {session.participants.join(', ')}</p>
                 </div>

                 {/* Chapters */}
                 <div className="p-8 md:p-16 text-black columns-1 md:columns-2 gap-12 print:columns-2">
                     {chapters.map((chapter, i) => (
                         <div key={i} className="mb-12 break-inside-avoid shadow-sm p-4 border border-gray-100 rounded print:border-none print:p-0 print:shadow-none">
                             <h2 className="text-2xl font-bold border-b border-black pb-2 mb-6 uppercase tracking-widest break-after-avoid">
                                 {chapter.title}
                             </h2>
                             <div className="space-y-4 text-[11px] leading-relaxed">
                                 {chapter.messages.map((m, j) => {
                                     // Strip links for book reading
                                     let cleanMsg = m.message?.replace(/(https?:\/\/[^\s]+)/g, '[link omitted]') || '';
                                     if (cleanMsg.includes('omitted>')) cleanMsg = '[media]';
                                     
                                     return (
                                         <div key={j} className="flex flex-col">
                                            <span className="font-bold uppercase tracking-wider text-[9px] text-gray-800 mb-0.5">
                                               {m.sender?.split(' ')[0]} <span className="text-gray-400 font-normal lowercase">{m.timestamp.split(' ').slice(1, 3).join(' ')}</span>
                                            </span>
                                            <span className="text-gray-900">{cleanMsg}</span>
                                         </div>
                                     );
                                 })}
                             </div>
                         </div>
                     ))}
                 </div>
              </div>

          </div>
      )}

      <style dangerouslySetInnerHTML={{__html: `
        @media print {
            @page { margin: 2cm; size: a4 portrait; }
            body { background: white; -webkit-print-color-adjust: exact; }
            ::-webkit-scrollbar { display: none; }
        }
      `}} />

    </div>
  );
}
