export interface Keybinds {
  up: string;
  down: string;
  left: string;
  right: string;
  attack: string;
  skill: string;
}

export type ControlPreset = 'WASD' | 'Arrows' | 'Custom';

export type ActiveScreen = 'menu' | 'settings' | 'game';

export interface GameStats {
  kills: number;
  damageDealt: number;
  combo: number;
  maxCombo: number;
}

export interface EnemyState {
  id: number;
  type: 'normal' | 'boss';
  x: number;
  z: number;
  dirX: number;
  dirZ: number;
  hp: number;
  maxHp: number;
  hits: number; // 0, 1, or 2 (to keep track of the two-hit mechanic)
  name: string;
  isHit: boolean;
  hitTimer: number;
  flashWhite: boolean;
  flashWhiteTimer: number;
  flashRed: boolean; // For when enemy attacks
  flashRedTimer: number;
  isDisappearing: boolean;
  disappearTimer: number;
  knockbackX: number;
  knockbackZ: number;
  knockbackTimer: number;
  speed: number;
  size: number;
  attackCooldown: number;
  
  // New boss-specific state
  bossPattern?: 'still' | 'rush' | 'warn' | 'throw';
  bossTimer?: number;
  bossTargetX?: number;
  bossTargetZ?: number;
  bossScalePulse?: number; // visual helper for "ขยายย่อ" pulsing
}

export interface FireballState {
  id: number;
  startX: number;
  startZ: number;
  targetX: number;
  targetZ: number;
  x: number;
  y: number;
  z: number;
  progress: number;
  totalTime: number;
}

export interface WarpPortalState {
  active: boolean;
  x: number;
  z: number;
}


export interface ItemState {
  id: number;
  x: number;
  y: number; // For falling down animation
  z: number;
  isFalling: boolean;
  fallSpeed: number;
  hoverOffset: number;
  collected: boolean;
}

export interface ParticleState {
  id: number;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  color: string;
  size: number;
  life: number;
  maxLife: number;
}

export interface DamageFloatState {
  id: number;
  x: number;
  y: number;
  z: number;
  text: string;
  color: string;
  life: number;
}

