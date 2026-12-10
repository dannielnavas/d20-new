export * from './room';

export type UserRole = 'dm' | 'player';

export type RoomVisibility = 'public' | 'private';

export type MapSourceType = 'image' | 'youtube';

export type GridType = 'square' | 'hex';

export type LayerMode = 'mapa' | 'tokens' | 'dm' | 'medir' | 'dibujo' | 'filtros';

export type MapFilterMode = 'none' | 'night' | 'sepia' | 'arcane';

export type BoardViewMode = '2d' | '3d';

export type DrawShapeType = 'freehand' | 'circle' | 'square';

export interface DrawStroke {
  id: string;
  color: string;
  shape?: DrawShapeType;
  /** SVG polyline points in 0..100 percentage coordinates */
  points: string;
  /** Center/radius for AoE circle or square in 0..100 percentage coordinates */
  cx?: number;
  cy?: number;
  radius?: number;
}

export type DieType = 'd4' | 'd6' | 'd8' | 'd10' | 'd12' | 'd20' | 'd100';

export type RollMode = 'disadvantage' | 'normal' | 'advantage';

export type TokenBaseSize = '1x1' | '2x2' | '3x3';

export type MiniatureModel =
  | 'rogue-elf'
  | 'elf-mage-f'
  | 'elf-druid-f'
  | 'paladin-dwarf'
  | 'dwarf-cleric-f'
  | 'sorcerer-human'
  | 'cleric-human'
  | 'human-knight-m'
  | 'human-monk-m'
  | 'goblin-scout'
  | 'dragon-wyrmling'
  | 'warrior-orc'
  | 'halforc-barbarian-f'
  | 'tiefling-warlock'
  | 'tiefling-rogue-f'
  | 'dragonborn-paladin'
  | 'halfling-bard-m'
  | 'gnome-artificer-f'
  | 'dire-wolf'
  | 'skeleton-warrior'
  | 'cultist-mage';

export type CharacterAvailability = 'available' | 'selected' | 'in_use';

export interface RoomConfig {
  roomId: string;
  name: string;
  visibility: RoomVisibility;
  password: string;
  maxPlayers: number;
  isStarted: boolean;
}

export interface MapConfig {
  sourceType: MapSourceType;
  imageUrl: string;
  imageScale: number;
  offsetX: number;
  offsetY: number;
  opacity: number;
  youtubeUrl: string;
  youtubeVideoId: string;
  youtubePlaying: boolean;
  youtubeLoop: boolean;
  youtubeMuted: boolean;
  youtubeVolume: number;
}

export interface GridConfig {
  type: GridType;
  columns: number;
  rows: number;
  color: string;
  opacity: number;
  snapToGrid: boolean;
}

export interface VttToken {
  id: string;
  type: 'pc' | 'npc';
  name: string;
  roleClass: string;
  level: number;
  hp: number;
  maxHp: number;
  ac: number;
  initiativeMod: number;
  conditions: string[];
  baseSize: TokenBaseSize;
  model3d: MiniatureModel;
  accentColor: string;
  avatarBg: string;
  /** Grid coordinates (0-indexed) */
  gridX: number;
  gridY: number;
  rotation?: number;
  claimedByPlayer?: string;
  availability: CharacterAvailability;
  hiddenFromPlayers?: boolean;
  sheetNotes?: string;
  inCombat?: boolean;
  initiativeRoll?: number;
}

export interface ScreenReaction {
  id: string;
  emoji: string;
  label: string;
  by: string;
}

export interface VideoParticipant {
  id: string;
  role: UserRole;
  playerName: string;
  characterName?: string;
  tokenId?: string;
  isSpeaking: boolean;
  isMuted: boolean;
  isCameraOff: boolean;
  signalStrength: 1 | 2 | 3;
  avatarColor: string;
}

export interface DiceRollRecord {
  id: string;
  rollerName: string;
  rollerRole: UserRole;
  dieType: DieType;
  quantity: number;
  modifier: number;
  mode: RollMode;
  rolls: number[];
  keptRoll: number;
  total: number;
  secretDmOnly: boolean;
  timestamp: number;
}

export interface RoomNote {
  id: string;
  title: string;
  content: string;
  author: string;
  dmOnly: boolean;
  updatedAt: number;
}

export interface PingMarker {
  id: string;
  gridX: number;
  gridY: number;
  color: string;
  label?: string;
}

export interface MeasurementLine {
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  meters: number;
  feet: number;
}
