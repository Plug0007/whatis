'use client';

import { ParsedMessage } from '@/lib/parser/whatsappParser';
import { useChatStore } from '@/lib/stores/useChatStore';
import { Check, CheckCheck } from 'lucide-react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { getAvatarColor } from '@/lib/utils/colorGenerator';
import AudioPlayer from './AudioPlayer';
import { motion, AnimatePresence } from 'framer-motion';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const renderFormattedText = (text: string) => {
  if (!text) return text;
  
  // Natively matches asterisks, underscores, tildes, backticks, and URLs
  const tokenRegex = /(\*[^*]+\*|_[^_]+_|~[^~]+~|```[^`]+```|https?:\/\/[^\s]+|www\.[^\s]+)/g;
  const parts = text.split(tokenRegex);
  
  return parts.map((part, i) => {
    if (!part) return null;

    if (part.startsWith('```') && part.endsWith('```')) {
      return <pre key={i} className="font-mono text-sm inline bg-black/20 px-1 py-0.5 rounded whitespace-pre-wrap">{part.slice(3, -3)}</pre>;
    }
    if (part.startsWith('*') && part.endsWith('*')) {
      return <strong key={i} className="font-bold">{part.slice(1, -1)}</strong>;
    }
    if (part.startsWith('_') && part.endsWith('_')) {
      return <i key={i} className="italic">{part.slice(1, -1)}</i>;
    }
    if (part.startsWith('~') && part.endsWith('~')) {
      return <del key={i} className="line-through opacity-80">{part.slice(1, -1)}</del>;
    }
    if (part.match(/^(https?:\/\/[^\s]+|www\.[^\s]+)$/)) {
      const href = part.startsWith('http') ? part : `https://${part}`;
      return (
        <a key={i} href={href} target="_blank" rel="noopener noreferrer" className="text-[#53bdeb] hover:underline cursor-pointer" onClick={(e) => e.stopPropagation()}>
          {part}
        </a>
      );
    }
    return <span key={i}>{part}</span>;
  });
};

interface MessageBubbleProps {
  message: ParsedMessage;
  isSender: boolean;
  isSystem: boolean;
  showTail: boolean;
  onQuoteClick?: (quote: string) => void;
}

export default function MessageBubble({ message, isSender, isSystem, showTail, onQuoteClick }: MessageBubbleProps) {
  const { activeChatId, isSnapshotMode, selectedSnapshotIds, toggleSnapshotId } = useChatStore();
  const session = activeChatId ? useChatStore.getState().chats[activeChatId] : null;
  const mediaMap = session?.mediaMap || {};
  
  const isSelected = selectedSnapshotIds.includes(message.id);
  const mediaUrl = message.fileName ? mediaMap[message.fileName] : undefined;

  // Format time slightly if possible, else just use raw TS
  const rawTime = message.timestamp.split(',')[1]?.trim() || message.timestamp;

  if (isSystem || message.type === 'system') {
    return (
      <motion.div 
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ type: 'spring', stiffness: 260, damping: 20 }}
        className="flex justify-center w-full my-2"
      >
        <span className="bg-message-system text-[#8696a0] text-xs font-medium px-3 py-1.5 rounded-lg shadow-sm max-w-[80%] text-center border border-white/5">
          {message.message}
        </span>
      </motion.div>
    );
  }

  return (
    <motion.div 
      initial={{ opacity: 0, scale: 0.95, x: isSender ? 20 : -20 }}
      animate={{ opacity: 1, scale: 1, x: 0 }}
      whileHover={{ y: -1 }}
      transition={{ type: 'spring', stiffness: 260, damping: 25 }}
      className={cn(
        "flex w-full mb-1 relative group transition-colors duration-200", 
        isSender ? "justify-end" : "justify-start",
        isSnapshotMode && "hover:bg-white/5 cursor-pointer py-1",
        isSnapshotMode && isSelected && "bg-white/10"
      )}
      onClick={() => isSnapshotMode && toggleSnapshotId(message.id)}
    >
      {/* Selection Checkbox for Snapshot Mode */}
      {isSnapshotMode && (
        <div className="absolute left-2 top-1/2 -translate-y-1/2 z-50 pointer-events-none">
           <motion.div 
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              className={cn(
                "w-5 h-5 rounded-full border-2 flex items-center justify-center transition-colors",
                isSelected ? "bg-[#00a884] border-[#00a884]" : "border-[#8696a0]"
              )}
           >
             {isSelected && <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" /></svg>}
           </motion.div>
        </div>
      )}

      <div 
        className={cn(
          "relative max-w-[85%] md:max-w-[70%] rounded-lg px-2 pt-1.5 pb-2 shadow-sm transition-all",
          isSender ? "bg-message-out text-[#e9edef]" : "bg-message-in text-[#e9edef]",
          showTail && isSender && "rounded-tr-none",
          showTail && !isSender && "rounded-tl-none",
          isSnapshotMode && !isSender && "ml-8" // Push right if checking box
        )}
      >
        {/* Tailwind Tail rendering */}
        {showTail && (
          <span className={cn(
            "absolute top-0 w-2 h-4",
            isSender 
              ? "right-[-8px] text-message-out" 
              : "left-[-8px] text-message-in"
          )}>
            <svg viewBox="0 0 8 13" width="8" height="13" className="fill-current transform-gpu">
              {isSender 
                ? <path opacity=".13" fill="#0000000" d="M5.188 1H0v11.193l6.467-8.625C7.526 2.156 6.958 1 5.188 1z" /> 
                : <path opacity=".13" fill="#0000000" d="M1.533 3.568L8 12.193V1H2.812C1.042 1 .474 2.156 1.533 3.568z" />}
              {isSender 
                ? <path d="M5.188 0H0v11.193l6.467-8.625C7.526 1.156 6.958 0 5.188 0z" />
                : <path d="M1.533 2.568L8 11.193V0H2.812C1.042 0 .474 1.156 1.533 2.568z" />}
            </svg>
          </span>
        )}

        {/* Sender Name in group chats (if not sender) */}
        {!isSender && showTail && message.sender && (
           <div 
             className="text-[13px] font-semibold mb-0.5 ml-1 select-none cursor-pointer hover:underline"
             style={{ color: getAvatarColor(message.sender) }}
           >
             {message.sender}
           </div>
        )}
        
        {/* Render Quoted Context Pills */}
        {message.quote && (
           <motion.div 
             whileTap={{ scale: 0.98 }}
             onClick={() => onQuoteClick && onQuoteClick(message.quote!)}
             className={`mt-1 mx-1 mb-1 p-2 rounded-lg relative flex flex-col overflow-hidden cursor-pointer hover:brightness-110 transition-all ${isSender ? 'bg-[#0b382d]' : 'bg-[#111b21]/60'}`}
           >
              <div className={`absolute left-0 top-0 bottom-0 w-1 ${isSender ? 'bg-[#00a884]' : 'bg-[#53bdeb]'}`} />
              <div className="pl-2">
                 <span className={`text-[12px] font-semibold mb-0.5 block ${isSender ? 'text-[#00a884]' : 'text-[#53bdeb]'}`}>Replying to</span>
                 <span className="text-[13px] text-[#e9edef] opacity-80 whitespace-pre-wrap break-words line-clamp-3 leading-snug">
                    {renderFormattedText(message.quote)}
                 </span>
              </div>
           </motion.div>
        )}

        <div className="flex flex-wrap items-end gap-2 px-1">
          <span className="text-[14px] md:text-[15px] leading-snug whitespace-pre-wrap break-words inline-block text-[#e9edef] mt-0.5" style={{ wordBreak: 'break-word' }}>
            {message.type === 'media' ? (
               (message.groupedFiles ?? []).length > 0 ? (
                 <div className="mb-1 rounded-md overflow-hidden relative mt-1 grid grid-cols-2 gap-1" style={{ maxWidth: '280px' }}>
                   {(message.groupedFiles || []).map((fname, idx) => {
                      const gUrl = mediaMap[fname];
                      return gUrl ? (
                        /* eslint-disable-next-line @next/next/no-img-element */
                        <motion.img 
                          whileHover={{ scale: 1.05 }}
                          key={idx} src={gUrl} alt="Album Media" className="w-full h-[135px] object-cover transition-transform cursor-pointer" onClick={() => useChatStore.getState().setActiveLightboxFile(fname)} 
                        />
                      ) : (
                        <div key={idx} className="w-full h-[135px] bg-[#111b21] flex items-center justify-center text-[10px] text-secondary text-center px-2">📷 {fname.slice(0, 15)}</div>
                      );
                   })}
                 </div>
               ) : mediaUrl ? (
                 <div className="mb-1 rounded-md overflow-hidden relative mt-1" style={{ maxWidth: '280px', maxHeight: '400px' }}>
                    {message.fileName?.toLowerCase().endsWith('.mp4') ? (
                       <video src={mediaUrl} controls className="max-w-full rounded-md shadow-lg" />
                    ) : (message.fileName?.toLowerCase().endsWith('.opus') || message.fileName?.toLowerCase().endsWith('.m4a') || message.fileName?.toLowerCase().endsWith('.mp3')) ? (
                       <AudioPlayer src={mediaUrl} isSender={isSender} />
                    ) : (
                       <motion.img 
                          whileHover={{ scale: 1.02 }}
                          src={mediaUrl} alt="Attached Media" className="max-w-full object-cover rounded-md cursor-pointer shadow-lg" onClick={() => message.fileName && useChatStore.getState().setActiveLightboxFile(message.fileName)} 
                       />
                    )}
                    <span className="italic text-xs text-secondary block mt-1">{renderFormattedText(message.message)}</span>
                 </div>
               ) : (
                 <span className="italic text-secondary">📷 Media omitted ({message.fileName || 'unknown'})</span> 
               )
            ) : renderFormattedText(message.message)}
          </span>
          <div className="flex items-center justify-end gap-1 ml-auto shrink-0 select-none -mb-0.5 mt-1">
             <span className="text-[10px] text-[#8696a0] font-medium tracking-wide">
               {rawTime}
             </span>
             {isSender && (
               <CheckCheck className="w-[14px] h-[14px] text-[#53bdeb] ml-0.5" />
             )}
          </div>
        </div>
        
        {/* Floating Reactions Badge */}
        {(message.reactions ?? []).length > 0 && (
           <motion.div 
              initial={{ scale: 0, y: 10 }}
              animate={{ scale: 1, y: 0 }}
              className="absolute -bottom-2.5 -right-1 bg-[#202c33] border border-[#111b21] rounded-full px-2 py-0.5 flex items-center gap-1 shadow-xl text-sm z-20 cursor-default hover:scale-110 transition-transform"
           >
              {Array.from(new Set((message.reactions || []).map(r => r.emoji))).map((emoji: string, idx) => (
                 <span key={idx} className="leading-none">{emoji}</span>
              ))}
              {(message.reactions || []).length > 1 && (
                 <span className="text-[#8696a0] text-[10px] font-bold ml-0.5">{(message.reactions || []).length}</span>
              )}
           </motion.div>
        )}
      </div>
    </motion.div>
  );
}
