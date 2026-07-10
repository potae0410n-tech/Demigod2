import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { useTexture, Billboard, Html } from '@react-three/drei';
import * as THREE from 'three';
import { ItemState } from '../types';

interface ItemsProps {
  items: ItemState[];
}

export default function Items({ items }: ItemsProps) {
  return (
    <group>
      {items.map((item) => (
        <ItemPotion key={item.id} item={item} />
      ))}
    </group>
  );
}

interface ItemPotionProps {
  item: ItemState;
}

function ItemPotion({ item }: ItemPotionProps) {
  const meshRef = useRef<THREE.Group>(null);
  const ringRef = useRef<THREE.Mesh>(null);

  // Load the potion texture
  const texture = useTexture('https://raw.githubusercontent.com/banyapon/banyapon.github.io/refs/heads/main/studio/images/potion.png');

  useFrame((state) => {
    if (!meshRef.current || !ringRef.current) return;

    // Gentle hover calculation based on state
    const hoverY = item.y + Math.sin(state.clock.getElapsedTime() * 4 + item.hoverOffset) * 0.15;
    meshRef.current.position.set(item.x, hoverY, item.z);

    // Keep it rotating gently around Y axis for a 3D feel
    meshRef.current.rotation.y = state.clock.getElapsedTime() * 1.5 + item.hoverOffset;

    // Ground reflection glow underneath the item
    ringRef.current.position.set(item.x, 0.03, item.z);
    
    // Scale the ring pulsing in sync with hover
    const ringScale = 0.8 + Math.sin(state.clock.getElapsedTime() * 4 + item.hoverOffset) * 0.12;
    ringRef.current.scale.setScalar(ringScale);
  });

  if (item.collected) return null;

  return (
    <group>
      {/* Billboard mesh with the potion texture */}
      <Billboard ref={meshRef}>
        <mesh>
          <planeGeometry args={[1.2, 1.2]} />
          <meshBasicMaterial 
            map={texture} 
            transparent={true} 
            side={THREE.DoubleSide} 
            alphaTest={0.05} 
          />
        </mesh>
      </Billboard>

      {/* Ground item glowing locator ring */}
      <mesh ref={ringRef} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0, 0.5, 16]} />
        <meshBasicMaterial color="#38bdf8" transparent={true} opacity={0.4} />
      </mesh>
    </group>
  );
}
