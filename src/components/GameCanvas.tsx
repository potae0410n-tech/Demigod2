import React, { useState, useRef, useEffect } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { PerspectiveCamera } from '@react-three/drei';
import * as THREE from 'three';
import Player from './Player';
import Enemies from './Enemies';
import Items from './Items';
import Environment from './Environment';
import Skills from './Skills';
import { Keybinds, EnemyState, ItemState, ParticleState, DamageFloatState, GameStats, FireballState, WarpPortalState } from '../types';
import { sfx } from '../audio';
import { Html } from '@react-three/drei';

interface GameCanvasProps {
  keybinds: Keybinds;
  controlPreset: 'WASD' | 'Arrows' | 'Custom';
  isVirtualJoystickActive: boolean;
  joystickVector: { x: number; y: number } | null;
  stats: GameStats;
  setStats: React.Dispatch<React.SetStateAction<GameStats>>;
  onBackToMenu: () => void;
  playerState: string;
  setPlayerState: (state: 'idle' | 'walk' | 'attack' | 'dance') => void;
  attackTriggerRef: React.MutableRefObject<(() => void) | null>;
  skillTriggerRef: React.MutableRefObject<(() => void) | null>;
  playerHealth: number;
  setPlayerHealth: React.Dispatch<React.SetStateAction<number>>;
  isGameOver: boolean;
  setIsGameOver: (v: boolean) => void;
  onTriggerEnding: () => void;
}

export default function GameCanvas({
  keybinds,
  controlPreset,
  isVirtualJoystickActive,
  joystickVector,
  stats,
  setStats,
  onBackToMenu,
  playerState,
  setPlayerState,
  attackTriggerRef,
  skillTriggerRef,
  playerHealth,
  setPlayerHealth,
  isGameOver,
  setIsGameOver,
  onTriggerEnding
}: GameCanvasProps) {
  // --- CORE ENEMIES STATE (2 hits mechanic) ---
  const [enemies, setEnemies] = useState<EnemyState[]>([
    {
      id: 1,
      type: 'normal',
      x: -11,
      z: -11,
      dirX: 0,
      dirZ: 1,
      hp: 100,
      maxHp: 100,
      hits: 0,
      name: 'สไลม์วอยด์จอมซน',
      isHit: false,
      hitTimer: 0,
      flashWhite: false,
      flashWhiteTimer: 0,
      flashRed: false,
      flashRedTimer: 0,
      isDisappearing: false,
      disappearTimer: 0,
      knockbackX: 0,
      knockbackZ: 0,
      knockbackTimer: 0,
      speed: 2.0,
      size: 2.2,
      attackCooldown: 1.0 // 1 sec buffer before they start hunting
    },
    {
      id: 2,
      type: 'normal',
      x: 13,
      z: -13,
      dirX: 0,
      dirZ: 1,
      hp: 100,
      maxHp: 100,
      hits: 0,
      name: 'บลูชาร์ดวอยด์',
      isHit: false,
      hitTimer: 0,
      flashWhite: false,
      flashWhiteTimer: 0,
      flashRed: false,
      flashRedTimer: 0,
      isDisappearing: false,
      disappearTimer: 0,
      knockbackX: 0,
      knockbackZ: 0,
      knockbackTimer: 0,
      speed: 2.3,
      size: 2.2,
      attackCooldown: 1.5
    },
    {
      id: 3,
      type: 'normal',
      x: 0,
      z: -16,
      dirX: 0,
      dirZ: 1,
      hp: 100,
      maxHp: 100,
      hits: 0,
      name: 'โกเลมวอยด์สลักหิน',
      isHit: false,
      hitTimer: 0,
      flashWhite: false,
      flashWhiteTimer: 0,
      flashRed: false,
      flashRedTimer: 0,
      isDisappearing: false,
      disappearTimer: 0,
      knockbackX: 0,
      knockbackZ: 0,
      knockbackTimer: 0,
      speed: 1.4,
      size: 2.8,
      attackCooldown: 2.0
    }
  ]);

  // --- COLLECTIBLE ITEMS STATE ---
  const [items, setItems] = useState<ItemState[]>([]);

  // --- VISUAL ELEMENTS STATE ---
  const [particles, setParticles] = useState<ParticleState[]>([]);
  const [damageFloats, setDamageFloats] = useState<DamageFloatState[]>([]);

  // --- NEW BOSS & SPAWNER STATES ---
  const [fireballs, setFireballs] = useState<FireballState[]>([]);
  const [warpPortal, setWarpPortal] = useState<WarpPortalState>({ active: false, x: 0, z: 0 });
  const bossSpawnedRef = useRef(false);
  const nextSpawnTimerRef = useRef(1.5);
  const spawnTimerAccumRef = useRef(0);

  // Refs for high performance physics & tracking inside frame loops
  const playerPosRef = useRef(new THREE.Vector3(0, 0, 0));
  const playerDirRef = useRef(new THREE.Vector3(0, 0, 1)); // Facing south by default
  const potionTimerRef = useRef(0);

  // Hitbox & Ring Skill triggers
  const [isHitboxActive, setIsHitboxActive] = useState(false);
  const [isRingActive, setIsRingActive] = useState(false);
  const [ringRadius, setRingRadius] = useState(0);

  // Set of enemy IDs already hit in current expanding skill ring cast
  const ringHitSetRef = useRef<Set<number>>(new Set());

  // Combo decay tracking
  useEffect(() => {
    const timer = setInterval(() => {
      setStats(prev => {
        if (prev.combo > 0) {
          return { ...prev, combo: Math.max(0, prev.combo - 1) };
        }
        return prev;
      });
    }, 3200); // Decays combo every 3.2 seconds if no hits registered
    return () => clearInterval(timer);
  }, [setStats]);

  // --- SPAWN PARTICLES UTILITY ---
  const spawnParticles = (x: number, y: number, z: number, color: string, count = 10) => {
    const newParticles: ParticleState[] = [];
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = Math.random() * 5 + 2;
      newParticles.push({
        id: Math.random() + i,
        x,
        y,
        z,
        vx: Math.cos(angle) * speed * (Math.random() * 0.8 + 0.4),
        vy: Math.random() * 6 + 3, // Initial upward burst
        vz: Math.sin(angle) * speed * (Math.random() * 0.8 + 0.4),
        color,
        size: Math.random() * 0.16 + 0.1,
        life: Math.random() * 0.6 + 0.4, // Max life in seconds
        maxLife: 1.0
      });
    }
    setParticles(prev => [...prev, ...newParticles]);
  };

  // --- SPAWN DAMAGE FLOATING LABELS ---
  const spawnDamageFloat = (x: number, y: number, z: number, text: string, color: string) => {
    setDamageFloats(prev => [
      ...prev,
      {
        id: Math.random(),
        x: x + (Math.random() * 1.2 - 0.6),
        y: y + 1.2,
        z: z + (Math.random() * 1.2 - 0.6),
        text,
        color,
        life: 1.0 // 1.0 second life duration
      }
    ]);
  };

  // --- ATTACK TRIGGER (P KEY) ---
  const triggerAttack = () => {
    if (isGameOver) return;
    setIsHitboxActive(true);
    sfx.playSlash();

    // Check collision in front sector (Hitbox center offset)
    const attackRange = 2.6;
    const hitboxCenter = playerPosRef.current.clone().add(playerDirRef.current.clone().multiplyScalar(1.4));

    setTimeout(() => setIsHitboxActive(false), 200); // Hitbox stays visible for 200ms

    setEnemies(prev => 
      prev.map(enemy => {
        if (enemy.isDisappearing) return enemy;

        const enemyPos = new THREE.Vector3(enemy.x, 0, enemy.z);
        const dist = hitboxCenter.distanceTo(enemyPos);

        if (dist <= attackRange) {
          sfx.playHit();

          const isBoss = enemy.type === 'boss';
          const maxBossHits = 6;
          const nextHits = enemy.hits + 1;
          const isCrit = isBoss ? (nextHits === maxBossHits || Math.random() > 0.65) : (nextHits === 2 || Math.random() > 0.65);
          const damageValue = isCrit ? Math.floor(Math.random() * 40 + 95) : Math.floor(Math.random() * 25 + 55);

          // Particles & Floating texts
          spawnParticles(enemy.x, isBoss ? 2.2 : 1.0, enemy.z, isBoss ? '#eab308' : '#ec4899', 10);

          // Stats reporting
          setStats(s => {
            const nextCombo = s.combo + 1;
            return {
              ...s,
              damageDealt: s.damageDealt + damageValue,
              combo: nextCombo,
              maxCombo: Math.max(s.maxCombo, nextCombo)
            };
          });

          if (isBoss) {
            if (nextHits < maxBossHits) {
              // Boss takes hit but doesn't get defeated. Pushes slightly.
              const knockbackPower = 6.0;
              const knockbackX = -enemy.dirX * knockbackPower;
              const knockbackZ = -enemy.dirZ * knockbackPower;

              spawnDamageFloat(enemy.x, 2.2, enemy.z, `BOSS HIT! -${damageValue} (${nextHits}/${maxBossHits})`, '#f59e0b');

              return {
                ...enemy,
                hits: nextHits,
                isHit: true,
                hitTimer: 0.25,
                knockbackX,
                knockbackZ,
                knockbackTimer: 0.25
              };
            } else {
              // Boss DEFEATED! Spawn portal
              spawnParticles(enemy.x, 2.4, enemy.z, '#a855f7', 35);
              spawnDamageFloat(enemy.x, 2.6, enemy.z, 'BOSS SLAIN!', '#c084fc');
              setStats(s => ({ ...s, kills: s.kills + 1 }));

              // Play epic portal spawn beep chime
              sfx.playBeep(261.63, 0.15, 'sine', 0.1); // C4
              setTimeout(() => sfx.playBeep(329.63, 0.15, 'sine', 0.1), 100); // E4
              setTimeout(() => sfx.playBeep(392.00, 0.15, 'sine', 0.1), 200); // G4
              setTimeout(() => sfx.playBeep(523.25, 0.40, 'sine', 0.2), 300); // C5

              // Set portal active at boss death location!
              setWarpPortal({ active: true, x: enemy.x, z: enemy.z });

              return {
                ...enemy,
                hits: maxBossHits,
                isHit: true,
                hitTimer: 1.0,
                flashWhite: true,
                flashWhiteTimer: 1.0,
                isDisappearing: true,
                disappearTimer: 1.0,
                knockbackX: 0,
                knockbackZ: 0,
                knockbackTimer: 1.0
              };
            }
          } else {
            // Normal enemy branch
            if (nextHits === 1) {
              // "ครั้งแรกให้กระเด็นไปข้างหลังทิศทางที่เดินมา" (Knock back backwards from facing vector)
              // We push them backwards along their movement vector (opposite of dirX/dirZ)
              const knockbackPower = 15.0; // Knockback speed units/sec
              const knockbackX = -enemy.dirX * knockbackPower;
              const knockbackZ = -enemy.dirZ * knockbackPower;

              spawnDamageFloat(enemy.x, 1.2, enemy.z, `KNOCKBACK! -${damageValue}`, '#f59e0b');

              return {
                ...enemy,
                hits: 1,
                isHit: true,
                hitTimer: 0.35,
                knockbackX,
                knockbackZ,
                knockbackTimer: 0.35 // knockback stays active for 350ms
              };
            } else {
              // "ครั้งสองให้กระเด็นออกจากฉากไป หรือ กระพริบสีขาวรัวๆ แล้วหายไป" (Second hit: fly away + flash white + fade out)
              spawnParticles(enemy.x, 1.3, enemy.z, '#ff007f', 24); // giant neon explosion
              spawnDamageFloat(enemy.x, 1.6, enemy.z, 'DEFEATED!', '#ec4899');
              setStats(s => ({ ...s, kills: s.kills + 1 }));

              // Launch them high into the sky & away
              const flyPower = 20.0;
              const knockbackX = -enemy.dirX * flyPower;
              const knockbackZ = -enemy.dirZ * flyPower;

              return {
                ...enemy,
                hits: 2,
                isHit: true,
                hitTimer: 1.0,
                flashWhite: true,
                flashWhiteTimer: 1.0,
                isDisappearing: true,
                disappearTimer: 1.0, // disappear animation duration (1.0 second)
                knockbackX,
                knockbackZ,
                knockbackTimer: 1.0
              };
            }
          }
        }
        return enemy;
      })
    );
  };

  // --- SKILL TRIGGER (O KEY) ---
  const triggerSkill = () => {
    if (isGameOver) return;
    setIsRingActive(true);
    setRingRadius(0);
    ringHitSetRef.current.clear();
    sfx.playSkill();
  };

  // Bind trigger refs so HUD buttons can call these actions directly
  useEffect(() => {
    attackTriggerRef.current = triggerAttack;
    skillTriggerRef.current = triggerSkill;
    return () => {
      attackTriggerRef.current = null;
      skillTriggerRef.current = null;
    };
  }, [enemies, isGameOver]);

  // --- SCENE CONTROLLER (Renders frame updates inside R3F) ---
  function SceneController() {
    useFrame((state, delta) => {
      // 1. Smooth Camera follow positioning
      const targetCamPos = new THREE.Vector3(
        playerPosRef.current.x,
        playerPosRef.current.y + 7.5,
        playerPosRef.current.z + 10.5
      );
      state.camera.position.lerp(targetCamPos, 0.08); // Follow lag rate
      state.camera.lookAt(playerPosRef.current.x, playerPosRef.current.y + 0.5, playerPosRef.current.z);

      // 2. Expand Ring Skill O
      if (isRingActive) {
        const nextRadius = ringRadius + delta * 9.5; // Expands outward rapidly
        if (nextRadius > 6.5) {
          setIsRingActive(false);
          setRingRadius(0);
        } else {
          setRingRadius(nextRadius);

          // Ring hit detection checks
          setEnemies(prev => 
            prev.map(enemy => {
              if (enemy.isDisappearing || ringHitSetRef.current.has(enemy.id)) return enemy;

              const enemyPos = new THREE.Vector3(enemy.x, 0, enemy.z);
              const dist = playerPosRef.current.distanceTo(enemyPos);

              // Check if ring boundary reaches the enemy
              if (dist <= nextRadius && dist >= nextRadius - 1.0) {
                ringHitSetRef.current.add(enemy.id);
                sfx.playHit();

                const isBoss = enemy.type === 'boss';
                const maxBossHits = 6;
                const nextHits = enemy.hits + 1;
                const damageValue = Math.floor(Math.random() * 80 + 160); // Heavy skill burst

                // Stats reporting
                setStats(s => {
                  const nextCombo = s.combo + 1;
                  return {
                    ...s,
                    damageDealt: s.damageDealt + damageValue,
                    combo: nextCombo,
                    maxCombo: Math.max(s.maxCombo, nextCombo)
                  };
                });

                if (isBoss) {
                  if (nextHits < maxBossHits) {
                    // Boss takes hit, pushed slightly
                    const pushDir = enemyPos.clone().sub(playerPosRef.current).setY(0).normalize();
                    const knockPower = 8.0;
                    const knockbackX = pushDir.x * knockPower;
                    const knockbackZ = pushDir.z * knockPower;

                    spawnParticles(enemy.x, 2.2, enemy.z, '#eab308', 16);
                    spawnDamageFloat(enemy.x, 2.2, enemy.z, `BURST! -${damageValue} (${nextHits}/${maxBossHits})`, '#eab308');

                    return {
                      ...enemy,
                      hits: nextHits,
                      isHit: true,
                      hitTimer: 0.4,
                      knockbackX,
                      knockbackZ,
                      knockbackTimer: 0.4
                    };
                  } else {
                    // Boss DEFEATED via Ring Skill!
                    spawnParticles(enemy.x, 2.4, enemy.z, '#a855f7', 35);
                    spawnDamageFloat(enemy.x, 2.6, enemy.z, 'BOSS SLAIN!', '#c084fc');
                    setStats(s => ({ ...s, kills: s.kills + 1 }));

                    // Play epic portal spawn beep chime
                    sfx.playBeep(261.63, 0.15, 'sine', 0.1); // C4
                    setTimeout(() => sfx.playBeep(329.63, 0.15, 'sine', 0.1), 100); // E4
                    setTimeout(() => sfx.playBeep(392.00, 0.15, 'sine', 0.1), 200); // G4
                    setTimeout(() => sfx.playBeep(523.25, 0.40, 'sine', 0.2), 300); // C5

                    // Set portal active
                    setWarpPortal({ active: true, x: enemy.x, z: enemy.z });

                    return {
                      ...enemy,
                      hits: maxBossHits,
                      isHit: true,
                      hitTimer: 1.0,
                      flashWhite: true,
                      flashWhiteTimer: 1.0,
                      isDisappearing: true,
                      disappearTimer: 1.0,
                      knockbackX: 0,
                      knockbackZ: 0,
                      knockbackTimer: 1.0
                    };
                  }
                } else {
                  // Normal enemy branch
                  if (nextHits === 1) {
                    // Knockback away from center of the player blast!
                    const pushDir = enemyPos.clone().sub(playerPosRef.current).setY(0).normalize();
                    const knockPower = 18.0;
                    const knockbackX = pushDir.x * knockPower;
                    const knockbackZ = pushDir.z * knockPower;

                    spawnParticles(enemy.x, 1.0, enemy.z, '#eab308', 16);
                    spawnDamageFloat(enemy.x, 1.2, enemy.z, `BURST! -${damageValue}`, '#eab308');

                    return {
                      ...enemy,
                      hits: 1,
                      isHit: true,
                      hitTimer: 0.4,
                      knockbackX,
                      knockbackZ,
                      knockbackTimer: 0.4
                    };
                  } else {
                    // Defeated! (disappears and flies away)
                    spawnParticles(enemy.x, 1.3, enemy.z, '#ff007f', 24);
                    spawnDamageFloat(enemy.x, 1.5, enemy.z, 'CRUSHED!', '#f43f5e');
                    setStats(s => ({ ...s, kills: s.kills + 1 }));

                    const pushDir = enemyPos.clone().sub(playerPosRef.current).setY(0).normalize();
                    const flyPower = 24.0;
                    const knockbackX = pushDir.x * flyPower;
                    const knockbackZ = pushDir.z * flyPower;

                    return {
                      ...enemy,
                      hits: 2,
                      isHit: true,
                      hitTimer: 1.0,
                      flashWhite: true,
                      flashWhiteTimer: 1.0,
                      isDisappearing: true,
                      disappearTimer: 1.0,
                      knockbackX,
                      knockbackZ,
                      knockbackTimer: 1.0
                    };
                  }
                }
              }
              return enemy;
            })
          );
        }
      }

      // 2A. Enemy Spawner (every 1-3 seconds)
      if (!isGameOver) {
        spawnTimerAccumRef.current += delta;
        if (spawnTimerAccumRef.current >= nextSpawnTimerRef.current) {
          spawnTimerAccumRef.current = 0;
          nextSpawnTimerRef.current = 1.0 + Math.random() * 2.0; // 1-3 seconds randomized ticker
          
          setEnemies(prev => {
            // Cap max enemies on screen to 12 to ensure 60fps performance
            const activeCount = prev.filter(e => !e.isDisappearing).length;
            if (activeCount >= 12) return prev;

            const angle = Math.random() * Math.PI * 2;
            const spawnRadius = 22.0;
            const nextId = Math.random() + Date.now();
            const enemyNames = ['สไลม์วอยด์จอมซน', 'บลูชาร์ดวอยด์', 'วอยด์ชาแมน', 'วอยด์สไปเดอร์', 'โกเลมวอยด์สลักหิน'];
            const randomName = enemyNames[Math.floor(Math.random() * enemyNames.length)];

            const newEnemy: EnemyState = {
              id: nextId,
              type: 'normal',
              x: Math.cos(angle) * spawnRadius,
              z: Math.sin(angle) * spawnRadius,
              dirX: -Math.cos(angle),
              dirZ: -Math.sin(angle),
              hp: 100,
              maxHp: 100,
              hits: 0,
              name: randomName,
              isHit: false,
              hitTimer: 0,
              flashWhite: false,
              flashWhiteTimer: 0,
              flashRed: false,
              flashRedTimer: 0,
              isDisappearing: false,
              disappearTimer: 0,
              knockbackX: 0,
              knockbackZ: 0,
              knockbackTimer: 0,
              speed: 1.5 + Math.random() * 1.2,
              size: 2.2,
              attackCooldown: 1.0
            };
            return [...prev, newEnemy];
          });
        }
      }

      // 2B. Boss Spawning (once stats.kills >= 10)
      if (stats.kills >= 10 && !bossSpawnedRef.current && !isGameOver) {
        bossSpawnedRef.current = true;
        const nextId = Math.random() + Date.now();
        const bossEnemy: EnemyState = {
          id: nextId,
          type: 'boss',
          x: playerPosRef.current.x,
          z: playerPosRef.current.z - 8.0, // spawn in front of player
          dirX: 0,
          dirZ: 1,
          hp: 500,
          maxHp: 500,
          hits: 0,
          name: 'ราชันแห่งความมืด วอยด์ลอร์ด',
          isHit: false,
          hitTimer: 0,
          flashWhite: false,
          flashWhiteTimer: 0,
          flashRed: false,
          flashRedTimer: 0,
          isDisappearing: false,
          disappearTimer: 0,
          knockbackX: 0,
          knockbackZ: 0,
          knockbackTimer: 0,
          speed: 2.8,
          size: 4.8,
          attackCooldown: 1.5,
          bossPattern: 'still',
          bossTimer: 2.0,
          bossTargetX: playerPosRef.current.x,
          bossTargetZ: playerPosRef.current.z - 8.0
        };
        setEnemies(prev => [...prev, bossEnemy]);
        spawnParticles(playerPosRef.current.x, 3.0, playerPosRef.current.z - 8.0, '#a855f7', 30);
        spawnDamageFloat(playerPosRef.current.x, 3.5, playerPosRef.current.z - 8.0, 'THE VOID LORD SPAWNS!', '#c084fc');
        
        // play epic alarm beep sequence
        sfx.playBeep(220, 0.25, 'sawtooth', 0.2);
        setTimeout(() => sfx.playBeep(220, 0.25, 'sawtooth', 0.2), 200);
        setTimeout(() => sfx.playBeep(330, 0.5, 'sawtooth', 0.3), 400);
      }

      // 2C. Update Fireballs trajectory & player damage logic
      setFireballs(prev => {
        const nextFireballs: FireballState[] = [];
        for (const fb of prev) {
          const nextProgress = fb.progress + delta / fb.totalTime;
          if (nextProgress >= 1.0) {
            // Landing explosion!
            spawnParticles(fb.targetX, 0.1, fb.targetZ, '#f97316', 15);
            sfx.playBeep(95, 0.25, 'sawtooth', 0.2); // Explosion boom!
            
            // Player damage collision check
            const dx = playerPosRef.current.x - fb.targetX;
            const dz = playerPosRef.current.z - fb.targetZ;
            const dist = Math.sqrt(dx * dx + dz * dz);
            
            if (dist < 1.6 && !isGameOver) {
              setPlayerHealth(hp => {
                const nextHp = Math.max(0, hp - 1);
                if (nextHp === 0) {
                  setIsGameOver(true);
                  sfx.playBeep(90, 0.65, 'sawtooth', 0.25);
                } else {
                  sfx.playBeep(140, 0.16, 'sawtooth', 0.12);
                }
                return nextHp;
              });
              spawnParticles(playerPosRef.current.x, 0.8, playerPosRef.current.z, '#ef4444', 12);
              spawnDamageFloat(playerPosRef.current.x, 0.8, playerPosRef.current.z, 'BOOM! -1 HP', '#ef4444');
            } else {
              spawnDamageFloat(fb.targetX, 0.2, fb.targetZ, 'BOOM!', '#ea580c');
            }
          } else {
            const x = fb.startX + (fb.targetX - fb.startX) * nextProgress;
            const z = fb.startZ + (fb.targetZ - fb.startZ) * nextProgress;
            const y = 2.4 * (1 - nextProgress) + Math.sin(nextProgress * Math.PI) * 7.5; // arc
            nextFireballs.push({
              ...fb,
              progress: nextProgress,
              x,
              y,
              z
            });
          }
        }
        return nextFireballs;
      });

      // 2D. Warp Portal Touch Detection
      if (warpPortal.active) {
        const dx = playerPosRef.current.x - warpPortal.x;
        const dz = playerPosRef.current.z - warpPortal.z;
        const dist = Math.sqrt(dx * dx + dz * dz);
        if (dist < 1.4 && !isGameOver) {
          // Disable first to prevent multi-firing
          setWarpPortal(p => ({ ...p, active: false }));
          onTriggerEnding();
        }
      }

      // 3. Potion Spawning Ticker (Every 12 seconds)
      potionTimerRef.current += delta;
      if (potionTimerRef.current >= 12 && !isGameOver) {
        potionTimerRef.current = 0;
        setItems(prev => {
          // Max 4 potions active on map to avoid cluttering
          const activeCount = prev.filter(p => !p.collected).length;
          if (activeCount >= 4) return prev;

          const newPotion: ItemState = {
            id: Math.random(),
            x: (Math.random() * 32) - 16,
            z: (Math.random() * 32) - 16,
            y: 12.0, // spawn up in sky
            isFalling: true,
            fallSpeed: 8 + Math.random() * 4,
            hoverOffset: Math.random() * 10,
            collected: false
          };

          // Spark particle alert
          spawnParticles(newPotion.x, 10, newPotion.z, '#38bdf8', 4);
          return [...prev, newPotion];
        });
      }

      // 4. Update Potions Trajectory & Gravity physics
      setItems(prev => 
        prev.map(p => {
          if (p.collected) return p;

          let nextY = p.y;
          let falling = p.isFalling;
          if (falling) {
            nextY -= p.fallSpeed * delta;
            if (nextY <= 0.5) {
              nextY = 0.5;
              falling = false;
              // Bounce particles and sound on landing
              spawnParticles(p.x, 0.1, p.z, '#38bdf8', 6);
              sfx.playBeep(240, 0.05, 'sine', 0.01);
            }
          }
          return {
            ...p,
            y: nextY,
            isFalling: falling
          };
        })
      );

      // 5. Potion Collision pickup detection
      setItems(prev => 
        prev.map(p => {
          if (p.collected || p.isFalling) return p;

          const dx = playerPosRef.current.x - p.x;
          const dz = playerPosRef.current.z - p.z;
          const dist = Math.sqrt(dx * dx + dz * dz);

          if (dist < 1.25 && playerHealth < 5 && !isGameOver) {
            // Ascending recovery chord chime!
            sfx.playBeep(523.25, 0.08, 'sine', 0.08); // C5
            setTimeout(() => {
              sfx.playBeep(659.25, 0.12, 'sine', 0.08); // E5
            }, 70);

            // Heal FX
            spawnParticles(p.x, 0.8, p.z, '#10b981', 15);
            spawnDamageFloat(p.x, 0.8, p.z, '+1 LIFE', '#10b981');

            // Add life
            setPlayerHealth(h => Math.min(5, h + 1));

            return { ...p, collected: true };
          }
          return p;
        })
      );

      // 6. Update enemies hunt AI, boundaries, and attack behaviors
      if (!isGameOver) {
        setEnemies(prev => 
          prev.map(enemy => {
            let nextHitTimer = enemy.hitTimer > 0 ? enemy.hitTimer - delta : 0;
            let nextFlashWhiteTimer = enemy.flashWhiteTimer > 0 ? enemy.flashWhiteTimer - delta : 0;
            let nextFlashRedTimer = enemy.flashRedTimer > 0 ? enemy.flashRedTimer - delta : 0;
            let nextKnockbackTimer = enemy.knockbackTimer > 0 ? enemy.knockbackTimer - delta : 0;
            let nextAttackCooldown = enemy.attackCooldown > 0 ? enemy.attackCooldown - delta : 0;
            let nextDisappearTimer = enemy.disappearTimer > 0 ? enemy.disappearTimer - delta : 0;

            let isDisappearing = enemy.isDisappearing;
            if (isDisappearing && nextDisappearTimer <= 0) {
              if (enemy.type === 'boss') {
                // Offscreen dummy to prevent boss from respawning
                return {
                  ...enemy,
                  x: 9999,
                  z: 9999,
                  isDisappearing: true,
                  disappearTimer: 0.1
                };
              }

              // Time to respawn from the edges!
              const angle = Math.random() * Math.PI * 2;
              const respawnRadius = 22.0;
              return {
                ...enemy,
                x: Math.cos(angle) * respawnRadius,
                z: Math.sin(angle) * respawnRadius,
                hits: 0,
                hp: enemy.maxHp,
                isHit: false,
                hitTimer: 0,
                flashWhite: false,
                flashWhiteTimer: 0,
                flashRed: false,
                flashRedTimer: 0,
                isDisappearing: false,
                disappearTimer: 0,
                knockbackX: 0,
                knockbackZ: 0,
                knockbackTimer: 0,
                attackCooldown: 1.5 // buffer time
              };
            }

            if (isDisappearing) {
              // Flies away and upwards
              let flyUpX = enemy.knockbackX * delta;
              let flyUpZ = enemy.knockbackZ * delta;
              return {
                ...enemy,
                x: enemy.x + flyUpX,
                z: enemy.z + flyUpZ,
                hitTimer: nextHitTimer,
                flashWhiteTimer: nextFlashWhiteTimer,
                flashRedTimer: nextFlashRedTimer,
                knockbackTimer: nextKnockbackTimer,
                attackCooldown: nextAttackCooldown,
                disappearTimer: nextDisappearTimer
              };
            }

            // Path find to player
            const dx = playerPosRef.current.x - enemy.x;
            const dz = playerPosRef.current.z - enemy.z;
            const dist = Math.sqrt(dx * dx + dz * dz);

            let walkDirX = enemy.dirX;
            let walkDirZ = enemy.dirZ;

            if (dist > 0.01) {
              walkDirX = dx / dist;
              walkDirZ = dz / dist;
            }

            // Boss state machine & warning patterns
            let nextPattern = enemy.bossPattern || 'still';
            let nextTimer = (enemy.bossTimer || 0) - delta;
            let nextTargetX = enemy.bossTargetX ?? enemy.x;
            let nextTargetZ = enemy.bossTargetZ ?? enemy.z;

            if (enemy.type === 'boss') {
              if (nextTimer <= 0) {
                if (nextPattern === 'still') {
                  nextPattern = 'rush';
                  nextTimer = 1.0 + Math.random() * 0.8;
                  const pPos = playerPosRef.current;
                  const isFar = Math.random() > 0.5;
                  if (isFar) {
                    const angle = Math.random() * Math.PI * 2;
                    const radius = 14.0 + Math.random() * 6.0;
                    nextTargetX = Math.cos(angle) * radius;
                    nextTargetZ = Math.sin(angle) * radius;
                  } else {
                    const angle = Math.random() * Math.PI * 2;
                    const radius = 3.5 + Math.random() * 2.0;
                    nextTargetX = pPos.x + Math.cos(angle) * radius;
                    nextTargetZ = pPos.z + Math.sin(angle) * radius;
                  }
                  nextTargetX = Math.max(-22, Math.min(22, nextTargetX));
                  nextTargetZ = Math.max(-22, Math.min(22, nextTargetZ));
                } else if (nextPattern === 'rush') {
                  nextPattern = 'warn';
                  nextTimer = 1.4;
                  sfx.playBeep(220, 0.35, 'sawtooth', 0.12);
                } else if (nextPattern === 'warn') {
                  nextPattern = 'throw';
                  nextTimer = 0.8;

                  // Spawn 4-6 fireballs
                  const fbCount = 4 + Math.floor(Math.random() * 3);
                  const newFbs: FireballState[] = [];
                  for (let i = 0; i < fbCount; i++) {
                    const pPos = playerPosRef.current;
                    const angle = Math.random() * Math.PI * 2;
                    const scatter = Math.random() * 6.5;
                    const targetX = pPos.x + Math.cos(angle) * scatter;
                    const targetZ = pPos.z + Math.sin(angle) * scatter;
                    newFbs.push({
                      id: Math.random() + i + Date.now(),
                      startX: enemy.x,
                      startZ: enemy.z,
                      targetX,
                      targetZ,
                      x: enemy.x,
                      y: 2.4,
                      z: enemy.z,
                      progress: 0,
                      totalTime: 2.2 + Math.random() * 0.8
                    });
                  }
                  setFireballs(f => [...f, ...newFbs]);
                  sfx.playBeep(440, 0.2, 'triangle', 0.1);
                } else if (nextPattern === 'throw') {
                  nextPattern = 'still';
                  nextTimer = 1.5 + Math.random() * 1.0;
                }
              }
            }

            let nextX = enemy.x;
            let nextZ = enemy.z;

            // Move or fly back
            if (nextKnockbackTimer > 0) {
              nextX += enemy.knockbackX * delta;
              nextZ += enemy.knockbackZ * delta;
            } else {
              if (enemy.type === 'boss') {
                if (nextPattern === 'rush') {
                  const rdx = nextTargetX - enemy.x;
                  const rdz = nextTargetZ - enemy.z;
                  const rdist = Math.sqrt(rdx * rdx + rdz * rdz);
                  if (rdist > 0.1) {
                    walkDirX = rdx / rdist;
                    walkDirZ = rdz / rdist;
                    const rushSpeed = enemy.speed * 1.8;
                    nextX += walkDirX * rushSpeed * delta;
                    nextZ += walkDirZ * rushSpeed * delta;
                  }
                } else {
                  // Gentle facing follow
                  if (dist > 0.01) {
                    walkDirX = dx / dist;
                    walkDirZ = dz / dist;
                  }
                }
              } else {
                // Normal enemy walks towards player if not already in attacking range
                if (dist > 1.25) {
                  nextX += walkDirX * enemy.speed * delta;
                  nextZ += walkDirZ * enemy.speed * delta;
                }
              }
            }

            // Bound clamps
            nextX = Math.max(-23.5, Math.min(23.5, nextX));
            nextZ = Math.max(-23.5, Math.min(23.5, nextZ));

            // Enemy attack sequence
            let flashRed = enemy.flashRed;
            const attackRange = enemy.type === 'boss' ? 1.8 : 1.4;
            if (dist <= attackRange && nextAttackCooldown <= 0 && nextKnockbackTimer <= 0) {
              flashRed = true;
              nextFlashRedTimer = 0.45; // Flash red for 450ms
              nextAttackCooldown = enemy.type === 'boss' ? 1.0 : (1.7 + Math.random() * 0.8);

              // Damage Player
              setPlayerHealth(hp => {
                const nextHp = Math.max(0, hp - 1);
                if (nextHp === 0) {
                  setIsGameOver(true);
                  sfx.playBeep(90, 0.65, 'sawtooth', 0.25); // Heavy low flatline buzzer!
                } else {
                  sfx.playBeep(140, 0.16, 'sawtooth', 0.12); // Player hurt buzzer
                }
                return nextHp;
              });

              sfx.playHit();
              spawnParticles(playerPosRef.current.x, 0.8, playerPosRef.current.z, '#ef4444', 12);
              spawnDamageFloat(playerPosRef.current.x, 0.8, playerPosRef.current.z, 'OUCH! -1 HP', '#ef4444');
            }

            if (flashRed && nextFlashRedTimer <= 0) {
              flashRed = false;
            }

            return {
              ...enemy,
              x: nextX,
              z: nextZ,
              dirX: walkDirX,
              dirZ: walkDirZ,
              hitTimer: nextHitTimer,
              isHit: nextHitTimer > 0,
              flashWhiteTimer: nextFlashWhiteTimer,
              flashWhite: nextFlashWhiteTimer > 0,
              flashRed,
              flashRedTimer: nextFlashRedTimer,
              knockbackTimer: nextKnockbackTimer,
              attackCooldown: nextAttackCooldown,
              disappearTimer: nextDisappearTimer,
              bossPattern: nextPattern,
              bossTimer: nextTimer,
              bossTargetX: nextTargetX,
              bossTargetZ: nextTargetZ
            };
          })
        );
      }

      // 7. Update Particle physics simulations
      setParticles(prev => 
        prev
          .map(p => {
            const nextY = p.y + p.vy * delta;
            const nextVy = p.vy - 9.8 * delta;
            return {
              ...p,
              x: p.x + p.vx * delta,
              y: nextY > 0.05 ? nextY : 0.05, // Bounce or stay on floor
              z: p.z + p.vz * delta,
              vy: nextY > 0.05 ? nextVy : 0, // Stop vertical velocity if hits floor
              life: p.life - delta
            };
          })
          .filter(p => p.life > 0)
      );

      // 8. Update Floating damage text labels decay
      setDamageFloats(prev => 
        prev
          .map(df => ({
            ...df,
            y: df.y + delta * 1.5, // float upward
            life: df.life - delta
          }))
          .filter(df => df.life > 0)
      );
    });

    return null;
  }

  return (
    <div className="w-full h-full absolute inset-0 bg-slate-950">
      
      {/* 3D RENDER CANVAS */}
      <Canvas shadows={true}>
        {/* Lights */}
        <ambientLight intensity={0.45} />
        
        {/* Neon glowing center point light for mystical Void atmosphere */}
        <pointLight position={[0, 4, 0]} intensity={1.5} color="#8b5cf6" distance={20} />
        <pointLight position={[playerPosRef.current.x, 2, playerPosRef.current.z]} intensity={1.2} color="#3b82f6" distance={10} />

        {/* Dynamic Shadow casting key light */}
        <directionalLight 
          position={[10, 20, 10]} 
          intensity={1.0} 
          castShadow={true}
          shadow-mapSize-width={2048}
          shadow-mapSize-height={2048}
        />

        {/* Perspective Camera */}
        <PerspectiveCamera makeDefault={true} fov={50} position={[0, 10, 15]} />

        {/* Scene controller to manage frame updates */}
        <SceneController />

        {/* Ground & obstacles */}
        <Environment />

        {/* Dynamic hunting enemies instead of static dummies */}
        <Enemies enemies={enemies} />

        {/* Spawning, falling, and collecting items */}
        <Items items={items} />

        {/* 2D Billboard player character */}
        <Player
          keybinds={keybinds}
          playerPos={playerPosRef.current}
          playerDir={playerDirRef.current}
          playerState={playerState}
          setPlayerState={setPlayerState}
          onAttack={triggerAttack}
          onSkill={triggerSkill}
          controlPreset={controlPreset}
          joystickVector={joystickVector}
          onPositionUpdate={(pos) => {
            playerPosRef.current.copy(pos);
          }}
        />

        {/* Glowing attack hitbox and gold ring skills effects */}
        <Skills
          playerPos={playerPosRef.current}
          playerDir={playerDirRef.current}
          isHitboxActive={isHitboxActive}
          isRingActive={isRingActive}
          ringRadius={ringRadius}
        />

        {/* Render 3D Falling Fireballs with ground danger decals */}
        {fireballs.map(fb => (
          <group key={fb.id}>
            {/* Glowing fireball sphere in the air */}
            <mesh position={[fb.x, fb.y, fb.z]} castShadow={true}>
              <sphereGeometry args={[0.55, 16, 16]} />
              <meshStandardMaterial 
                color="#f97316" 
                emissive="#ea580c" 
                emissiveIntensity={3.0} 
              />
            </mesh>

            {/* Target Ground Decal warning ring */}
            {fb.y > 0.2 && (
              <mesh position={[fb.targetX, 0.03, fb.targetZ]} rotation={[-Math.PI / 2, 0, 0]}>
                <ringGeometry args={[0, 1.3, 32]} />
                <meshBasicMaterial 
                  color="#ef4444" 
                  transparent={true} 
                  opacity={0.35 + 0.3 * Math.sin(Date.now() / 80)} 
                />
              </mesh>
            )}
          </group>
        ))}

        {/* Render Golden/Purple Vortex Warp Portal on the floor */}
        {warpPortal.active && (
          <group position={[warpPortal.x, 0.1, warpPortal.z]}>
            {/* Swirling floor ring */}
            <mesh rotation={[-Math.PI / 2, 0, 0]}>
              <ringGeometry args={[0, 1.8, 32]} />
              <meshBasicMaterial color="#a855f7" transparent={true} opacity={0.6} />
            </mesh>
            
            {/* Vertical rotating portal hoops */}
            <mesh rotation={[0, (Date.now() / 500) % (Math.PI * 2), 0]} position={[0, 1.2, 0]}>
              <torusGeometry args={[1.4, 0.12, 16, 100]} />
              <meshStandardMaterial color="#c084fc" emissive="#a855f7" emissiveIntensity={2.5} />
            </mesh>

            <mesh rotation={[0, -(Date.now() / 300) % (Math.PI * 2), 0]} position={[0, 1.2, 0]}>
              <torusGeometry args={[1.0, 0.08, 16, 100]} />
              <meshStandardMaterial color="#e9d5ff" emissive="#d8b4fe" emissiveIntensity={2.0} />
            </mesh>

            {/* Float helper badge */}
            <Html position={[0, 2.8, 0]} center={true} distanceFactor={12}>
              <div className="bg-purple-950/95 text-purple-200 border border-purple-500/50 px-3 py-1 text-[10px] font-black rounded-full shadow-2xl tracking-wider whitespace-nowrap animate-pulse flex items-center gap-1.5 font-sans">
                <span className="text-sm">🌀</span>
                <span>ประตูมิติ WARP PORTAL (WALK IN!)</span>
              </div>
            </Html>
          </group>
        )}

        {/* Render 3D Floating physics particles */}
        {particles.map(p => (
          <mesh key={p.id} position={[p.x, p.y, p.z]}>
            <sphereGeometry args={[p.size, 8, 8]} />
            <meshBasicMaterial color={p.color} transparent={true} opacity={p.life / p.maxLife} />
          </mesh>
        ))}

        {/* Render 3D Floating HTML damage labels */}
        {damageFloats.map(df => (
          <Html key={df.id} position={[df.x, df.y, df.z]} center={true} distanceFactor={12}>
            <div 
              className="font-mono font-black text-xs px-2 py-0.5 rounded pointer-events-none select-none tracking-wider whitespace-nowrap"
              style={{
                color: df.color,
                opacity: df.life,
                transform: `scale(${1 + (1 - df.life) * 0.3})`,
                textShadow: '0 0 5px rgba(0,0,0,0.8), 1px 1px 0px rgba(0,0,0,0.9)'
              }}
            >
              {df.text}
            </div>
          </Html>
        ))}

      </Canvas>
    </div>
  );
}
