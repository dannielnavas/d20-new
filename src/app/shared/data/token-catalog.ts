import { MiniatureModel } from '../../types/vtt';

export type RaceCategory = 'todos' | 'elfos' | 'enanos' | 'humanos' | 'goblins' | 'otras';

export interface TokenCatalogEntry {
  model: MiniatureModel;
  label: string;
  race: string;
  category: Exclude<RaceCategory, 'todos'>;
  defaultRoleClass: string;
  defaultHp: number;
  defaultAc: number;
  defaultInit: number;
  accentColor: string;
  avatarBg: string;
  spriteUrl: string;
}

export const TOKEN_CATALOG: TokenCatalogEntry[] = [
  {
    model: 'rogue-elf',
    label: 'Elfo Arquero / Pícaro',
    race: 'Elfo',
    category: 'elfos',
    defaultRoleClass: 'Pícaro',
    defaultHp: 18,
    defaultAc: 15,
    defaultInit: 4,
    accentColor: '#10b981',
    avatarBg: '#16342b',
    spriteUrl: '/assets/tokens/rogue-elf.png',
  },
  {
    model: 'paladin-dwarf',
    label: 'Enano Paladín',
    race: 'Enano',
    category: 'enanos',
    defaultRoleClass: 'Paladín',
    defaultHp: 26,
    defaultAc: 18,
    defaultInit: 2,
    accentColor: '#3b82f6',
    avatarBg: '#182b47',
    spriteUrl: '/assets/tokens/paladin-dwarf.png',
  },
  {
    model: 'sorcerer-human',
    label: 'Humana Hechicera',
    race: 'Humano',
    category: 'humanos',
    defaultRoleClass: 'Hechicera',
    defaultHp: 16,
    defaultAc: 13,
    defaultInit: 3,
    accentColor: '#a855f7',
    avatarBg: '#2e1a47',
    spriteUrl: '/assets/tokens/sorcerer-human.png',
  },
  {
    model: 'cleric-human',
    label: 'Humano Clérigo',
    race: 'Humano',
    category: 'humanos',
    defaultRoleClass: 'Clérigo',
    defaultHp: 22,
    defaultAc: 17,
    defaultInit: 1,
    accentColor: '#f59e0b',
    avatarBg: '#3a2b14',
    spriteUrl: '/assets/tokens/cleric-human.png',
  },
  {
    model: 'goblin-scout',
    label: 'Goblin Hostigador',
    race: 'Goblin',
    category: 'goblins',
    defaultRoleClass: 'Hostigador',
    defaultHp: 12,
    defaultAc: 13,
    defaultInit: 2,
    accentColor: '#ef4444',
    avatarBg: '#3c1818',
    spriteUrl: '/assets/tokens/goblin-scout.png',
  },
  {
    model: 'warrior-orc',
    label: 'Orco Guerrero',
    race: 'Orco',
    category: 'otras',
    defaultRoleClass: 'Guerrero',
    defaultHp: 28,
    defaultAc: 16,
    defaultInit: 1,
    accentColor: '#ef4444',
    avatarBg: '#3c1818',
    spriteUrl: '/assets/tokens/warrior-orc.png',
  },
  {
    model: 'tiefling-warlock',
    label: 'Tiefling Brujo',
    race: 'Tiefling',
    category: 'otras',
    defaultRoleClass: 'Brujo',
    defaultHp: 20,
    defaultAc: 14,
    defaultInit: 2,
    accentColor: '#e11d48',
    avatarBg: '#3f1222',
    spriteUrl: '/assets/tokens/tiefling-warlock.png',
  },
  {
    model: 'dragonborn-paladin',
    label: 'Dracónido Paladín',
    race: 'Dracónido',
    category: 'otras',
    defaultRoleClass: 'Paladín',
    defaultHp: 30,
    defaultAc: 18,
    defaultInit: 1,
    accentColor: '#f97316',
    avatarBg: '#3b2110',
    spriteUrl: '/assets/tokens/dragonborn-paladin.png',
  },
  {
    model: 'dragon-wyrmling',
    label: 'Dragón Joven',
    race: 'Dragón',
    category: 'otras',
    defaultRoleClass: 'Monstruo',
    defaultHp: 45,
    defaultAc: 17,
    defaultInit: 2,
    accentColor: '#dc2626',
    avatarBg: '#3a1111',
    spriteUrl: '/assets/tokens/dragonborn-paladin.png',
  },
];

export function getTokenSpriteUrl(model: MiniatureModel): string {
  return (
    TOKEN_CATALOG.find((item) => item.model === model)?.spriteUrl ?? '/assets/tokens/rogue-elf.png'
  );
}
