'use client';

import { useChatStore } from '@/lib/stores/useChatStore';
import { useState, useMemo, useEffect } from 'react';
import { X, Gamepad2, Brain, Flame } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export default function TriviaGame({ onClose }: { onClose: () => void }) {
  const activeChatId = useChatStore(s => s.activeChatId);
  const session = useChatStore(s => activeChatId ? s.chats[activeChatId] : null);

  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [highScore, setHighScore] = useState(0);
  
  const [currentQuestion, setCurrentQuestion] = useState<{ quote: string, correctAnswer: string, options: string[] } | null>(null);
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);
  const [gameState, setGameState] = useState<'playing' | 'gameover'>('playing');

  // Pre-filter valid messages for trivia (longer than 3 words, not system)
  const validMessages = useMemo(() => {
    if (!session) return [];
    return session.messages.filter(m => 
      m.type !== 'system' && 
      m.sender && 
      m.message && 
      m.message.split(' ').length > 3 &&
      !m.message.includes('omitted>') &&
      !m.message.includes('HTTP') && 
      !m.message.includes('http')
    );
  }, [session]);

  const generateQuestion = () => {
    if (!session || validMessages.length === 0) return;
    
    // Pick a random valid message
    const target = validMessages[Math.floor(Math.random() * validMessages.length)];
    const correctSender = target.sender!;
    
    // Get 3 other random participants
    const allParticipants = session.participants.filter(p => p !== correctSender);
    const options = [correctSender];
    
    // Shuffle and pick up to 3 distractors
    const shuffled = [...allParticipants].sort(() => 0.5 - Math.random());
    options.push(...shuffled.slice(0, 3));

    // If we have less than 4 options (e.g. only 2 people in chat), pad with default names or just use whatever we have
    if (options.length < 4 && allParticipants.length > 0) {
        options.push("Nobody (Ghost)");
    }

    // Shuffle options
    setCurrentQuestion({
        quote: target.message || '',
        correctAnswer: correctSender,
        options: options.sort(() => 0.5 - Math.random())
    });
    setSelectedAnswer(null);
  };

  useEffect(() => {
    if (gameState === 'playing' && !currentQuestion) {
        generateQuestion();
    }
  }, [gameState, currentQuestion]);

  const handleGuess = (answer: string) => {
    if (selectedAnswer) return; // Prevent double clicking
    setSelectedAnswer(answer);

    if (answer === currentQuestion?.correctAnswer) {
        // Correct
        setTimeout(() => {
           setScore(s => s + 100 + (streak * 50));
           setStreak(s => s + 1);
           generateQuestion();
        }, 1000);
    } else {
        // Wrong
        setTimeout(() => {
           if (score > highScore) setHighScore(score);
           setGameState('gameover');
        }, 1500);
    }
  };

  const restartGame = () => {
    setScore(0);
    setStreak(0);
    setGameState('playing');
    generateQuestion();
  };

  if (!session || validMessages.length === 0) return null;

  return (
    <div className="fixed inset-0 z-[700] flex items-center justify-center bg-black/95 backdrop-blur-2xl p-4 font-mono">
      <motion.div 
        initial={{ opacity: 0, scale: 0.9, y: 50 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        className="w-full max-w-2xl bg-[#0a0a0a] border-4 border-[#9f7aea] rounded-3xl shadow-[0_0_50px_rgba(159,122,234,0.3)] flex flex-col overflow-hidden relative min-h-[500px]"
      >
        {/* Header */}
        <div className="flex items-center justify-between p-6 bg-[#1a1025] border-b-4 border-[#9f7aea] relative overflow-hidden">
           <div className="absolute top-0 right-0 p-2 opacity-10">
              <Gamepad2 className="w-48 h-48" />
           </div>
           
           <div className="flex items-center gap-4 relative z-10 text-white">
              <div className="bg-[#9f7aea] text-black p-3 rounded-xl shadow-[4px_4px_0_0_#fff]">
                 <Brain className="w-8 h-8" />
              </div>
              <div className="flex flex-col">
                 <h2 className="text-[#e9edef] font-black text-2xl tracking-widest uppercase items-center flex gap-2">
                   WHO SAID IT?
                 </h2>
                 <p className="text-[#9f7aea] font-bold tracking-[0.2em] text-xs">ARCADE TRIVIA</p>
              </div>
           </div>
           <button onClick={onClose} className="p-3 bg-[#ff4500] hover:bg-red-600 text-white font-black translate-x-2 -translate-y-2 uppercase shadow-[4px_4px_0_0_#fff] relative z-10 transition-transform active:translate-y-0 active:translate-x-0 active:shadow-none">
              EXIT
           </button>
        </div>

        {/* HUD */}
        <div className="bg-black border-b border-[#333] px-6 py-3 flex justify-between items-center text-sm font-bold uppercase tracking-widest text-[#9f7aea]">
            <div>Score: <span className="text-white text-lg">{score.toLocaleString()}</span></div>
            <div className="flex items-center gap-2">
                <Flame className={`w-4 h-4 ${streak > 2 ? 'text-orange-500 animate-pulse' : 'text-gray-600'}`} />
                Streak: <span className={streak > 2 ? 'text-orange-500' : 'text-white'}>x{streak}</span>
            </div>
            <div>High: <span className="text-[#00a884]">{Math.max(score, highScore).toLocaleString()}</span></div>
        </div>

        {/* Body */}
        <div className="flex-1 flex flex-col items-center justify-center p-8 relative">
           <AnimatePresence mode="wait">
             {gameState === 'playing' && currentQuestion && (
                <motion.div 
                   key="question"
                   initial={{ opacity: 0, x: 50 }}
                   animate={{ opacity: 1, x: 0 }}
                   exit={{ opacity: 0, x: -50 }}
                   className="flex flex-col items-center w-full"
                >
                   {/* Quote Card */}
                   <div className="bg-[#1a1025] border-2 border-[#9f7aea] rounded-2xl p-8 mb-8 w-full relative shadow-lg">
                      <div className="text-6xl text-[#9f7aea]/30 absolute top-2 left-4 font-serif">"</div>
                      <p className="text-white text-xl md:text-2xl text-center leading-relaxed font-medium px-4 z-10 relative">
                          {currentQuestion.quote}
                      </p>
                      <div className="text-6xl text-[#9f7aea]/30 absolute bottom-[-20px] right-4 font-serif">"</div>
                   </div>

                   {/* Options Grid */}
                   <div className="grid grid-cols-1 md:grid-cols-2 gap-4 w-full">
                      {currentQuestion.options.map((opt, i) => {
                          const isSelected = selectedAnswer === opt;
                          const isCorrect = opt === currentQuestion.correctAnswer;
                          
                          let bgClass = "bg-[#202c33] border-[#2a3942] hover:border-[#9f7aea] hover:bg-[#2a1a3a]";
                          if (selectedAnswer) {
                               if (isCorrect) bgClass = "bg-[#00a884] border-[#00a884] text-black scale-105"; // Reveal correct
                               else if (isSelected) bgClass = "bg-[#f15c6d] border-[#f15c6d] text-white opacity-50"; // Highlight wrong choice
                               else bgClass = "bg-[#202c33] border-[#2a3942] opacity-30"; // Fade others
                          }

                          return (
                              <button
                                 key={i}
                                 onClick={() => handleGuess(opt)}
                                 disabled={!!selectedAnswer}
                                 className={`p-5 rounded-xl border-2 text-lg font-bold transition-all ${bgClass} text-white uppercase tracking-wider`}
                              >
                                 {opt}
                              </button>
                          );
                      })}
                   </div>
                </motion.div>
             )}

             {gameState === 'gameover' && (
                 <motion.div 
                    key="gameover"
                    initial={{ opacity: 0, scale: 0.5 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="flex flex-col items-center text-center w-full"
                 >
                    <h2 className="text-6xl font-black text-[#f15c6d] mb-4 uppercase tracking-tighter drop-shadow-[0_0_15px_rgba(241,92,109,0.5)]">
                        GAME OVER
                    </h2>
                    <p className="text-[#e9edef] text-xl mb-2">You clearly don't know your friends.</p>
                    <div className="bg-[#1a1025] border-2 border-[#9f7aea] p-6 rounded-2xl flex gap-6 my-8">
                       <div className="flex flex-col">
                          <span className="text-[#9f7aea] text-sm uppercase font-bold">Final Score</span>
                          <span className="text-4xl font-black text-white">{score.toLocaleString()}</span>
                       </div>
                       <div className="w-px bg-[#333]"></div>
                       <div className="flex flex-col">
                          <span className="text-[#9f7aea] text-sm uppercase font-bold">Max Streak</span>
                          <span className="text-4xl font-black text-orange-500">x{streak}</span>
                       </div>
                    </div>

                    <button 
                       onClick={restartGame}
                       className="bg-[#9f7aea] text-black px-10 py-4 rounded-full font-black text-xl uppercase tracking-widest hover:scale-105 hover:bg-white transition-all shadow-[0_0_30px_rgba(159,122,234,0.4)]"
                    >
                       PLAY AGAIN
                    </button>
                 </motion.div>
             )}
           </AnimatePresence>
        </div>
      </motion.div>
    </div>
  );
}
