import React, { useState, useEffect, useRef } from 'react';
import { Trophy, Home, Sparkles, FastForward, Play, Flame, Sword, Shield, Heart, Zap } from 'lucide-react';
import { sfx } from '../audio';
import { GameStats } from '../types';

interface EndingScreenProps {
  stats: GameStats;
  playerHealth: number;
  soundEnabled: boolean;
  handleBackToMenu: () => void;
}

const DIALOGUE_DATA = [
  {
    speaker: 'npc',
    name: 'ผู้ดูแลมิติ เอลิน่า',
    text: 'ยินดีต้อนรับกลับสู่ผืนแผ่นดินแห่งแสงสว่าง! ข้าไม่อยากจะเชื่อสายตาตัวเองเลยว่าเจ้าจะทำสำเร็จจริงๆ!',
    avatar: '🌀'
  },
  {
    speaker: 'player',
    name: 'ผู้กล้าแห่งโชคชะตา',
    text: 'ในที่สุด... ข้าก็ทำลายแกนกลางแห่งความว่างเปล่าและกำจัดราชันแห่งความมืดมิดลงได้สำเร็จแล้ว',
    avatar: '⚔️'
  },
  {
    speaker: 'npc',
    name: 'ผู้ดูแลมิติ เอลิน่า',
    text: 'ข้าสัมผัสได้ถึงไอพลังงานมืดของ วอยด์ลอร์ด ที่กำลังมลายสลายไป เจ้าช่างกล้าหาญ เด็ดเดี่ยว และไร้เทียมทานอย่างแท้จริง!',
    avatar: '🌀'
  },
  {
    speaker: 'player',
    name: 'ผู้กล้าแห่งโชคชะตา',
    text: 'การต่อสู้นั้นเกือบดึงข้าสู่ห้วงลึกแห่งความว่างเปล่า แต่เพื่อนำความสงบสุขกลับคืนมา มันคุ้มค่าที่ได้เสี่ยงชีวิต',
    avatar: '⚔️'
  },
  {
    speaker: 'npc',
    name: 'ผู้ดูแลมิติ เอลิน่า',
    text: 'ผู้คนจากแดนไกลต่างกำลังสวดภาวนา และบัดนี้พวกเขาทุกคนก็พ้นจากเงื้อมมือฝันร้ายอันโหดร้ายแล้ว ขอบคุณเจ้าจากใจจริง!',
    avatar: '🌀'
  },
  {
    speaker: 'player',
    name: 'ผู้กล้าแห่งโชคชะตา',
    text: 'ข้ายินดีเสมอที่ได้ใช้วิชากลยุทธ์สืบทอดปกป้องดินแดนนี้ แสงดวงดาวที่ข้าเฝ้ามองคอยชี้นำทางให้ข้าไม่หลงทางเสมอ',
    avatar: '⚔️'
  },
  {
    speaker: 'npc',
    name: 'ผู้ดูแลมิติ เอลิน่า',
    text: 'วีรกรรมอันเกรียงไกรนี้จะต้องถูกจารึกไว้บนแท่นศิลาศักดิ์สิทธิ์สีทองคำ และขับขานก้องกังวานเป็นตำนานชั่วนิรันดร์!',
    avatar: '🌀'
  },
  {
    speaker: 'player',
    name: 'ผู้กล้าแห่งโชคชะตา',
    text: 'ขอบคุณมาก... สายลมอุ่นๆ และรุ่งอรุณใหม่สาดส่องลงมาแล้ว เรากลับไปเฉลิมฉลองชัยชนะครั้งนี้ร่วมกับทุกคนกันเถอะ!',
    avatar: '⚔️'
  }
];

export default function EndingScreen({
  stats,
  playerHealth,
  soundEnabled,
  handleBackToMenu
}: EndingScreenProps) {
  const [stage, setStage] = useState<'walk-in' | 'dialogue' | 'finish'>('walk-in');
  const [npcEntered, setNpcEntered] = useState(false);
  const [dialogueIndex, setDialogueIndex] = useState(0);
  const [revealedText, setRevealedText] = useState('');
  const [typingFinished, setTypingFinished] = useState(false);
  
  // Animation cycles (0-3 frames)
  const [npcFrame, setNpcFrame] = useState(0);
  const [playerFrame, setPlayerFrame] = useState(0);

  // Sync mute state of synthesizer
  useEffect(() => {
    sfx.muted = !soundEnabled;
  }, [soundEnabled]);

  // Handle NPC entry walk-in sequence
  useEffect(() => {
    // Start NPC walk in after brief fade-in delay
    const entryTimer = setTimeout(() => {
      setNpcEntered(true);
      sfx.playBeep(330, 0.2, 'triangle', 0.1);
    }, 150);

    // Stop walking and start dialogue after transition completes (2.5 seconds + buffer = 2.8s)
    const dialogueTimer = setTimeout(() => {
      setStage('dialogue');
      sfx.playBeep(523.25, 0.15, 'sine', 0.1);
      setTimeout(() => sfx.playBeep(659.25, 0.25, 'sine', 0.1), 100);
    }, 2800);

    return () => {
      clearTimeout(entryTimer);
      clearTimeout(dialogueTimer);
    };
  }, []);

  // Sprite animation intervals
  useEffect(() => {
    const npcInterval = setInterval(() => {
      setNpcFrame(f => (f + 1) % 4);
    }, stage === 'walk-in' ? 140 : 250); // faster walk cycle, gentle idle/chat

    const playerInterval = setInterval(() => {
      setPlayerFrame(f => (f + 1) % 4);
    }, stage === 'finish' ? 120 : 200); // fast dancing during victory celebration!

    return () => {
      clearInterval(npcInterval);
      clearInterval(playerInterval);
    };
  }, [stage]);

  // Dialogue typewriter effect
  useEffect(() => {
    if (stage !== 'dialogue') return;

    let isMounted = true;
    setRevealedText('');
    setTypingFinished(false);
    
    const currentLine = DIALOGUE_DATA[dialogueIndex];
    if (!currentLine) return;
    
    const fullText = currentLine.text;
    let index = 0;
    let timer: NodeJS.Timeout;

    const tick = () => {
      if (!isMounted) return;
      if (index < fullText.length) {
        const char = fullText[index];
        setRevealedText(prev => prev + char);
        index++;

        // Soft, authentic RPG text sound (play every 2 chars for a comfortable retro click rhythm)
        if (index % 2 === 0) {
          const baseFreq = currentLine.speaker === 'player' ? 240 : 380;
          const randomPitch = (index % 3) * 20;
          sfx.playBeep(baseFreq + randomPitch, 0.04, 'triangle', 0.025);
        }

        timer = setTimeout(tick, 30);
      } else {
        setTypingFinished(true);
      }
    };

    // Small onset pause before speech begins
    timer = setTimeout(tick, 150);

    return () => {
      isMounted = false;
      clearTimeout(timer);
    };
  }, [dialogueIndex, stage]);

  // Handle touch or click to progress dialogue or finish
  const handleProgressDialogue = () => {
    if (stage === 'walk-in') {
      // Allow skipped walk in
      setNpcEntered(true);
      setStage('dialogue');
      sfx.playBeep(440, 0.15, 'sine', 0.08);
      return;
    }

    if (stage === 'dialogue') {
      if (!typingFinished) {
        // Fast-forward text reveal
        const currentLine = DIALOGUE_DATA[dialogueIndex];
        if (currentLine) {
          setRevealedText(currentLine.text);
          setTypingFinished(true);
          sfx.playBeep(600, 0.05, 'sine', 0.04);
        }
      } else {
        // Advance to next or trigger ending climax
        if (dialogueIndex < DIALOGUE_DATA.length - 1) {
          setDialogueIndex(i => i + 1);
          sfx.playBeep(400, 0.05, 'triangle', 0.05);
        } else {
          // Play grand victory transition
          sfx.playBeep(261.63, 0.12, 'sine', 0.1);
          setTimeout(() => sfx.playBeep(329.63, 0.12, 'sine', 0.1), 100);
          setTimeout(() => sfx.playBeep(392.00, 0.12, 'sine', 0.1), 200);
          setTimeout(() => sfx.playBeep(523.25, 0.45, 'sine', 0.2), 300);
          triggerVictoryStage();
        }
      }
    }
  };

  const triggerVictoryStage = () => {
    setStage('finish');
    // Epic scale up sound sequence
    setTimeout(() => sfx.playBeep(659.25, 0.15, 'sine', 0.1), 400);
    setTimeout(() => sfx.playBeep(783.99, 0.15, 'sine', 0.1), 500);
    setTimeout(() => sfx.playBeep(1046.50, 0.60, 'sine', 0.2), 600);
  };

  // Keyboard controls for RPG dialog
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        handleProgressDialogue();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [stage, dialogueIndex, typingFinished]);

  // Speaker configuration
  const currentSpeech = DIALOGUE_DATA[dialogueIndex];
  const isSpeakerPlayer = currentSpeech?.speaker === 'player';
  const isSpeakerNpc = currentSpeech?.speaker === 'npc';

  return (
    <div 
      className="absolute inset-0 select-none overflow-hidden flex flex-col justify-between p-4 sm:p-6 bg-slate-950 font-sans"
      onClick={handleProgressDialogue}
    >
      {/* Dynamic Magical Dawn Background Glade */}
      <div className="absolute inset-0 bg-gradient-to-b from-slate-950 via-indigo-950/70 to-amber-950/30 pointer-events-none" />

      {/* Layer 2: Giant Celestial Morning Sun */}
      <div className="absolute top-20 left-1/2 -translate-x-1/2 w-80 h-80 rounded-full bg-gradient-to-t from-orange-500/30 via-yellow-400/40 to-yellow-200/20 blur-[60px] pointer-events-none animate-pulse" />
      <div className="absolute top-[180px] left-1/2 -translate-x-1/2 w-48 h-48 rounded-full bg-gradient-to-b from-yellow-300 via-orange-400 to-amber-500 opacity-80 border-4 border-yellow-200/20 shadow-[0_0_120px_rgba(234,179,8,0.4)] pointer-events-none" />

      {/* Layer 3: Sunburst God Rays */}
      <div className="absolute inset-x-0 top-0 h-96 opacity-15 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-amber-400 via-transparent to-transparent pointer-events-none mix-blend-screen" />

      {/* Layer 4: Distant Mountain Silhouettes & Forest backdrop */}
      <div className="absolute bottom-12 inset-x-0 h-48 bg-gradient-to-t from-slate-900 via-slate-950/90 to-transparent border-t border-indigo-950/40 pointer-events-none z-0" />

      {/* Floating Spark particles drifting upwards */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden z-0">
        {[...Array(14)].map((_, i) => (
          <div
            key={i}
            className="absolute bg-amber-400/35 rounded-full animate-pulse"
            style={{
              width: `${Math.random() * 8 + 4}px`,
              height: `${Math.random() * 8 + 4}px`,
              bottom: `${Math.random() * 30}%`,
              left: `${Math.random() * 100}%`,
              animationDelay: `${Math.random() * 3}s`,
              animationDuration: `${3 + Math.random() * 4}s`,
              transform: `translateY(-${Math.random() * 80}px)`
            }}
          />
        ))}
      </div>

      {/* Header controls & Skip button */}
      <div className="relative w-full flex justify-between items-center z-30">
        <div className="flex items-center gap-2 bg-slate-950/80 border border-white/10 px-3.5 py-1.5 rounded-full backdrop-blur-md">
          <Trophy className="w-4 h-4 text-amber-400 animate-bounce" />
          <span className="text-[10px] font-black uppercase text-amber-300 tracking-widest font-mono">
            {stage === 'finish' ? 'VICTORY CELEBRATION' : 'EPILOGUE SCENE'}
          </span>
        </div>

        {stage !== 'finish' && (
          <button
            onClick={(e) => {
              e.stopPropagation(); // prevent triggering next text
              sfx.playBeep(440, 0.1, 'sine', 0.1);
              triggerVictoryStage();
            }}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-slate-950/80 hover:bg-slate-900 border border-white/10 text-[10px] font-mono text-gray-400 hover:text-amber-300 tracking-wider font-black active:scale-95 transition-all"
          >
            <FastForward className="w-3.5 h-3.5" />
            <span>SKIP DIALOGUE</span>
          </button>
        )}
      </div>

      {/* STAGE A & B: ACTIVE RPG CHARACTER PRESENTATION */}
      {stage !== 'finish' && (
        <div className="relative flex-1 w-full max-w-4xl mx-auto flex items-end justify-center pb-24 z-10">
          
          {/* Spotlight Circle Floor highlights */}
          <div className="absolute bottom-2 left-[20%] sm:left-[25%] -translate-x-1/2 w-48 h-8 rounded-full bg-slate-950/80 border border-indigo-500/20 shadow-[0_0_20px_rgba(99,102,241,0.25)] pointer-events-none" />
          <div 
            className="absolute bottom-2 transition-all duration-[2500ms] ease-out w-48 h-8 rounded-full bg-slate-950/80 border border-amber-500/20 shadow-[0_0_20px_rgba(245,158,11,0.25)] pointer-events-none"
            style={{ left: npcEntered ? '65%' : '110%' }}
          />

          {/* LEFT: THE PLAYER SPRITE */}
          <div 
            className={`absolute bottom-4 left-[20%] sm:left-[25%] -translate-x-1/2 flex flex-col items-center transition-all duration-300 z-10 ${
              isSpeakerPlayer ? 'scale-110 brightness-110 drop-shadow-[0_0_15px_rgba(168,85,247,0.4)]' : 'scale-95 brightness-50 contrast-90'
            }`}
          >
            {/* Player Sprite Render */}
            <div 
              className={`w-36 h-36 border-b-4 border-transparent ${isSpeakerPlayer && typingFinished ? 'animate-bounce' : ''}`}
              style={{
                backgroundImage: `url('https://res.cloudinary.com/w73gjzvh/image/upload/v1783650041/player_normal_jjbvqu.png')`,
                backgroundSize: '400% 400%',
                backgroundPosition: `${playerFrame * 33.333}% ${isSpeakerPlayer ? 0 : 0}%`, // Idle frame row index 3 is at top, which translates to backgroundPositionY: 0%
                imageRendering: 'pixelated'
              }}
            />
            {/* Dialogue indicator bubble above speaker */}
            {isSpeakerPlayer && !typingFinished && (
              <span className="absolute -top-6 text-xl animate-pulse">💬</span>
            )}
            <div className="mt-1 px-3 py-0.5 rounded-full bg-indigo-950/95 border border-indigo-500/30 text-[9px] font-black text-indigo-300 font-mono tracking-widest uppercase">
              PLAYER
            </div>
          </div>

          {/* RIGHT: THE NPC SPRITE */}
          <div 
            className={`absolute bottom-4 -translate-x-1/2 flex flex-col items-center transition-all duration-[2500ms] ease-out z-10 ${
              isSpeakerNpc ? 'scale-110 brightness-110 drop-shadow-[0_0_15px_rgba(245,158,11,0.4)]' : 'scale-95 brightness-50 contrast-90'
            }`}
            style={{ 
              left: npcEntered ? '65%' : '110%',
              // Swap direction to face left (mirroring)
              transform: 'translateX(-50%) scaleX(-1)'
            }}
          >
            {/* Sprite Render (Flipped scaleX so it faces left naturally) */}
            <div 
              className={`w-32 h-32 border-b-4 border-transparent ${isSpeakerNpc && typingFinished ? 'animate-bounce' : ''}`}
              style={{
                backgroundImage: `url('https://res.cloudinary.com/dsucg33fv/image/upload/v1782439980/npc1_pdraha.png')`,
                backgroundSize: '400% 200%',
                // Columns: 4 (frame * 33.33%), Rows: 2 (row 0: walk, row 1: idle/talk)
                backgroundPosition: `${(npcFrame % 4) * 33.333}% ${(stage === 'walk-in' ? 0 : 1) * 100}%`,
                imageRendering: 'pixelated'
              }}
            />
            
            {/* Reverse text alignment to maintain readable text metadata label direction */}
            <div className="mt-1 px-3 py-0.5 rounded-full bg-amber-950/95 border border-amber-500/30 text-[9px] font-black text-amber-300 font-mono tracking-widest uppercase select-none" style={{ transform: 'scaleX(-1)' }}>
              NPC
            </div>
          </div>

          {/* Intro prompt label */}
          {stage === 'walk-in' && (
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 px-6 py-3 bg-slate-950/95 border border-amber-500/40 rounded-2xl shadow-2xl backdrop-blur-md text-center flex flex-col gap-1.5 animate-pulse select-none">
              <span className="text-sm font-black text-amber-400 tracking-wider">กำลังเดินทางเข้าสู่ดินแดนแห่งแสง...</span>
              <span className="text-[10px] font-mono text-gray-400">ผู้ดูแลมิติกำลังเดินมาต้อนรับเจ้า</span>
            </div>
          )}

        </div>
      )}

      {/* DIALOGUE INTERFACES */}
      {stage === 'dialogue' && (
        <div className="relative w-full max-w-3xl mx-auto z-20 mb-3 select-none">
          {/* Main Box frame */}
          <div className="relative bg-slate-900/95 border-4 border-amber-500/80 rounded-2xl shadow-[0_0_40px_rgba(245,158,11,0.3)] p-5 flex flex-col gap-2.5 backdrop-blur-md">
            
            {/* Floating speaker nameplate */}
            <div className={`absolute -top-5 left-6 px-4 py-1.5 border-2 border-white/10 rounded-xl shadow-lg flex items-center gap-1.5 text-xs font-black uppercase tracking-wider ${
              isSpeakerPlayer 
                ? 'bg-gradient-to-r from-indigo-600 to-indigo-800 text-white' 
                : 'bg-gradient-to-r from-amber-500 to-yellow-600 text-black border-amber-300/40'
            }`}>
              <span className="text-sm">{currentSpeech?.avatar}</span>
              <span>{currentSpeech?.name}</span>
            </div>

            {/* Speach text area */}
            <div className="pt-3 min-h-[72px] flex items-start gap-1">
              <p className="text-gray-100 font-sans font-semibold text-sm sm:text-base leading-relaxed tracking-wide select-none">
                {revealedText}
                {!typingFinished && <span className="inline-block w-2.5 h-4 bg-amber-400 ml-1 animate-pulse" />}
              </p>
            </div>

            {/* Advance Prompt Action Indicator */}
            <div className="w-full flex justify-between items-center border-t border-white/5 pt-2 mt-1">
              <span className="text-[9px] font-mono text-gray-500 uppercase tracking-widest">
                [ EXCHANGE {dialogueIndex + 1} / 8 ]
              </span>
              
              <div className="flex items-center gap-2 select-none">
                <span className="text-[10px] font-mono text-amber-400/80 uppercase font-black tracking-wide animate-pulse">
                  {typingFinished ? 'คลิกหน้าจอ / กดปุ่ม SPACE เพื่อถัดไป' : 'คลิกเพื่อข้ามข้อความ'}
                </span>
                <span className="w-2.5 h-2.5 bg-amber-400 rotate-45 transform origin-center animate-bounce rounded-[1px]" />
              </div>
            </div>

          </div>
        </div>
      )}

      {/* STAGE C: GRANDEST FINISH & DETAILED STATISTICS SCREEN */}
      {stage === 'finish' && (
        <div className="flex-1 w-full max-w-4xl mx-auto flex flex-col justify-center items-center gap-6 z-10 p-2 sm:p-4 select-none animate-scale-up">
          
          {/* High Impact Trophy Aura */}
          <div className="relative flex flex-col items-center">
            
            {/* Celebrative Side-by-side Sprites Spotlight Box */}
            <div className="flex justify-center items-center gap-10 sm:gap-24 mb-4 relative">
              
              {/* Floor Spotlight */}
              <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-72 h-6 rounded-full bg-amber-500/10 border border-amber-500/20 blur-sm pointer-events-none" />

              {/* Player (Dancing Row 0) */}
              <div className="flex flex-col items-center scale-110 drop-shadow-[0_0_20px_rgba(168,85,247,0.5)]">
                <div 
                  className="w-28 h-28 border-b-2 border-transparent animate-pulse"
                  style={{
                    backgroundImage: `url('https://res.cloudinary.com/w73gjzvh/image/upload/v1783650041/player_normal_jjbvqu.png')`,
                    backgroundSize: '400% 400%',
                    backgroundPosition: `${playerFrame * 33.333}% 100%`, // Dance Row index 0 is at bottom, translates to backgroundPositionY: 100%
                    imageRendering: 'pixelated'
                  }}
                />
                <span className="text-[9px] bg-indigo-950/80 px-2 py-0.5 rounded-full border border-indigo-500/30 text-indigo-300 font-bold tracking-widest font-mono">
                  DANCING PLAYER
                </span>
              </div>

              {/* Glowing Golden Trophy Badge */}
              <div className="w-16 h-16 rounded-full bg-gradient-to-b from-amber-400 to-yellow-600 p-0.5 shadow-[0_0_35px_rgba(245,158,11,0.6)] animate-bounce flex items-center justify-center z-10">
                <div className="w-full h-full rounded-full bg-slate-950 flex items-center justify-center">
                  <Trophy className="w-8 h-8 text-amber-400" />
                </div>
              </div>

              {/* NPC (Happy Idle) */}
              <div className="flex flex-col items-center scale-110 drop-shadow-[0_0_20px_rgba(245,158,11,0.5)]">
                <div 
                  className="w-24 h-24 border-b-2 border-transparent animate-pulse"
                  style={{
                    backgroundImage: `url('https://res.cloudinary.com/dsucg33fv/image/upload/v1782439980/npc1_pdraha.png')`,
                    backgroundSize: '400% 200%',
                    backgroundPosition: `${(npcFrame % 4) * 33.333}% 100%`, // Row index 1 (idle) is bottom, translates to backgroundPositionY: 100%
                    imageRendering: 'pixelated',
                    transform: 'scaleX(-1)' // facing left
                  }}
                />
                <span className="text-[9px] bg-amber-950/80 px-2 py-0.5 rounded-full border border-amber-500/30 text-amber-300 font-bold tracking-widest font-mono">
                  CELEBRATING NPC
                </span>
              </div>

            </div>

            <div className="flex flex-col items-center text-center gap-1">
              <h1 className="text-3xl sm:text-5xl font-black bg-gradient-to-r from-amber-300 via-yellow-400 to-orange-400 bg-clip-text text-transparent uppercase tracking-wider drop-shadow-lg font-sans">
                FINISH - VICTORY!
              </h1>
              <p className="text-amber-400/95 font-bold text-xs sm:text-sm tracking-widest uppercase font-mono flex items-center gap-1.5 bg-amber-500/10 border border-amber-500/20 px-4 py-1 rounded-full">
                <Sparkles className="w-4 h-4 text-amber-400" />
                <span>บันทึกประวัติศาสตร์ผู้กอบกู้อาณาจักรสำเร็จ</span>
              </p>
            </div>
          </div>

          {/* Premium Gameplay Statistics Panel Grid */}
          <div className="w-full max-w-xl bg-slate-900/90 border-2 border-amber-500/30 rounded-2xl p-5 sm:p-6 shadow-2xl backdrop-blur-xl flex flex-col gap-4">
            
            <div className="grid grid-cols-2 gap-3.5">
              
              <div className="bg-slate-950/80 border border-indigo-500/20 rounded-xl p-3 flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-indigo-500/10 flex items-center justify-center border border-indigo-500/20 text-indigo-400">
                  <Flame className="w-5 h-5" />
                </div>
                <div className="flex flex-col">
                  <span className="text-[9px] text-gray-500 font-mono uppercase tracking-wider">กำจัดมอนสเตอร์</span>
                  <span className="text-lg font-black text-white">{stats.kills} ตัว</span>
                </div>
              </div>

              <div className="bg-slate-950/80 border border-amber-500/20 rounded-xl p-3 flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-amber-500/10 flex items-center justify-center border border-amber-500/20 text-amber-400">
                  <Sword className="w-5 h-5" />
                </div>
                <div className="flex flex-col">
                  <span className="text-[9px] text-gray-500 font-mono uppercase tracking-wider">ดาเมจรวมทั้งหมด</span>
                  <span className="text-lg font-black text-amber-400">{stats.damageDealt.toLocaleString()}</span>
                </div>
              </div>

              <div className="bg-slate-950/80 border border-pink-500/20 rounded-xl p-3 flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-pink-500/10 flex items-center justify-center border border-pink-500/20 text-pink-400">
                  <Zap className="w-5 h-5 animate-pulse" />
                </div>
                <div className="flex flex-col">
                  <span className="text-[9px] text-gray-500 font-mono uppercase tracking-wider">คอมโบสุงสุด</span>
                  <span className="text-lg font-black text-pink-500">{stats.maxCombo}x COMBO</span>
                </div>
              </div>

              <div className="bg-slate-950/80 border border-rose-500/20 rounded-xl p-3 flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-rose-500/10 flex items-center justify-center border border-rose-500/20 text-rose-400">
                  <Heart className="w-5 h-5" />
                </div>
                <div className="flex flex-col">
                  <span className="text-[9px] text-gray-500 font-mono uppercase tracking-wider">พลังชีวิตที่เหลือ</span>
                  <span className="text-sm font-black text-rose-500 flex items-center gap-0.5">
                    {Array.from({ length: 5 }).map((_, idx) => (
                      <span key={idx} className="text-base">
                        {idx < playerHealth ? '❤️' : '🖤'}
                      </span>
                    ))}
                  </span>
                </div>
              </div>

            </div>

            {/* Small Narrative Sign-off */}
            <p className="text-[10px] text-gray-400 text-center font-mono uppercase tracking-wider px-2">
              "ขอบคุณผู้กล้า เอลิน่าขอมอบแสงสว่างชั่วนิรันดร์นี้ให้กับเจ้า"
            </p>

          </div>

          {/* Action buttons (Return to Title) */}
          <button
            id="ending-back-to-menu-btn"
            onClick={(e) => {
              e.stopPropagation(); // prevent clicking background logic
              sfx.playBeep(220, 0.15, 'sine', 0.1);
              setTimeout(() => sfx.playBeep(261.63, 0.3, 'sine', 0.1), 120);
              handleBackToMenu();
            }}
            className="w-full max-w-sm px-8 py-3.5 bg-gradient-to-r from-amber-500 via-yellow-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 border border-amber-300/40 text-black font-black uppercase tracking-widest rounded-2xl shadow-xl shadow-amber-500/10 active:scale-95 transition-all text-xs sm:text-sm flex items-center justify-center gap-2.5 z-20 cursor-pointer"
          >
            <Home className="w-5 h-5" />
            <span>กลับสู่หน้าหลัก (Main Menu)</span>
          </button>

        </div>
      )}

      {/* Decorative footer */}
      <div className="w-full text-center z-10 pointer-events-none select-none">
        <span className="text-[8px] font-mono text-gray-600 uppercase tracking-widest">
          © 2026 VOID CONQUEROR - LIGHT OF DAWN EPILOGUE
        </span>
      </div>
    </div>
  );
}
