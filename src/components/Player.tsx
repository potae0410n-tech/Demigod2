import React, { useRef, useMemo, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import { useTexture, Billboard } from '@react-three/drei';
import * as THREE from 'three';
import { sfx } from '../audio';
import { Keybinds } from '../types';

interface PlayerProps {
  keybinds: Keybinds;
  playerPos: THREE.Vector3;
  playerDir: THREE.Vector3;
  playerState: string;
  setPlayerState: (state: 'idle' | 'walk' | 'attack' | 'dance') => void;
  onAttack: () => void;
  onSkill: () => void;
  controlPreset: 'WASD' | 'Arrows' | 'Custom';
  joystickVector: { x: number; y: number } | null;
  onPositionUpdate: (pos: THREE.Vector3) => void;
}

export default function Player({
  keybinds,
  playerPos,
  playerDir,
  playerState,
  setPlayerState,
  onAttack,
  onSkill,
  controlPreset,
  joystickVector,
  onPositionUpdate
}: PlayerProps) {
  const billboardRef = useRef<THREE.Group>(null);
  const meshRef = useRef<THREE.Mesh>(null);

  // Load player sprite sheet texture
  const texture = useTexture('https://res.cloudinary.com/w73gjzvh/image/upload/v1783650041/player_normal_jjbvqu.png');

  // Clone texture to prevent sharing state
  const playerTexture = useMemo(() => {
    const tex = texture.clone();
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(0.25, 0.25);
    tex.minFilter = THREE.NearestFilter;
    tex.magFilter = THREE.NearestFilter;
    tex.needsUpdate = true;
    return tex;
  }, [texture]);

  // Track keyboard inputs
  const keysRef = useRef<{ [key: string]: boolean }>({});
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      const code = e.code.toLowerCase();
      keysRef.current[key] = true;
      keysRef.current[code] = true;
    };
    const handleKeyUp = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      const code = e.code.toLowerCase();
      keysRef.current[key] = false;
      keysRef.current[code] = false;
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, []);

  // Animation variables
  const animFrameRef = useRef(0);
  const animTimeRef = useRef(0);
  const actionTimerRef = useRef(0);
  const stepSoundTimerRef = useRef(0);

  useFrame((state, delta) => {
    if (!meshRef.current || !billboardRef.current) return;

    // 1. INPUT HANDLING
    let dx = 0;
    let dz = 0;

    const kUp = keybinds.up.toLowerCase();
    const kDown = keybinds.down.toLowerCase();
    const kLeft = keybinds.left.toLowerCase();
    const kRight = keybinds.right.toLowerCase();
    const kAttack = keybinds.attack.toLowerCase();
    const kSkill = keybinds.skill.toLowerCase();

    // Check custom keys, or standard fallback keys depending on layout
    const isUp = (controlPreset === 'WASD' && (keysRef.current['w'] || keysRef.current['arrowup'])) ||
                 (controlPreset === 'Arrows' && keysRef.current['arrowup']) ||
                 (controlPreset === 'Custom' && keysRef.current[kUp]);

    const isDown = (controlPreset === 'WASD' && (keysRef.current['s'] || keysRef.current['arrowdown'])) ||
                   (controlPreset === 'Arrows' && keysRef.current['arrowdown']) ||
                   (controlPreset === 'Custom' && keysRef.current[kDown]);

    const isLeft = (controlPreset === 'WASD' && (keysRef.current['a'] || keysRef.current['arrowleft'])) ||
                   (controlPreset === 'Arrows' && keysRef.current['arrowleft']) ||
                   (controlPreset === 'Custom' && keysRef.current[kLeft]);

    const isRight = (controlPreset === 'WASD' && (keysRef.current['d'] || keysRef.current['arrowright'])) ||
                    (controlPreset === 'Arrows' && keysRef.current['arrowright']) ||
                    (controlPreset === 'Custom' && keysRef.current[kRight]);

    if (isUp) dz -= 1;
    if (isDown) dz += 1;
    if (isLeft) dx -= 1;
    if (isRight) dx += 1;

    // Apply mobile virtual controls joystick if available
    if (joystickVector) {
      dx = joystickVector.x;
      dz = joystickVector.y;
    }

    // Attack triggers (only if not already doing an action)
    const isAttackPressed = keysRef.current['p'] || keysRef.current[kAttack];
    const isSkillPressed = keysRef.current['o'] || keysRef.current[kSkill];

    // Handle ongoing lock actions
    if (actionTimerRef.current > 0) {
      actionTimerRef.current -= delta;
      if (actionTimerRef.current <= 0) {
        setPlayerState('idle');
      }
    }

    // 2. STATE TRANSITIONS & MOVEMENT
    if (actionTimerRef.current <= 0) {
      if (isAttackPressed) {
        setPlayerState('attack');
        actionTimerRef.current = 0.25; // 250ms speed punch!
        onAttack();
        // Clear input keys to prevent sliding while attacking
        dx = 0;
        dz = 0;
      } else if (isSkillPressed) {
        setPlayerState('dance');
        actionTimerRef.current = 1.0; // 1s dance ring duration
        onSkill();
        dx = 0;
        dz = 0;
      } else if (Math.abs(dx) > 0.05 || Math.abs(dz) > 0.05) {
        setPlayerState('walk');
      } else {
        setPlayerState('idle');
      }
    }

    // If walking/moving, update position and direction
    if (playerState === 'walk' && actionTimerRef.current <= 0) {
      const length = Math.sqrt(dx * dx + dz * dz);
      const moveSpeed = 6.5; // Walking speed units

      const ndx = dx / (length || 1);
      const ndz = dz / (length || 1);

      playerDir.set(ndx, 0, ndz).normalize();

      // Apply positional move
      const nextX = Math.max(-24.5, Math.min(24.5, playerPos.x + ndx * moveSpeed * delta));
      const nextZ = Math.max(-24.5, Math.min(24.5, playerPos.z + ndz * moveSpeed * delta));
      playerPos.set(nextX, playerPos.y, nextZ);

      // Play walking sound
      stepSoundTimerRef.current += delta;
      if (stepSoundTimerRef.current > 0.32) {
        sfx.playStep();
        stepSoundTimerRef.current = 0;
      }

      onPositionUpdate(playerPos);
    } else {
      stepSoundTimerRef.current = 0.2; // Ready to step as soon as they move
    }

    // Flip texture based on horizontal direction
    if (playerState === 'walk' && Math.abs(dx) > 0.01) {
      if (dx < 0) {
        meshRef.current.scale.x = -2.5;
      } else {
        meshRef.current.scale.x = 2.5;
      }
    } else if (playerDir.x < 0) {
      meshRef.current.scale.x = -2.5;
    } else {
      meshRef.current.scale.x = 2.5;
    }

    // Sync billboard positioning
    billboardRef.current.position.copy(playerPos);

    // 3. SPRITE ANIMATION TICKER
    animTimeRef.current += delta;
    
    // Choose frames speed depending on row state
    let frameDuration = 0.16; // Default 160ms per frame
    let rowIdx = 3; // Row 1 (Idle) is top row (index 3)

    if (playerState === 'walk') {
      frameDuration = 0.12; // 120ms
      rowIdx = 2; // Row 2 (Walk) is index 2
    } else if (playerState === 'attack') {
      frameDuration = 0.06; // 60ms - super fast punch!
      rowIdx = 1; // Row 3 (Attack) is index 1
    } else if (playerState === 'dance') {
      frameDuration = 0.15; // 150ms
      rowIdx = 0; // Row 4 (Dance) is bottom row (index 0)
    }

    if (animTimeRef.current >= frameDuration) {
      animTimeRef.current = 0;
      animFrameRef.current = (animFrameRef.current + 1) % 4;
    }

    // Update texture offsets
    playerTexture.offset.x = animFrameRef.current * 0.25;
    playerTexture.offset.y = rowIdx * 0.25;
  });

  return (
    <group ref={billboardRef}>
      {/* 2D Billboard character */}
      <Billboard follow={true} lockX={false} lockY={false} lockZ={false}>
        <mesh ref={meshRef} position={[0, 1.25, 0]} scale={[2.5, 2.5, 1]}>
          <planeGeometry args={[1, 1]} />
          <meshBasicMaterial 
            map={playerTexture} 
            transparent={true} 
            side={THREE.DoubleSide} 
            alphaTest={0.1}
          />
        </mesh>
      </Billboard>

      {/* Shadow below player */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
        <ringGeometry args={[0, 0.7]} />
        <meshBasicMaterial color="black" transparent={true} opacity={0.45} />
      </mesh>
    </group>
  );
}
