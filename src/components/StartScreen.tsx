import React, { useState, useEffect } from 'react';
import { Gamepad2, Settings, Play, Volume2, VolumeX, RefreshCw, Key, HelpCircle } from 'lucide-react';
import { sfx } from '../audio';
import { Keybinds, ControlPreset } from '../types';

interface StartScreenProps {
  keybinds: Keybinds;
  setKeybinds: (keybinds: Keybinds) => void;
  controlPreset: ControlPreset;
  setControlPreset: (preset: ControlPreset) => void;
  soundEnabled: boolean;
  setSoundEnabled: (enabled: boolean) => void;
  isVirtualJoystickActive: boolean;
  setIsVirtualJoystickActive: (active: boolean) => void;
  onStartGame: () => void;
}

export default function StartScreen({
  keybinds,
  setKeybinds,
  controlPreset,
  setControlPreset,
  soundEnabled,
  setSoundEnabled,
  isVirtualJoystickActive,
  setIsVirtualJoystickActive,
  onStartGame
}: StartScreenProps) {
  const [activeTab, setActiveTab] = useState<'main' | 'controls' | 'help'>('main');
  const [listeningFor, setListeningFor] = useState<keyof Keybinds | null>(null);

  // Sync volume state with synthesizer
  useEffect(() => {
    sfx.muted = !soundEnabled;
  }, [soundEnabled]);

  const playHover = () => {
    sfx.playBeep(330, 0.05, 'triangle', 0.03);
  };

  const playClick = () => {
    sfx.playBeep(520, 0.1, 'sine', 0.06);
  };

  // Listen to keyboard binds reassignment
  useEffect(() => {
    if (!listeningFor) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      e.preventDefault();
      // Record key name nicely
      const keyName = e.key === ' ' ? 'Space' : e.key;

      setKeybinds({
        ...keybinds,
        [listeningFor]: keyName
      });

      setListeningFor(null);
      sfx.playBeep(700, 0.1, 'sine', 0.08);
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [listeningFor, keybinds, setKeybinds]);

  // Apply default presets when changed
  const applyPreset = (preset: ControlPreset) => {
    playClick();
    setControlPreset(preset);
    if (preset === 'WASD') {
      setKeybinds({
        up: 'w',
        down: 's',
        left: 'a',
        right: 'd',
        attack: 'p',
        skill: 'o'
      });
    } else if (preset === 'Arrows') {
      setKeybinds({
        up: 'ArrowUp',
        down: 'ArrowDown',
        left: 'ArrowLeft',
        right: 'ArrowRight',
        attack: 'p',
        skill: 'o'
      });
    }
  };

  const resetToDefaults = () => {
    sfx.playBeep(440, 0.15, 'triangle', 0.08);
    setControlPreset('WASD');
    setKeybinds({
      up: 'w',
      down: 's',
      left: 'a',
      right: 'd',
      attack: 'p',
      skill: 'o'
    });
    setIsVirtualJoystickActive(false);
  };

  return (
    <div className="w-full h-screen overflow-hidden bg-radial from-slate-900 via-slate-950 to-black text-white font-sans flex flex-col justify-between relative select-none">
      
      {/* Background Animated Space Starfield Grid */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#0f172a_1px,transparent_1px),linear-gradient(to_bottom,#0f172a_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_50%,#000_70%,transparent_100%)] opacity-35" />
      <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] bg-blue-900/10 blur-[130px] rounded-full pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] bg-pink-900/10 blur-[130px] rounded-full pointer-events-none" />

      {/* Top Navbar HUD Bar */}
      <header className="z-20 w-full px-8 py-5 flex items-center justify-between border-b border-white/5 bg-black/40 backdrop-blur-md">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-blue-500/10 rounded-xl border border-blue-500/20 shadow-[0_0_15px_rgba(59,130,246,0.1)]">
            <Gamepad2 className="w-5 h-5 text-blue-400" />
          </div>
          <div>
            <h1 className="text-sm font-black uppercase tracking-widest text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-indigo-300">Void Sentinel</h1>
            <p className="text-[10px] text-gray-500 font-mono">Legend of the Void 3D • Beta v1.2.0</p>
          </div>
        </div>

        {/* Audio Mute Switch */}
        <button
          id="sound-toggle-btn"
          onClick={() => {
            setSoundEnabled(!soundEnabled);
            sfx.playBeep(600, 0.05, 'sine', 0.05);
          }}
          className="flex items-center gap-2 px-4 py-2 rounded-xl border border-white/10 bg-white/5 hover:bg-white/10 hover:border-white/20 transition-all text-xs cursor-pointer"
          onMouseEnter={playHover}
        >
          {soundEnabled ? (
            <>
              <Volume2 className="w-4 h-4 text-emerald-400" />
              <span className="text-gray-300 font-medium">เปิดเสียง (SFX On)</span>
            </>
          ) : (
            <>
              <VolumeX className="w-4 h-4 text-rose-400" />
              <span className="text-gray-500 font-medium">ปิดเสียง (Muted)</span>
            </>
          )}
        </button>
      </header>

      {/* Main Body */}
      <main className="flex-1 w-full flex flex-col items-center justify-center p-6 z-10">
        
        {/* Floating Game Logo */}
        <div className="flex flex-col items-center text-center max-w-4xl w-full mb-12">
          <div className="animate-float mb-4 relative flex items-center justify-center">
            <img
              id="game-logo-image"
              src="https://res.cloudinary.com/dsucg33fv/image/upload/v1782709347/logo_i8827v.png"
              alt="Game Logo"
              className="w-72 sm:w-96 md:w-[460px] h-auto drop-shadow-[0_0_35px_rgba(59,130,246,0.3)] filter hover:brightness-110 active:scale-98 transition-all duration-500 cursor-pointer"
              onClick={() => sfx.playSkill()}
            />
          </div>
          <p className="text-blue-400/80 tracking-[0.4em] text-[10px] sm:text-xs uppercase font-mono font-medium drop-shadow animate-pulse">
            — Arena Challenge Mode —
          </p>
        </div>

        {/* Dynamic Card Container depending on Selected Tab */}
        <div className="w-full max-w-2xl bg-slate-900/40 border border-white/10 rounded-2xl p-6 sm:p-8 backdrop-blur-xl shadow-2xl flex flex-col gap-6">
          
          {/* Section 1: Navigation Tabs */}
          <div className="flex border-b border-white/5 pb-3 gap-2">
            <button
              onClick={() => { playClick(); setActiveTab('main'); }}
              className={`px-4 py-2 text-xs font-bold uppercase tracking-wider rounded-lg transition-all ${
                activeTab === 'main' ? 'bg-blue-600/25 border border-blue-500/40 text-blue-400' : 'text-gray-400 hover:text-white hover:bg-white/5'
              }`}
            >
              เมนูหลัก
            </button>
            <button
              onClick={() => { playClick(); setActiveTab('controls'); }}
              className={`px-4 py-2 text-xs font-bold uppercase tracking-wider rounded-lg transition-all ${
                activeTab === 'controls' ? 'bg-blue-600/25 border border-blue-500/40 text-blue-400' : 'text-gray-400 hover:text-white hover:bg-white/5'
              }`}
            >
              ตั้งค่าการควบคุม
            </button>
            <button
              onClick={() => { playClick(); setActiveTab('help'); }}
              className={`px-4 py-2 text-xs font-bold uppercase tracking-wider rounded-lg transition-all ${
                activeTab === 'help' ? 'bg-blue-600/25 border border-blue-500/40 text-blue-400' : 'text-gray-400 hover:text-white hover:bg-white/5'
              }`}
            >
              วิธีเล่น & สกิล
            </button>
          </div>

          {/* Tab Content 1: Main Actions */}
          {activeTab === 'main' && (
            <div className="flex flex-col gap-4 animate-fade-in">
              <button
                id="enter-game-btn"
                onClick={() => { playClick(); onStartGame(); }}
                className="w-full py-4 bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 hover:from-blue-500 hover:via-indigo-500 hover:to-violet-500 text-base font-black tracking-widest uppercase transition-all shadow-[0_0_30px_rgba(79,70,229,0.35)] hover:shadow-[0_0_40px_rgba(79,70,229,0.5)] border border-indigo-400 rounded-xl active:scale-98 text-center text-white cursor-pointer"
                onMouseEnter={playHover}
              >
                เข้าเล่นเกม (Start Challenge)
              </button>

              <div className="grid grid-cols-2 gap-4 mt-2">
                <button
                  onClick={() => { playClick(); setActiveTab('controls'); }}
                  className="flex items-center justify-center gap-2 py-3 bg-white/5 hover:bg-white/10 text-xs font-bold uppercase tracking-wider transition-all border border-white/5 rounded-xl text-gray-300 cursor-pointer"
                  onMouseEnter={playHover}
                >
                  <Settings className="w-4 h-4 text-blue-400" />
                  <span>ปรับแต่งปุ่ม</span>
                </button>

                <button
                  onClick={() => { playClick(); setActiveTab('help'); }}
                  className="flex items-center justify-center gap-2 py-3 bg-white/5 hover:bg-white/10 text-xs font-bold uppercase tracking-wider transition-all border border-white/5 rounded-xl text-gray-300 cursor-pointer"
                  onMouseEnter={playHover}
                >
                  <HelpCircle className="w-4 h-4 text-indigo-400" />
                  <span>วิธีเล่น</span>
                </button>
              </div>

              {/* Layout Config summary */}
              <div className="bg-slate-950/50 rounded-xl p-4 border border-white/5 flex items-center justify-between text-xs font-mono">
                <div className="flex flex-col gap-0.5">
                  <span className="text-gray-500 text-[10px] uppercase">Control Preset</span>
                  <span className="text-blue-400 font-bold">{controlPreset} Mode</span>
                </div>
                <div className="flex flex-col gap-0.5 text-right">
                  <span className="text-gray-500 text-[10px] uppercase">On-Screen Joystick</span>
                  <span className={isVirtualJoystickActive ? 'text-emerald-400 font-bold' : 'text-gray-500'}>
                    {isVirtualJoystickActive ? 'Enabled' : 'Disabled'}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Tab Content 2: Keys Customize */}
          {activeTab === 'controls' && (
            <div className="flex flex-col gap-5 animate-fade-in">
              
              {/* Presets Grid */}
              <div className="flex flex-col gap-2">
                <label className="text-[10px] uppercase font-black text-gray-400 tracking-wider">เลือกค่าการบังคับพื้นฐาน</label>
                <div className="grid grid-cols-3 gap-2">
                  {(['WASD', 'Arrows', 'Custom'] as const).map(preset => (
                    <button
                      key={preset}
                      onClick={() => applyPreset(preset)}
                      className={`py-2.5 text-xs font-bold rounded-lg border uppercase tracking-wider transition-all ${
                        controlPreset === preset
                          ? 'bg-blue-600/15 border-blue-500 text-blue-400 shadow-[0_0_12px_rgba(59,130,246,0.2)]'
                          : 'bg-white/5 border-white/5 hover:bg-white/10 text-gray-400'
                      }`}
                    >
                      {preset} Mode
                    </button>
                  ))}
                </div>
              </div>

              {/* Key Bindings List */}
              <div className="flex flex-col gap-3">
                <div className="flex items-center justify-between">
                  <label className="text-[10px] uppercase font-black text-gray-400 tracking-wider">ตั้งค่าปุ่มตัวละคร (คลิกเพื่อเปลี่ยน)</label>
                  <button
                    onClick={resetToDefaults}
                    className="text-[9px] text-blue-400 hover:underline flex items-center gap-1 font-bold uppercase font-mono"
                  >
                    <RefreshCw className="w-3 h-3" /> คืนค่าเริ่มต้น
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  
                  {/* Up Direction */}
                  <div className="flex justify-between items-center p-3 bg-white/5 rounded-xl border border-white/5 hover:border-white/10 transition-all">
                    <span className="text-xs text-gray-300 font-medium">เดินขึ้น (Up)</span>
                    <button
                      onClick={() => { playClick(); setListeningFor('up'); setControlPreset('Custom'); }}
                      className={`px-3 py-1.5 rounded-lg font-mono text-xs uppercase font-black min-w-[85px] border text-center transition-all ${
                        listeningFor === 'up'
                          ? 'bg-pink-600 border-pink-500 text-white animate-pulse'
                          : 'bg-black/40 border-white/10 text-blue-400 hover:border-blue-400'
                      }`}
                    >
                      {listeningFor === 'up' ? 'PRESS...' : keybinds.up}
                    </button>
                  </div>

                  {/* Down Direction */}
                  <div className="flex justify-between items-center p-3 bg-white/5 rounded-xl border border-white/5 hover:border-white/10 transition-all">
                    <span className="text-xs text-gray-300 font-medium">เดินลง (Down)</span>
                    <button
                      onClick={() => { playClick(); setListeningFor('down'); setControlPreset('Custom'); }}
                      className={`px-3 py-1.5 rounded-lg font-mono text-xs uppercase font-black min-w-[85px] border text-center transition-all ${
                        listeningFor === 'down'
                          ? 'bg-pink-600 border-pink-500 text-white animate-pulse'
                          : 'bg-black/40 border-white/10 text-blue-400 hover:border-blue-400'
                      }`}
                    >
                      {listeningFor === 'down' ? 'PRESS...' : keybinds.down}
                    </button>
                  </div>

                  {/* Left Direction */}
                  <div className="flex justify-between items-center p-3 bg-white/5 rounded-xl border border-white/5 hover:border-white/10 transition-all">
                    <span className="text-xs text-gray-300 font-medium">เดินซ้าย (Left)</span>
                    <button
                      onClick={() => { playClick(); setListeningFor('left'); setControlPreset('Custom'); }}
                      className={`px-3 py-1.5 rounded-lg font-mono text-xs uppercase font-black min-w-[85px] border text-center transition-all ${
                        listeningFor === 'left'
                          ? 'bg-pink-600 border-pink-500 text-white animate-pulse'
                          : 'bg-black/40 border-white/10 text-blue-400 hover:border-blue-400'
                      }`}
                    >
                      {listeningFor === 'left' ? 'PRESS...' : keybinds.left}
                    </button>
                  </div>

                  {/* Right Direction */}
                  <div className="flex justify-between items-center p-3 bg-white/5 rounded-xl border border-white/5 hover:border-white/10 transition-all">
                    <span className="text-xs text-gray-300 font-medium">เดินขวา (Right)</span>
                    <button
                      onClick={() => { playClick(); setListeningFor('right'); setControlPreset('Custom'); }}
                      className={`px-3 py-1.5 rounded-lg font-mono text-xs uppercase font-black min-w-[85px] border text-center transition-all ${
                        listeningFor === 'right'
                          ? 'bg-pink-600 border-pink-500 text-white animate-pulse'
                          : 'bg-black/40 border-white/10 text-blue-400 hover:border-blue-400'
                      }`}
                    >
                      {listeningFor === 'right' ? 'PRESS...' : keybinds.right}
                    </button>
                  </div>

                  {/* Action Attack P */}
                  <div className="flex justify-between items-center p-3 bg-white/5 rounded-xl border border-white/5 hover:border-white/10 transition-all">
                    <span className="text-xs text-gray-300 font-medium">ต่อย / โจมตี</span>
                    <button
                      onClick={() => { playClick(); setListeningFor('attack'); }}
                      className={`px-3 py-1.5 rounded-lg font-mono text-xs uppercase font-black min-w-[85px] border text-center transition-all ${
                        listeningFor === 'attack'
                          ? 'bg-pink-600 border-pink-500 text-white animate-pulse'
                          : 'bg-black/40 border-white/10 text-blue-400 hover:border-blue-400'
                      }`}
                    >
                      {listeningFor === 'attack' ? 'PRESS...' : keybinds.attack}
                    </button>
                  </div>

                  {/* Action Skill O */}
                  <div className="flex justify-between items-center p-3 bg-white/5 rounded-xl border border-white/5 hover:border-white/10 transition-all">
                    <span className="text-xs text-gray-300 font-medium">สกิลระเบิดพลัง</span>
                    <button
                      onClick={() => { playClick(); setListeningFor('skill'); }}
                      className={`px-3 py-1.5 rounded-lg font-mono text-xs uppercase font-black min-w-[85px] border text-center transition-all ${
                        listeningFor === 'skill'
                          ? 'bg-pink-600 border-pink-500 text-white animate-pulse'
                          : 'bg-black/40 border-white/10 text-blue-400 hover:border-blue-400'
                      }`}
                    >
                      {listeningFor === 'skill' ? 'PRESS...' : keybinds.skill}
                    </button>
                  </div>

                </div>
              </div>

              {/* Joystick Switch Option */}
              <div className="flex items-center justify-between p-4 bg-white/5 rounded-xl border border-white/5 mt-1">
                <div className="flex flex-col gap-0.5">
                  <span className="text-xs font-bold text-gray-300">Virtual On-Screen Joystick</span>
                  <span className="text-[10px] text-gray-500">เปิดแผงจอยสติ๊กจำลองบนหน้าจอสำหรับอุปกรณ์สัมผัส</span>
                </div>
                <button
                  onClick={() => {
                    playClick();
                    setIsVirtualJoystickActive(!isVirtualJoystickActive);
                  }}
                  className={`px-4 py-2 rounded-xl text-xs font-black border transition-all ${
                    isVirtualJoystickActive
                      ? 'bg-emerald-600/20 border-emerald-500 text-emerald-400'
                      : 'bg-black/40 border-white/10 text-gray-400 hover:border-blue-400'
                  }`}
                >
                  {isVirtualJoystickActive ? 'ENABLED' : 'DISABLED'}
                </button>
              </div>

            </div>
          )}

          {/* Tab Content 3: Help Instructions */}
          {activeTab === 'help' && (
            <div className="flex flex-col gap-4 text-xs leading-relaxed text-gray-300 font-sans animate-fade-in">
              <div className="space-y-3">
                <h4 className="text-sm font-black text-blue-400 uppercase tracking-wider">วิธีการเล่น (Instructions)</h4>
                <p>
                  ยินดีต้อนรับสู่ <span className="text-blue-300 font-semibold">Void Sentinel</span> อารีน่าฝึกฝนตัวละคร 3 มิติ! บังคับทิศทางของฮีโร่พิกเซล 2D ที่จะคอยหันหน้าเข้าหากล้องตลอดเวลา (Billboard Effect) เดินสำรวจในอารีน่าไร้ขอบเขต 50x50 และทดสอบสกิลของคุณกับเป้าซ้อมฝึกฝน!
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-2">
                <div className="bg-black/40 p-4 rounded-xl border border-white/5 space-y-2">
                  <div className="flex items-center gap-2">
                    <div className="w-6 h-6 rounded bg-pink-500/10 border border-pink-500/30 flex items-center justify-center font-bold text-pink-400 font-mono text-[10px]">P</div>
                    <span className="font-bold text-pink-300 uppercase tracking-wider text-[10px]">ปุ่มต่อย / โจมตี</span>
                  </div>
                  <p className="text-[10px] text-gray-400 leading-normal">
                    กดปุ่ม <span className="text-white font-bold">P</span> (หรือโจมตีที่ตั้งค่า) ฮีโร่จะออกท่าต่อยอย่างรวดเร็ว ปล่อย Hit Box สีชมพูเพื่อทำดาเมจและแรงสะท้อน หากมีเป้าซ้อมในระยะจะเกิดการระเบิดดาเมจพิกเซล!
                  </p>
                </div>

                <div className="bg-black/40 p-4 rounded-xl border border-white/5 space-y-2">
                  <div className="flex items-center gap-2">
                    <div className="w-6 h-6 rounded bg-amber-500/10 border border-amber-500/30 flex items-center justify-center font-bold text-amber-400 font-mono text-[10px]">O</div>
                    <span className="font-bold text-amber-300 uppercase tracking-wider text-[10px]">ปุ่มระเบิดพลัง</span>
                  </div>
                  <p className="text-[10px] text-gray-400 leading-normal">
                    กดปุ่ม <span className="text-white font-bold">O</span> (หรือสกิลที่ตั้งค่า) ฮีโร่จะเต้นปลดปล่อยพลังงาน และแผ่ขยายวงแหวนออร่าสีทองขนาดยักษ์ออกจากรอบตัว ผลักดันและระเบิดสร้างดาเมจมหาศาลแก่เป้าหมายในบริเวณ!
                  </p>
                </div>
              </div>

              <div className="bg-blue-950/15 border border-blue-500/20 p-3.5 rounded-xl text-[10px] text-blue-400/90 leading-normal flex items-start gap-2.5 mt-2 font-mono">
                <span>💡</span>
                <span>
                  <strong>Tip:</strong> การเคลื่อนที่ครบทั้ง 8 ทิศทางจะช่วยให้คุณปรับตำแหน่งเพื่อโจมตีได้แม่นยำขึ้น ทำคะแนนสูงสุดในคอมโบคลิปป่าให้ครบ 100 Combo เพื่อปลดปล่อยศักยภาพสูงสุดของเซนทิเนล!
                </span>
              </div>
            </div>
          )}

        </div>
      </main>

      {/* Footer credits bar */}
      <footer className="w-full text-center py-5 border-t border-white/5 bg-black/50 text-[10px] font-mono text-gray-600 tracking-wider">
        Void Sentinel © 2026 • Powered by Antigravity ThreeJS engine
      </footer>

    </div>
  );
}
