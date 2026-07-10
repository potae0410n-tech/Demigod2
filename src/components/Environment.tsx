import React, { useMemo } from 'react';
import { useTexture } from '@react-three/drei';
import * as THREE from 'three';

export default function Environment() {
  // Load tiled ground texture
  const groundTexture = useTexture('https://res.cloudinary.com/dsucg33fv/image/upload/v1782439980/ground_d1kjrx.png');

  // Configure ground texture wrapping & tiling repetition
  useMemo(() => {
    if (groundTexture) {
      groundTexture.wrapS = THREE.RepeatWrapping;
      groundTexture.wrapT = THREE.RepeatWrapping;
      groundTexture.repeat.set(16, 16); // Tile small as requested ("ทำ tiling เล็กหน่อย")
      groundTexture.minFilter = THREE.NearestFilter;
      groundTexture.magFilter = THREE.NearestFilter;
      groundTexture.needsUpdate = true;
    }
  }, [groundTexture]);

  // Generate corner locations for boundary pillars
  const pillars = useMemo(() => {
    return [
      { x: -24, z: -24, color: '#3b82f6', h: 5 },
      { x: 24, z: -24, color: '#ec4899', h: 5 },
      { x: -24, z: 24, color: '#a855f7', h: 5 },
      { x: 24, z: 24, color: '#10b981', h: 5 },
      { x: 0, z: -24, color: '#eab308', h: 4 },
      { x: -24, z: 0, color: '#6366f1', h: 4 },
      { x: 24, z: 0, color: '#f43f5e', h: 4 },
      { x: 0, z: 24, color: '#14b8a6', h: 4 }
    ];
  }, []);

  // Generate miscellaneous glowing ground crystals
  const crystals = useMemo(() => {
    const list = [];
    const seed = [
      { x: -10, z: -15, scale: 0.8, color: '#ec4899' },
      { x: 12, z: -8, scale: 0.6, color: '#3b82f6' },
      { x: -15, z: 12, scale: 0.7, color: '#a855f7' },
      { x: 14, z: 16, scale: 0.9, color: '#10b981' },
      { x: -18, z: -4, scale: 0.5, color: '#eab308' },
      { x: 6, z: 18, scale: 0.6, color: '#3b82f6' }
    ];
    return seed;
  }, []);

  return (
    <group>
      {/* 1. Ground Plane (50x50) */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]} receiveShadow={true}>
        <planeGeometry args={[50, 50]} />
        <meshStandardMaterial 
          map={groundTexture} 
          roughness={0.6}
          metalness={0.1}
        />
      </mesh>

      {/* Grid Helper on Ground for tech-cyber style alignment */}
      <gridHelper args={[50, 50, '#3b82f6', '#1e293b']} position={[0, 0.01, 0]} />

      {/* 2. Glow Border Wall boundary lines */}
      <lineSegments>
        <edgesGeometry args={[new THREE.BoxGeometry(50, 0, 50)]} />
        <lineBasicMaterial color="#3b82f6" linewidth={2} />
      </lineSegments>

      {/* 3. Glowing Corner & Boundary Monolith Pillars */}
      {pillars.map((p, idx) => (
        <group key={idx} position={[p.x, 0, p.z]}>
          {/* Main pillar mesh */}
          <mesh position={[0, p.h / 2, 0]}>
            <cylinderGeometry args={[0.3, 0.5, p.h, 6]} />
            <meshStandardMaterial 
              color="#0f172a" 
              roughness={0.2}
              metalness={0.9}
            />
          </mesh>
          {/* Glowing neon tip crystal */}
          <mesh position={[0, p.h + 0.4, 0]}>
            <coneGeometry args={[0.25, 0.8, 6]} />
            <meshStandardMaterial 
              color={p.color} 
              emissive={p.color}
              emissiveIntensity={1.2}
              metalness={0.5}
            />
          </mesh>
          {/* Ground reflection glow */}
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
            <ringGeometry args={[0, 1.2, 16]} />
            <meshBasicMaterial color={p.color} transparent={true} opacity={0.15} />
          </mesh>
        </group>
      ))}

      {/* 4. Glowing Crystals Scattered for Visual Interactivity */}
      {crystals.map((c, idx) => (
        <group key={idx} position={[c.x, 0, c.z]} scale={[c.scale, c.scale * 1.5, c.scale]}>
          <mesh position={[0, 0.4, 0]} rotation={[0.2, 0.5, -0.2]}>
            <dodecahedronGeometry args={[0.4]} />
            <meshStandardMaterial 
              color={c.color} 
              emissive={c.color}
              emissiveIntensity={0.8}
              roughness={0.1}
              metalness={0.8}
            />
          </mesh>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
            <ringGeometry args={[0, 0.6, 12]} />
            <meshBasicMaterial color={c.color} transparent={true} opacity={0.2} />
          </mesh>
        </group>
      ))}
    </group>
  );
}
