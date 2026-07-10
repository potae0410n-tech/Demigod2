import React, { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import { useTexture, Billboard, Html } from '@react-three/drei';
import * as THREE from 'three';
import { EnemyState } from '../types';

interface EnemiesProps {
  enemies: EnemyState[];
}

export default function Enemies({ enemies }: EnemiesProps) {
  return (
    <group>
      {enemies.map((enemy) => (
        <EnemyItem key={enemy.id} enemy={enemy} />
      ))}
    </group>
  );
}

interface EnemyItemProps {
  enemy: EnemyState;
}

function EnemyItem({ enemy }: EnemyItemProps) {
  const meshRef = useRef<THREE.Mesh>(null);
  const ringRef = useRef<THREE.Mesh>(null);

  // Load the appropriate texture depending on type
  const normalTexture = useTexture('https://raw.githubusercontent.com/banyapon/banyapon.github.io/refs/heads/main/studio/images/enemy.png');
  const bossTexture = useTexture('https://res.cloudinary.com/dsucg33fv/image/upload/v1782709455/boss_e8jti1.png');

  // Clone texture to prevent sharing state so they can animate independently
  const enemyTexture = useMemo(() => {
    const originalTex = enemy.type === 'boss' ? bossTexture : normalTexture;
    const tex = originalTex.clone();
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(0.25, 0.5); // 4 columns, 2 rows
    tex.minFilter = THREE.NearestFilter;
    tex.magFilter = THREE.NearestFilter;
    tex.needsUpdate = true;
    return tex;
  }, [enemy.type, normalTexture, bossTexture]);

  // Handle animation frame ticker
  const animFrameRef = useRef(0);
  const animTimeRef = useRef(0);

  useFrame((state, delta) => {
    if (!meshRef.current || !ringRef.current) return;

    // 1. Determine Row Index (Row 1 standing/idle is index 1, Row 2 walking/flying is index 0)
    const isWalking = Math.abs(enemy.dirX) > 0.01 || Math.abs(enemy.dirZ) > 0.01 || enemy.bossPattern === 'rush';
    const rowIdx = isWalking ? 0 : 1; // row 0 is bottom (walk), row 1 is top (idle)

    // 2. Animate Sprite columns
    animTimeRef.current += delta;
    const frameDuration = isWalking ? 0.12 : 0.20;
    if (animTimeRef.current >= frameDuration) {
      animTimeRef.current = 0;
      animFrameRef.current = (animFrameRef.current + 1) % 4;
    }

    // Update UV offsets
    enemyTexture.offset.x = animFrameRef.current * 0.25;
    enemyTexture.offset.y = rowIdx * 0.5;

    // 3. Flip based on facing direction (Right is positive dirX, default face is right)
    // Scale size: boss is bigger (4.2x for epic feel), normal is 2.2x
    let baseSize = enemy.size;

    // "ก่อนโยนลูกไฟจะขยายย่อ เป็น step บอก"
    // Apply warm-up warning pulse (pulsate between large and small in distinct rapid waves)
    if (enemy.type === 'boss' && enemy.bossPattern === 'warn') {
      // Step-like dramatic pulsing: 1.0 -> 1.4 -> 0.9 -> 1.3
      const pulseTime = state.clock.getElapsedTime() * 16.0;
      const pulseFactor = 1.0 + Math.floor(Math.sin(pulseTime) * 3) * 0.12;
      baseSize *= pulseFactor;
    }

    const isFacingLeft = enemy.dirX < 0;
    meshRef.current.scale.set(isFacingLeft ? -baseSize : baseSize, baseSize, 1);

    // 4. Update core position in 3D scene
    let hoverY = 1.1;
    if (enemy.type === 'boss') {
      // Boss flies higher in the air (hover heights between 2.2 and 2.8)
      if (enemy.isDisappearing) {
        hoverY = 2.4 + (1.0 - enemy.disappearTimer) * 8.0;
      } else {
        hoverY = 2.4 + Math.sin(state.clock.getElapsedTime() * 4) * 0.35;
      }
    } else {
      if (enemy.isDisappearing) {
        hoverY = 1.1 + (1.0 - enemy.disappearTimer) * 8.0;
      } else {
        hoverY = 1.1 + Math.sin(state.clock.getElapsedTime() * 3 + enemy.id) * 0.08;
      }
    }

    meshRef.current.position.set(enemy.x, hoverY, enemy.z);

    // Update ground reflection glow
    ringRef.current.position.set(enemy.x, 0.02, enemy.z);
    
    // Scale ring based on remaining disappear life
    if (enemy.isDisappearing) {
      ringRef.current.scale.setScalar(Math.max(0, enemy.disappearTimer));
    } else {
      const scaleMultiplier = enemy.type === 'boss' ? 2.5 : 1.0;
      ringRef.current.scale.setScalar(scaleMultiplier * (1 + Math.sin(state.clock.getElapsedTime() * 3 + enemy.id) * 0.1));
    }
  });

  // Calculate material properties dynamically for flashes
  // "เวลาโจมตีให้กระพริบสีแดง" (Flash red when attacking)
  // "กระพริบสีขาวรัวๆ แล้วหายไป" (Flash white rapidly and disappear when hit 2 times)
  const emissiveColor = useMemo(() => {
    if (enemy.isDisappearing || (enemy.flashWhite && enemy.flashWhiteTimer > 0)) {
      // Flash bright white rapid strobe
      const strobe = Math.floor(Date.now() / 60) % 2 === 0;
      return strobe ? new THREE.Color('#ffffff') : new THREE.Color('#333333');
    }
    if (enemy.flashRed && enemy.flashRedTimer > 0) {
      // Flash blood red
      return new THREE.Color('#ff0000');
    }
    if (enemy.isHit && enemy.hitTimer > 0) {
      // Damage impact flash (pink/magenta)
      return new THREE.Color('#ec4899');
    }
    return new THREE.Color('#000000');
  }, [enemy.isDisappearing, enemy.flashWhite, enemy.flashWhiteTimer, enemy.flashRed, enemy.flashRedTimer, enemy.isHit, enemy.hitTimer]);

  const emissiveIntensity = useMemo(() => {
    if (enemy.isDisappearing || enemy.flashWhite) return 6.0;
    if (enemy.flashRed) return 4.0;
    if (enemy.isHit) return 2.0;
    return 0.0;
  }, [enemy.isDisappearing, enemy.flashWhite, enemy.flashRed, enemy.isHit]);

  const opacity = useMemo(() => {
    if (enemy.isDisappearing) {
      return Math.max(0, enemy.disappearTimer);
    }
    return 1.0;
  }, [enemy.isDisappearing, enemy.disappearTimer]);

  return (
    <group>
      {/* 2D Billboard character representing the enemy */}
      <mesh ref={meshRef}>
        <planeGeometry args={[1, 1]} />
        <meshStandardMaterial 
          map={enemyTexture} 
          transparent={true} 
          side={THREE.DoubleSide} 
          alphaTest={0.05}
          color={enemy.flashRed ? '#ff4444' : '#ffffff'}
          emissive={emissiveColor}
          emissiveIntensity={emissiveIntensity}
          opacity={opacity}
        />

        {/* Floating Health Info HUD */}
        {!enemy.isDisappearing && (
          <Html position={[0, enemy.type === 'boss' ? 2.3 : 1.3, 0]} center distanceFactor={14}>
            <div className="flex flex-col items-center pointer-events-none w-44 font-sans select-none">
              {/* Enemy name badge */}
              <div className="bg-black/90 border border-white/20 text-[9px] px-2 py-0.5 rounded text-white font-black mb-1 shadow-md uppercase tracking-widest text-center flex items-center gap-1">
                <span className={enemy.type === 'boss' ? 'text-amber-400' : 'text-rose-400'}>
                  {enemy.type === 'boss' ? '👑' : '👾'}
                </span>
                <span>{enemy.name}</span>
              </div>
              
              {/* HP Meter (Two Hits tracker / 6 hits for boss) */}
              <div className="w-20 h-1.5 bg-black/60 border border-white/10 rounded-full overflow-hidden p-[1px]">
                <div 
                  className={`h-full rounded-full transition-all duration-100 ${
                    enemy.type === 'boss' 
                      ? 'bg-amber-500' 
                      : (enemy.hits === 1 ? 'bg-amber-500' : 'bg-emerald-400')
                  }`}
                  style={{
                    width: enemy.type === 'boss' 
                      ? `${((6 - enemy.hits) / 6) * 100}%` 
                      : (enemy.hits === 1 ? '50%' : '100%')
                  }}
                />
              </div>

              {/* Lives / Hits counter */}
              <div className="text-[7px] text-gray-400 font-mono mt-0.5 tracking-tight uppercase">
                {enemy.type === 'boss' 
                  ? `BOSS HEALTH: ${6 - enemy.hits}/6 HITS LEFT`
                  : (enemy.hits === 0 ? 'Full HP (2 Hits left)' : 'Weakened (1 Hit left!)')}
              </div>
            </div>
          </Html>
        )}
      </mesh>

      {/* Shadow base ring on the floor */}
      <mesh ref={ringRef} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0, enemy.type === 'boss' ? 1.0 : 0.6, 32]} />
        <meshBasicMaterial 
          color={enemy.type === 'boss' ? '#eab308' : '#ec4899'} 
          transparent={true} 
          opacity={enemy.isDisappearing ? 0 : enemy.isHit ? 0.8 : 0.3} 
        />
      </mesh>
    </group>
  );
}
