import React, { useState, useRef } from 'react';
import StartScreen from './components/StartScreen';
import GameCanvas from './components/GameCanvas';
import HUD from './components/HUD';
import EndingScreen from './components/EndingScreen';
import { Keybinds, ControlPreset, GameStats } from './types';
import { Skull, RefreshCw, Home, Heart, Swords, Trophy, Sparkles } from 'lucide-react';

export default function App() {
  // Navigation & Router state
  const [currentScreen, setCurrentScreen] = useState<'menu' | 'game' | 'ending'>('menu');

  // Control and Binding configuration state
  const [keybinds, setKeybinds] = useState<Keybinds>({
    up: 'w',
    down: 's',
    left: 'a',
    right: 'd',
    attack: 'p',
    skill: 'o'
  });
  const [controlPreset, setControlPreset] = useState<ControlPreset>('WASD');
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [isVirtualJoystickActive, setIsVirtualJoystickActive] = useState<boolean>(false);

  // Virtual joystick vector inputs (-1 to 1) for mobile/touch play
  const [joystickVector, setJoystickVector] = useState<{ x: number; y: number } | null>(null);

  // Player animation state synced from Canvas to HUD
  const [playerState, setPlayerState] = useState<'idle' | 'walk' | 'attack' | 'dance'>('idle');

  // Player Life Energy state (5 Hits limit)
  const [playerHealth, setPlayerHealth] = useState<number>(5);
  const [isGameOver, setIsGameOver] = useState<boolean>(false);

  // Session Game stats
  const [stats, setStats] = useState<GameStats>({
    kills: 0,
    damageDealt: 0,
    combo: 0,
    maxCombo: 0
  });

  // Action call refs to bind HUD clicks with the internal 3D canvas thread
  const attackTriggerRef = useRef<(() => void) | null>(null);
  const skillTriggerRef = useRef<(() => void) | null>(null);

  const handleResetStats = () => {
    setStats({
      kills: 0,
      damageDealt: 0,
      combo: 0,
      maxCombo: 0
    });
  };

  const handleRestartGame = () => {
    setPlayerHealth(5);
    setIsGameOver(false);
    setJoystickVector(null);
    setStats(prev => ({
      ...prev,
      combo: 0
    }));
  };

  const handleBackToMenu = () => {
    setJoystickVector(null);
    setStats(prev => ({ ...prev, combo: 0 }));
    setPlayerHealth(5);
    setIsGameOver(false);
    setCurrentScreen('menu');
  };

  return (
    <div className="w-full h-screen overflow-hidden relative bg-black">
      {currentScreen === 'menu' ? (
        <StartScreen
          keybinds={keybinds}
          setKeybinds={setKeybinds}
          controlPreset={controlPreset}
          setControlPreset={setControlPreset}
          soundEnabled={soundEnabled}
          setSoundEnabled={setSoundEnabled}
          isVirtualJoystickActive={isVirtualJoystickActive}
          setIsVirtualJoystickActive={setIsVirtualJoystickActive}
          onStartGame={() => {
            handleRestartGame();
            setCurrentScreen('game');
          }}
        />
      ) : currentScreen === 'ending' ? (
        <EndingScreen
          stats={stats}
          playerHealth={playerHealth}
          soundEnabled={soundEnabled}
          handleBackToMenu={handleBackToMenu}
        />
      ) : (
        <div className="w-full h-full relative">
          {/* Active 3D Game Canvas Area */}
          <GameCanvas
            keybinds={keybinds}
            controlPreset={controlPreset}
            isVirtualJoystickActive={isVirtualJoystickActive}
            joystickVector={joystickVector}
            stats={stats}
            setStats={setStats}
            onBackToMenu={handleBackToMenu}
            playerState={playerState}
            setPlayerState={setPlayerState}
            attackTriggerRef={attackTriggerRef}
            skillTriggerRef={skillTriggerRef}
            playerHealth={playerHealth}
            setPlayerHealth={setPlayerHealth}
            isGameOver={isGameOver}
            setIsGameOver={setIsGameOver}
            onTriggerEnding={() => setCurrentScreen('ending')}
          />

          {/* Interactive HUD overlay */}
          <HUD
            stats={stats}
            onResetStats={handleResetStats}
            onBackToMenu={handleBackToMenu}
            keybinds={keybinds}
            playerState={playerState}
            onTriggerAttack={() => {
              if (attackTriggerRef.current) attackTriggerRef.current();
            }}
            onTriggerSkill={() => {
              if (skillTriggerRef.current) skillTriggerRef.current();
            }}
            isVirtualJoystickActive={isVirtualJoystickActive}
            onJoystickMove={(vector) => setJoystickVector(vector)}
            playerHealth={playerHealth}
          />

          {/* 3. GAME OVER MODAL POPUP */}
          {isGameOver && (
            <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md animate-fade-in p-4">
              <div 
                id="gameover-modal"
                className="w-full max-w-md bg-slate-900 border border-red-500/30 rounded-3xl p-8 shadow-[0_0_50px_rgba(239,68,68,0.2)] text-center flex flex-col items-center gap-6"
              >
                {/* Skull death icon glowing */}
                <div className="w-16 h-16 rounded-full bg-red-500/10 border border-red-500/20 flex items-center justify-center shadow-[0_0_20px_rgba(239,68,68,0.2)] animate-pulse mb-2">
                  <Skull className="w-8 h-8 text-red-500" />
                </div>

                <div className="flex flex-col gap-1.5">
                  <h2 className="text-3xl font-black text-white tracking-wider font-sans">GAME OVER</h2>
                  <p className="text-red-400 font-medium text-xs uppercase tracking-widest">พลังชีวิตหมดสิ้นแล้ว!</p>
                </div>

                {/* Score Summary Box */}
                <div className="w-full bg-black/40 border border-white/5 rounded-2xl p-4 grid grid-cols-2 gap-4 text-left">
                  <div className="flex flex-col gap-0.5">
                    <span className="text-[10px] text-gray-500 uppercase tracking-wider font-mono">กำจัดศัตรู</span>
                    <span className="text-xl font-bold text-white flex items-center gap-1.5">
                      <Swords className="w-4 h-4 text-pink-500" />
                      <span>{stats.kills}</span>
                    </span>
                  </div>
                  <div className="flex flex-col gap-0.5">
                    <span className="text-[10px] text-gray-500 uppercase tracking-wider font-mono">คอมโบสูงสุด</span>
                    <span className="text-xl font-bold text-pink-400 font-mono">{stats.maxCombo}x</span>
                  </div>
                  <div className="col-span-2 border-t border-white/5 pt-2 flex items-center justify-between">
                    <span className="text-[10px] text-gray-500 uppercase tracking-wider font-mono">ดาเมจรวมที่ทำได้</span>
                    <span className="text-sm font-black text-amber-400 font-mono">{stats.damageDealt.toLocaleString()} HP</span>
                  </div>
                </div>

                {/* Action Controls */}
                <div className="w-full flex flex-col sm:flex-row gap-3">
                  <button
                    id="gameover-retry-btn"
                    onClick={handleRestartGame}
                    className="flex-1 flex items-center justify-center gap-2 px-6 py-3.5 bg-gradient-to-r from-red-600 to-rose-500 hover:from-red-500 hover:to-rose-400 border border-red-400 text-white font-bold rounded-2xl shadow-lg shadow-red-500/25 active:scale-95 transition-all text-sm"
                  >
                    <RefreshCw className="w-4 h-4 animate-spin-slow" />
                    <span>เล่นอีกครั้ง</span>
                  </button>

                  <button
                    id="gameover-home-btn"
                    onClick={handleBackToMenu}
                    className="flex-1 flex items-center justify-center gap-2 px-6 py-3.5 bg-slate-850 hover:bg-slate-800 border border-white/10 text-gray-200 hover:text-white font-semibold rounded-2xl active:scale-95 transition-all text-sm"
                  >
                    <Home className="w-4 h-4" />
                    <span>กลับหน้าหลัก</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

