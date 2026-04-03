'use client';

import { useState, useRef, useEffect } from 'react';
import { Play, Pause, Mic } from 'lucide-react';

interface AudioPlayerProps {
  src: string;
  isSender: boolean;
}

export default function AudioPlayer({ src, isSender }: AudioPlayerProps) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [duration, setDuration] = useState(0);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const updateTime = () => setProgress(audio.currentTime);
    const updateDuration = () => setDuration(audio.duration);
    const handleEnd = () => { setIsPlaying(false); setProgress(0); };

    audio.addEventListener('timeupdate', updateTime);
    audio.addEventListener('loadedmetadata', updateDuration);
    audio.addEventListener('ended', handleEnd);

    return () => {
      audio.removeEventListener('timeupdate', updateTime);
      audio.removeEventListener('loadedmetadata', updateDuration);
      audio.removeEventListener('ended', handleEnd);
    };
  }, []);

  const togglePlay = () => {
    if (audioRef.current) {
      if (isPlaying) audioRef.current.pause();
      else audioRef.current.play();
      setIsPlaying(!isPlaying);
    }
  };
  
  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = Number(e.target.value);
    if (audioRef.current) {
      audioRef.current.currentTime = val;
      setProgress(val);
    }
  };

  const formatTime = (time: number) => {
    if (isNaN(time)) return "0:00";
    const mins = Math.floor(time / 60);
    const secs = Math.floor(time % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  // Aesthetic procedural waveform mimicking voice note frequencies
  const bars = [20, 30, 40, 20, 50, 70, 90, 100, 60, 40, 20, 50, 80, 40, 20, 60, 90, 60, 40, 20, 30, 50, 70, 40, 20];

  return (
    <div className={`flex items-center gap-3 w-max min-w-[240px] md:min-w-[280px] rounded-lg p-2 overflow-hidden mb-1`}>
       <audio ref={audioRef} src={src} preload="metadata" />
       
       <button onClick={togglePlay} className="text-[#aebac1] hover:text-[#e9edef] shrink-0 active:scale-95 transition-transform flex items-center justify-center p-1">
         {isPlaying ? <Pause className="w-8 h-8 fill-current text-[#53bdeb]" /> : <Play className="w-8 h-8 fill-current text-[#aebac1]" />}
       </button>

       <div className="flex-1 flex flex-col justify-center min-w-[150px] relative mt-1">
         
         <div className="flex items-end gap-[2px] h-8 w-full pointer-events-none absolute bottom-4">
            {bars.map((height, i) => {
               const percentage = (i / bars.length) * 100;
               const isPassed = duration > 0 ? (progress / duration) * 100 >= percentage : false;
               return (
                  <div key={i} className="flex-1 flex items-end h-full">
                     <div 
                        className={`w-full rounded-full transition-colors ${isPassed ? 'bg-[#53bdeb]' : (isSender ? 'bg-[#103a30]' : 'bg-[#374248]')}`} 
                        style={{ height: `${height}%` }}
                     />
                  </div>
               )
            })}
         </div>
         
         <input 
            type="range"
            min="0"
            max={duration || 100}
            value={progress}
            onChange={handleSeek}
            className="w-full relative z-10 opacity-0 cursor-pointer h-10 mt-1" 
         />
         
         <div className="flex justify-between items-center text-[11px] text-[#8696a0] font-medium tracking-wide -mt-2.5">
            <span>{formatTime(isPlaying ? progress : duration)}</span>
         </div>
       </div>
       
       <div className="w-10 h-10 shrink-0 bg-[#00a884] rounded-full flex items-center justify-center shadow-sm ml-1">
          <Mic className="w-5 h-5 text-white" />
       </div>
    </div>
  )
}
