'use client';

import { useState, useEffect } from 'react';
import { Play, Pause, FastForward, Rewind, RefreshCw } from 'lucide-react';
import { useChatStore } from '@/lib/stores/useChatStore';
import { motion } from 'framer-motion';

export default function PlaybackControls({ isInline = false }: { isInline?: boolean }) {
  const [isPlaying, setIsPlaying] = useState(false);
  
  const activeChatId = useChatStore(state => state.activeChatId);
  const activeSession = useChatStore(state => activeChatId ? state.chats[activeChatId] : null);
  
  const messages = activeSession?.messages || [];
  const visibleCount = activeSession?.visibleCount || 0;
  const playbackSpeed = activeSession?.playbackSpeed || 1;
  
  const setVisibleCount = useChatStore(state => state.setVisibleCount);
  const setPlaybackSpeed = useChatStore(state => state.setPlaybackSpeed);
  const incrementVisible = useChatStore(state => state.incrementVisible);

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isPlaying && visibleCount < messages.length) {
      interval = setInterval(() => {
        incrementVisible(Math.max(1, Math.floor(playbackSpeed / 2)));
      }, 1000 / playbackSpeed);
    } else if (isPlaying && visibleCount >= messages.length) {
      setTimeout(() => setIsPlaying(false), 0);
    }
    return () => clearInterval(interval);
  }, [isPlaying, playbackSpeed, visibleCount, messages.length, incrementVisible]);

  const handleRestart = () => {
    setIsPlaying(false);
    setVisibleCount(0);
  };

  if (isInline) {
    return (
      <div className="flex items-center gap-2">
        <button 
          onClick={() => setPlaybackSpeed(Math.max(1, playbackSpeed - 1))}
          className="text-white/60 hover:text-white p-1.5 rounded-full hover:bg-white/10"
        >
          <Rewind className="w-4 h-4" />
        </button>
        
        <button 
          onClick={() => {
            if (!isPlaying && visibleCount >= messages.length) { setVisibleCount(0); setIsPlaying(true); }
            else { setIsPlaying(!isPlaying); }
          }}
          className="w-10 h-10 rounded-full bg-unread-marker-background text-white flex items-center justify-center shadow-lg"
        >
          {isPlaying ? <Pause className="w-5 h-5 fill-current" /> : <Play className="w-5 h-5 fill-current ml-0.5" />}
        </button>

        <button 
          onClick={() => setPlaybackSpeed(Math.min(50, playbackSpeed + 5))}
          className="text-white/60 hover:text-white p-1.5 rounded-full hover:bg-white/10"
        >
          <FastForward className="w-4 h-4" />
        </button>

        <span className="font-mono text-white font-bold text-sm w-8 text-center">{playbackSpeed}x</span>
      </div>
    );
  }

  return (
      <motion.div 
        initial={{ y: -20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        className="absolute top-20 right-4 left-4 md:left-auto md:right-6 z-50 bg-panel-header-background/95 backdrop-blur-md rounded-2xl px-4 md:px-6 py-3 flex items-center justify-between md:justify-start gap-4 md:gap-6 shadow-2xl border border-border-default h-auto md:h-16"
      >
        <div className="flex flex-col items-center justify-center">
            <div className="flex items-center gap-3">
              <button 
                onClick={() => setPlaybackSpeed(Math.max(1, playbackSpeed - 1))}
                className="text-secondary hover:text-primary-title transition-colors flex items-center justify-center p-2 rounded-full hover:bg-white/5"
                title="Slower"
              >
                <Rewind className="w-5 h-5" />
              </button>
              
              <button 
                onClick={() => {
                  // If we are at the end and press play, restart automatically
                  if (!isPlaying && visibleCount >= messages.length) {
                    setVisibleCount(0);
                    setIsPlaying(true);
                  } else {
                    setIsPlaying(!isPlaying);
                  }
                }}
                className="w-12 h-12 rounded-full bg-unread-marker-background text-white flex items-center justify-center hover:scale-105 transition-transform shadow-lg shadow-unread-marker-background/20"
              >
                {isPlaying ? <Pause className="w-6 h-6 fill-current" /> : <Play className="w-6 h-6 fill-current ml-1" />}
              </button>

              <button 
                onClick={() => setPlaybackSpeed(Math.min(50, playbackSpeed + 5))}
                className="text-secondary hover:text-primary-title transition-colors flex items-center justify-center p-2 rounded-full hover:bg-white/5"
                title="Faster"
              >
                <FastForward className="w-5 h-5" />
              </button>
            </div>
        </div>

        <div className="h-8 w-px bg-border-default"></div>

        <div className="flex items-center gap-3 w-16 justify-center text-center">
            <span className="font-mono text-primary-title font-bold text-lg">{playbackSpeed}x</span>
        </div>

        <div className="h-8 w-px bg-border-default"></div>

        <div className="flex flex-col min-w-[70px] md:min-w-[90px] items-end shrink-0">
            <span className="text-[9px] md:text-[10px] text-secondary font-mono tracking-wider uppercase mb-0.5">Progress</span>
            <span className="font-mono text-primary-title text-xs md:text-sm">{visibleCount} / {messages.length}</span>
        </div>
        
        <button onClick={handleRestart} className="ml-2 text-secondary hover:text-primary-title p-2 rounded-full hover:bg-white/5 transition-colors" title="Over">
           <RefreshCw className="w-4 h-4" />
        </button>
      </motion.div>
  )
}
