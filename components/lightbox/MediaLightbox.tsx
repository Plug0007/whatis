'use client';

import { useChatStore } from '@/lib/stores/useChatStore';
import { motion, AnimatePresence } from 'framer-motion';
import { X, ChevronLeft, ChevronRight, Download } from 'lucide-react';
import { useEffect, useState, useMemo } from 'react';

export default function MediaLightbox() {
  const { activeLightboxFile, setActiveLightboxFile, activeChatId, chats } = useChatStore();
  const session = activeChatId ? chats[activeChatId] : null;
  const mediaMap = session?.mediaMap || {};

  const mediaFiles = useMemo(() => {
    if (!session) return [];
    
    const files: string[] = [];
    session.messages.forEach(msg => {
       if (msg.type === 'media') {
         if (msg.groupedFiles) {
           files.push(...msg.groupedFiles);
         } else if (msg.fileName && !msg.fileName.endsWith('.opus') && !msg.fileName.endsWith('.m4a') && !msg.fileName.endsWith('.mp3')) {
           files.push(msg.fileName);
         }
       }
    });
    return files;
  }, [session]);

  const currentIndex = activeLightboxFile ? mediaFiles.indexOf(activeLightboxFile) : -1;

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!activeLightboxFile) return;
      if (e.key === 'Escape') setActiveLightboxFile(null);
      if (e.key === 'ArrowLeft' && currentIndex > 0) setActiveLightboxFile(mediaFiles[currentIndex - 1]);
      if (e.key === 'ArrowRight' && currentIndex < mediaFiles.length - 1) setActiveLightboxFile(mediaFiles[currentIndex + 1]);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeLightboxFile, currentIndex, mediaFiles, setActiveLightboxFile]);

  if (!activeLightboxFile) return null;

  const currentUrl = mediaMap[activeLightboxFile];
  const isVideo = activeLightboxFile.toLowerCase().endsWith('.mp4');

  return (
    <AnimatePresence>
      {activeLightboxFile && (
        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[999] bg-black/95 flex items-center justify-center backdrop-blur-sm"
          onClick={() => setActiveLightboxFile(null)}
        >
          {/* Header Controls */}
          <div className="absolute top-0 left-0 right-0 h-16 bg-gradient-to-b from-black/60 to-transparent flex items-center justify-between px-6 z-50">
             <div className="text-white text-sm font-medium opacity-80">
                {currentIndex + 1} of {mediaFiles.length}
             </div>
             <div className="flex items-center gap-4">
                {currentUrl && (
                  <a href={currentUrl} download={activeLightboxFile} onClick={e => e.stopPropagation()} className="text-white hover:text-white/80 transition-colors p-2 rounded-full hover:bg-white/10">
                    <Download className="w-5 h-5" />
                  </a>
                )}
                <button onClick={() => setActiveLightboxFile(null)} className="text-white hover:text-white/80 transition-colors p-2 rounded-full hover:bg-white/10">
                  <X className="w-6 h-6" />
                </button>
             </div>
          </div>

          {/* Navigation Arrows */}
          {currentIndex > 0 && (
             <button 
               onClick={(e) => { e.stopPropagation(); setActiveLightboxFile(mediaFiles[currentIndex - 1]); }} 
               className="absolute left-4 top-1/2 -translate-y-1/2 p-3 text-white/50 hover:text-white hover:bg-white/10 rounded-full transition-all z-50"
             >
                <ChevronLeft className="w-8 h-8" />
             </button>
          )}

          {currentIndex < mediaFiles.length - 1 && currentIndex !== -1 && (
             <button 
               onClick={(e) => { e.stopPropagation(); setActiveLightboxFile(mediaFiles[currentIndex + 1]); }} 
               className="absolute right-4 top-1/2 -translate-y-1/2 p-3 text-white/50 hover:text-white hover:bg-white/10 rounded-full transition-all z-50"
             >
                <ChevronRight className="w-8 h-8" />
             </button>
          )}

          {/* Active Media Container */}
          <div className="w-full h-full flex items-center justify-center p-12 overflow-hidden pointer-events-none">
             {currentUrl ? (
                <motion.div
                  key={activeLightboxFile}
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ type: 'spring', damping: 25, stiffness: 300 }}
                  className="relative max-w-full max-h-full flex items-center justify-center"
                >
                  {isVideo ? (
                    <video src={currentUrl} controls autoPlay className="max-w-full max-h-[90vh] object-contain pointer-events-auto rounded-lg shadow-2xl" onClick={e => e.stopPropagation()} />
                  ) : (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={currentUrl} alt={activeLightboxFile} className="max-w-full max-h-[90vh] object-contain pointer-events-auto rounded-lg shadow-2xl" onClick={e => e.stopPropagation()} />
                  )}
                </motion.div>
             ) : (
                <div className="text-white/50 text-lg">Media not found</div>
             )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
