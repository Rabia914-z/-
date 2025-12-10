export enum TreeState {
  CHAOS = 'CHAOS',
  FORMED = 'FORMED'
}

export interface OrnamentData {
  id: number;
  type: 'box' | 'ball' | 'light';
  color: string;
  chaosPos: [number, number, number];
  targetPos: [number, number, number];
  speed: number; // For physics weight simulation
  scale: number;
}
