import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

interface SkillsProps {
  playerPos: THREE.Vector3;
  playerDir: THREE.Vector3;
  isHitboxActive: boolean;
  isRingActive: boolean;
  ringRadius: number;
}

export default function Skills({
  playerPos,
  playerDir,
  isHitboxActive,
  isRingActive,
  ringRadius
}: SkillsProps) {
  const hitboxMeshRef = useRef<THREE.Mesh>(null);
  const ringMeshRef = useRef<THREE.Mesh>(null);

  useFrame((state, delta) => {
    // 1. HITBOX POSITIONING & ORIENTATION
    if (isHitboxActive && hitboxMeshRef.current) {
      // Position is slightly in front of the player
      const offsetPos = playerPos.clone().add(playerDir.clone().multiplyScalar(1.5));
      offsetPos.y = 0.5; // Near floor level
      hitboxMeshRef.current.position.copy(offsetPos);

      // Rotate hitbox to point in player facing direction
      const angle = Math.atan2(playerDir.x, playerDir.z);
      hitboxMeshRef.current.rotation.set(0, angle, 0);
    }

    // 2. RING DYNAMICS
    if (isRingActive && ringMeshRef.current) {
      ringMeshRef.current.position.copy(playerPos);
      ringMeshRef.current.position.y = 0.05; // Slightly above ground plane
      
      // Update geometry size or mesh scale
      ringMeshRef.current.scale.set(ringRadius, ringRadius, 1);
    }
  });

  return (
    <group>
      {/* 1. Attack Hitbox Visual Representation */}
      {isHitboxActive && (
        <mesh ref={hitboxMeshRef}>
          {/* Half-cylinder or box represent hitting sector */}
          <boxGeometry args={[2.5, 0.8, 1.8]} />
          <meshBasicMaterial 
            color="#ec4899" 
            transparent={true} 
            opacity={0.35} 
            wireframe={false}
          />
        </mesh>
      )}

      {/* 2. Expanding Aura Ring (O skill) */}
      {isRingActive && (
        <mesh ref={ringMeshRef} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.9, 1.0, 64]} />
          <meshBasicMaterial 
            color="#eab308" 
            transparent={true} 
            opacity={Math.max(0, 1 - ringRadius / 6.5)} // Fade out as it expands
            side={THREE.DoubleSide}
          />
        </mesh>
      )}
    </group>
  );
}
