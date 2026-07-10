import React, { useState, useEffect, useRef } from 'react';
import { Swords, Zap, ArrowLeft, RefreshCw, Trophy, Target, Heart } from 'lucide-react';
import { GameStats, Keybinds } from '../types';

interface HUDProps {
  stats: GameStats;
  onResetStats: () => void;
  onBackToMenu: () => void;
  keybinds: Keybinds;
  playerState: string;
  onTriggerAttack: () => void;
  onTriggerSkill: () => void;
  isVirtualJoystickActive: boolean;
  onJoystickMove: (vector: { x: number; y: number } | null) => void;
  playerHealth: number;
}

export default function HUD({
  stats,
  onResetStats,
  onBackToMenu,
  keybinds,
  playerState,
  onTriggerAttack,
  onTriggerSkill,
  isVirtualJoystickActive,
  onJoystickMove,
  playerHealth
}: HUDProps) {
  // Cooldown ratios for indicators (0 to 1)

  const [attackCooldown, setAttackCooldown] = useState(0);
  const [skillCooldown, setSkillCooldown] = useState(0);

  // Animate cooldowns
  useEffect(() => {
    let lastTime = performance.now();
    let frameId: number;

    const tick = (now: number) => {
      const delta = (now - lastTime) / 1000;
      lastTime = now;

      setAttackCooldown(prev => Math.max(0, prev - delta / 0.25)); // Attack takes 0.25s
      setSkillCooldown(prev => Math.max(0, prev - delta / 3.0));   // Skill cooldown is 3s

      frameId = requestAnimationFrame(tick);
    };

    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, []);

  const handleAttackClick = () => {
    if (attackCooldown === 0) {
      setAttackCooldown(1);
      onTriggerAttack();
    }
  };

  const handleSkillClick = () => {
    if (skillCooldown === 0) {
      setSkillCooldown(1);
      onTriggerSkill();
    }
  };

  // Keyboard listeners for cooldown visual triggers
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      if (key === 'p' || key === keybinds.attack.toLowerCase()) {
        if (attackCooldown === 0) setAttackCooldown(1);
      }
      if (key === 'o' || key === keybinds.skill.toLowerCase()) {
        if (skillCooldown === 0) setSkillCooldown(1);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [keybinds, attackCooldown, skillCooldown]);

  // Joystick state & dragging logic
  const joystickContainerRef = useRef<HTMLDivElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [knobPos, setKnobPos] = useState({ x: 0, y: 0 });

  const handleStartDrag = (e: React.MouseEvent | React.TouchEvent) => {
    setIsDragging(true);
    updateJoystickPos(e);
  };

  const handleDragMove = (e: MouseEvent | TouchEvent) => {
    if (!isDragging) return;
    updateJoystickPos(e);
  };

  const handleStopDrag = () => {
    setIsDragging(false);
    setKnobPos({ x: 0, y: 0 });
    onJoystickMove(null);
  };

  const updateJoystickPos = (e: any) => {
    if (!joystickContainerRef.current) return;
    const rect = joystickContainerRef.current.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;

    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;

    const rawX = clientX - centerX;
    const rawY = clientY - centerY;

    const distance = Math.sqrt(rawX * rawX + rawY * rawY);
    const maxDistance = rect.width / 2 - 10; // Margin bound

    let finalX = rawX;
    let finalY = rawY;

    if (distance > maxDistance) {
      finalX = (rawX / distance) * maxDistance;
      finalY = (rawY / distance) * maxDistance;
    }

    setKnobPos({ x: finalX, y: finalY });

    // Send normalized movement vectors (-1 to 1)
    onJoystickMove({
      x: finalX / maxDistance,
      y: finalY / maxDistance
    });
  };

  useEffect(() => {
    if (isDragging) {
      window.addEventListener('mousemove', handleDragMove);
      window.addEventListener('mouseup', handleStopDrag);
      window.addEventListener('touchmove', handleDragMove, { passive: false });
      window.addEventListener('touchend', handleStopDrag);
    } else {
      window.removeEventListener('mousemove', handleDragMove);
      window.removeEventListener('mouseup', handleStopDrag);
      window.removeEventListener('touchmove', handleDragMove);
      window.removeEventListener('touchend', handleStopDrag);
    }
    return () => {
      window.removeEventListener('mousemove', handleDragMove);
      window.removeEventListener('mouseup', handleStopDrag);
      window.removeEventListener('touchmove', handleDragMove);
      window.removeEventListener('touchend', handleStopDrag);
    };
  }, [isDragging]);

  return (
    <div className="absolute inset-0 z-10 pointer-events-none flex flex-col justify-between p-6 font-sans">
      
      {/* 1. TOP HEADER STATUS ROW */}
      <div className="w-full flex items-start justify-between">
        
        {/* Left Side: Back & Reset Buttons */}
        <div className="flex flex-col gap-2 pointer-events-auto">
          <button
            id="hud-back-btn"
            onClick={onBackToMenu}
            className="flex items-center gap-2 px-4 py-2 bg-slate-900/80 hover:bg-slate-800 border border-white/10 rounded-xl text-white font-bold text-sm shadow-lg transition-all"
          >
            <ArrowLeft className="w-4 h-4 text-blue-400" />
            <span>ออกจากเกม</span>
          </button>
          
          <button
            id="hud-reset-stats-btn"
            onClick={onResetStats}
            className="flex items-center gap-2 px-3 py-1 bg-slate-950/50 hover:bg-slate-900 border border-white/5 rounded-lg text-gray-400 hover:text-white text-xs transition-all animate-fade-in"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>รีเซ็ตสถิติ</span>
          </button>

          {/* Player Hearts Container */}
          <div className="flex flex-col gap-1.5 mt-1 bg-slate-900/80 border border-white/10 rounded-2xl p-3 shadow-lg w-fit animate-fade-in">
            <span className="text-[9px] uppercase tracking-wider font-black text-rose-400">พลังชีวิต (Life)</span>
            <div className="flex items-center gap-1.5">
              {[1, 2, 3, 4, 5].map((h) => (
                <Heart
                  key={h}
                  className={`w-5 h-5 transition-all duration-300 ${
                    h <= playerHealth
                      ? 'text-red-500 fill-red-500 filter drop-shadow-[0_0_6px_rgba(239,68,68,0.7)] scale-110'
                      : 'text-gray-600 scale-95'
                  }`}
                />
              ))}
            </div>
          </div>
        </div>

        {/* Center: Live Combo tracker */}
        {stats.combo > 0 && (
          <div className="flex flex-col items-center bg-black/60 border border-pink-500/30 px-6 py-2 rounded-2xl shadow-[0_0_20px_rgba(236,72,153,0.15)] animate-bounce-slow">
            <span className="text-[10px] uppercase font-black tracking-widest text-pink-400">Combo Streak</span>
            <span className="text-3xl font-black text-white">{stats.combo}x</span>
            {stats.combo >= 5 && (
              <span className="text-[9px] font-mono text-amber-400 tracking-wider">Void Multiplier Active!</span>
            )}
          </div>
        )}

        {/* Right Side: Stats Panel */}
        <div className="flex flex-col gap-2.5 bg-slate-900/80 border border-white/10 rounded-2xl p-4 shadow-xl pointer-events-auto min-w-[200px]">
          <div className="flex items-center gap-1.5 border-b border-white/5 pb-1.5 mb-1">
            <Trophy className="w-4 h-4 text-amber-400" />
            <h3 className="text-xs font-bold uppercase tracking-wider text-amber-400">สถิติการเล่น</h3>
          </div>

          <div className="grid grid-cols-2 gap-2 text-xs">
            <div className="bg-black/30 p-2 rounded-lg border border-white/5 flex flex-col">
              <span className="text-[9px] text-gray-500 uppercase">ทำลาย (Kills)</span>
              <span className="font-bold text-white text-sm">{stats.kills}</span>
            </div>
            <div className="bg-black/30 p-2 rounded-lg border border-white/5 flex flex-col">
              <span className="text-[9px] text-gray-500 uppercase">คอมโบสูงสุด</span>
              <span className="font-bold text-pink-400 text-sm">{stats.maxCombo}x</span>
            </div>
          </div>

          <div className="bg-black/40 p-2.5 rounded-lg border border-white/5 flex items-center justify-between">
            <span className="text-[9px] text-gray-400 uppercase">ดาเมจรวม</span>
            <span className="font-mono font-bold text-blue-400 text-xs">{stats.damageDealt.toLocaleString()} HP</span>
          </div>
        </div>

      </div>

      {/* 2. BOTTOM CONTROL ROW (Virtual Joystick and Action Buttons) */}
      <div className="w-full flex items-end justify-between mt-auto">
        
        {/* Bottom Left: Touch analog Joystick or Key Guide */}
        <div className="pointer-events-auto">
          {isVirtualJoystickActive ? (
            <div className="flex flex-col items-center gap-2">
              <div 
                ref={joystickContainerRef}
                onMouseDown={handleStartDrag}
                onTouchStart={handleStartDrag}
                className="w-28 h-28 rounded-full bg-slate-950/80 border border-blue-500/20 shadow-inner flex items-center justify-center relative cursor-grab active:cursor-grabbing shadow-[0_0_20px_rgba(59,130,246,0.1)]"
              >
                {/* Center Core dot */}
                <div className="w-6 h-6 rounded-full bg-blue-500/10 border border-blue-500/20 pointer-events-none" />
                
                {/* Drag Knob */}
                <div 
                  className="w-11 h-11 rounded-full bg-gradient-to-tr from-blue-600 to-indigo-500 border border-blue-400 flex items-center justify-center shadow-lg pointer-events-none absolute"
                  style={{
                    transform: `translate(${knobPos.x}px, ${knobPos.y}px)`,
                    transition: isDragging ? 'none' : 'transform 0.15s ease-out'
                  }}
                >
                  <div className="w-3.5 h-3.5 rounded-full bg-white/20 animate-pulse" />
                </div>
              </div>
              <span className="text-[9px] font-mono text-blue-400/80 tracking-widest uppercase">Analog Joystick</span>
            </div>
          ) : (
            <div className="bg-slate-950/80 border border-white/10 rounded-2xl p-4 shadow-xl max-w-sm flex flex-col gap-2">
              <div className="flex items-center gap-1.5 border-b border-white/5 pb-1">
                <Target className="w-4 h-4 text-blue-400" />
                <span className="text-xs font-bold uppercase text-blue-400 tracking-wider">คู่มือปุ่มควบคุม</span>
              </div>
              <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-[10px] font-mono">
                <div className="flex justify-between items-center py-0.5 border-b border-white/5">
                  <span className="text-gray-500">เคลื่อนที่:</span>
                  <span className="text-gray-300 font-bold">W, A, S, D / ลูกศร</span>
                </div>
                <div className="flex justify-between items-center py-0.5 border-b border-white/5">
                  <span className="text-gray-500">ทิศทาง:</span>
                  <span className="text-gray-300 font-bold">8 ทิศทาง</span>
                </div>
                <div className="flex justify-between items-center py-0.5 border-b border-white/5">
                  <span className="text-gray-500">โจมตี (ต่อย):</span>
                  <span className="text-pink-400 font-bold uppercase">ปุ่ม P / {keybinds.attack}</span>
                </div>
                <div className="flex justify-between items-center py-0.5 border-b border-white/5">
                  <span className="text-gray-500">สกิลวงแหวน:</span>
                  <span className="text-amber-400 font-bold uppercase">ปุ่ม O / {keybinds.skill}</span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Bottom Right: Touch Action Buttons */}
        <div className="flex items-center gap-4 pointer-events-auto">
          
          {/* Action Attack P Button */}
          <div className="relative">
            <button
              id="hud-action-attack-btn"
              onClick={handleAttackClick}
              disabled={attackCooldown > 0}
              className={`w-14 h-14 rounded-full bg-slate-950/90 border border-pink-500/30 flex flex-col items-center justify-center transition-all select-none ${
                attackCooldown > 0 
                  ? 'opacity-50 cursor-not-allowed scale-95' 
                  : 'hover:scale-105 hover:bg-pink-950/10 border-pink-500 shadow-[0_0_15px_rgba(236,72,153,0.2)] active:scale-95'
              }`}
            >
              <Swords className="w-5 h-5 text-pink-400" />
              <span className="text-[8px] font-bold text-pink-400 uppercase tracking-tighter mt-0.5">Punch [P]</span>
            </button>
            {attackCooldown > 0 && (
              <div 
                className="absolute inset-0 rounded-full bg-black/60 flex items-center justify-center font-mono text-[10px] font-black text-pink-400 pointer-events-none"
                style={{
                  clipPath: `polygon(50% 50%, 50% 0%, ${attackCooldown >= 0.75 ? '100% 0%,' : ''} ${attackCooldown >= 0.5 ? '100% 100%,' : ''} ${attackCooldown >= 0.25 ? '0% 100%,' : ''} 0% 0%, 50% 0%)`
                }}
              >
                {Math.ceil(attackCooldown * 10) / 10}
              </div>
            )}
          </div>

          {/* Action Skill O Button */}
          <div className="relative">
            <button
              id="hud-action-skill-btn"
              onClick={handleSkillClick}
              disabled={skillCooldown > 0}
              className={`w-16 h-16 rounded-full bg-slate-950/90 border border-amber-500/30 flex flex-col items-center justify-center transition-all select-none ${
                skillCooldown > 0 
                  ? 'opacity-50 cursor-not-allowed scale-95' 
                  : 'hover:scale-105 hover:bg-amber-950/10 border-amber-500 shadow-[0_0_20px_rgba(245,158,11,0.25)] active:scale-95'
              }`}
            >
              <Zap className="w-5.5 h-5.5 text-amber-400" />
              <span className="text-[8px] font-bold text-amber-400 uppercase tracking-tighter mt-0.5">Burst [O]</span>
            </button>
            {skillCooldown > 0 && (
              <div 
                className="absolute inset-0 rounded-full bg-black/70 flex items-center justify-center font-mono text-xs font-black text-amber-400 pointer-events-none"
              >
                {Math.ceil(skillCooldown * 10) / 10}s
              </div>
            )}
          </div>

        </div>

      </div>

    </div>
  );
}
