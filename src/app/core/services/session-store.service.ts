import { Injectable, computed, effect, inject, signal } from '@angular/core';
import { Subscription } from 'rxjs';

import { PeerService } from '../../services/peer.service';
import { RoomStateService } from '../../services/room-state.service';
import { SocketService } from '../../services/socket.service';
import {
  ActivityEntry,
  BoardViewMode,
  DiceRollRecord,
  DieType,
  DrawShapeType,
  DrawStroke,
  GridConfig,
  LayerMode,
  MapConfig,
  MapFilterMode,
  MeasurementLine,
  PingMarker,
  RollMode,
  RoomConfig,
  RoomNote,
  RoomState,
  ScreenReaction,
  SessionStatePayload,
  UserRole,
  VideoParticipant,
  VttToken,
} from '../../types/vtt';
import { extractYoutubeVideoId } from '../../shared/utils/youtube.util';

const DEFAULT_PLAZA_SVG = `data:image/svg+xml;utf8,${encodeURIComponent(`
<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="800" viewBox="0 0 1200 800">
  <defs>
    <radialGradient id="plazaGrad" cx="50%" cy="50%" r="55%">
      <stop offset="0%" stop-color="#3a332a"/>
      <stop offset="65%" stop-color="#27241e"/>
      <stop offset="100%" stop-color="#191b18"/>
    </radialGradient>
    <pattern id="cobble" width="40" height="40" patternUnits="userSpaceOnUse">
      <rect width="40" height="40" fill="none"/>
      <path d="M0 20 H40 M20 0 V40" stroke="#4a4236" stroke-width="1" opacity="0.35"/>
      <circle cx="10" cy="10" r="6" fill="#463f34" opacity="0.25"/>
      <circle cx="30" cy="30" r="7" fill="#3c362c" opacity="0.25"/>
    </pattern>
  </defs>
  <rect width="1200" height="800" fill="#1e241b"/>
  <rect width="1200" height="800" fill="url(#plazaGrad)" opacity="0.92"/>
  <rect width="1200" height="800" fill="url(#cobble)"/>
  <!-- Roads -->
  <path d="M 0 380 Q 320 390 600 400 T 1200 420" stroke="#4c4337" stroke-width="110" fill="none" opacity="0.55"/>
  <path d="M 590 0 Q 600 220 600 400 T 620 800" stroke="#4c4337" stroke-width="95" fill="none" opacity="0.55"/>
  <!-- Central stone plaza circle -->
  <circle cx="600" cy="400" r="175" fill="#3b362e" stroke="#635847" stroke-width="5"/>
  <circle cx="600" cy="400" r="135" fill="#464037" stroke="#5b5142" stroke-width="2" stroke-dasharray="14 8"/>
  <circle cx="600" cy="400" r="75" fill="#38332c" stroke="#6d614f" stroke-width="3"/>
  <circle cx="600" cy="400" r="24" fill="#2c2822" stroke="#786b57" stroke-width="2"/>
  <!-- Village roofs (top-left, top-right, bottom-left, bottom-right) -->
  <g opacity="0.88">
    <rect x="65" y="45" width="210" height="145" rx="6" fill="#5e2a25" stroke="#2c1613" stroke-width="4"/>
    <line x1="65" y1="117" x2="275" y2="117" stroke="#3b1814" stroke-width="4"/>
    <rect x="330" y="30" width="160" height="115" rx="6" fill="#4a382c" stroke="#241a14" stroke-width="4"/>
    <rect x="850" y="55" width="230" height="150" rx="6" fill="#563529" stroke="#261712" stroke-width="4"/>
    <line x1="850" y1="130" x2="1080" y2="130" stroke="#331d16" stroke-width="4"/>
    <rect x="80" y="560" width="220" height="160" rx="6" fill="#4b352a" stroke="#231812" stroke-width="4"/>
    <rect x="880" y="520" width="240" height="175" rx="6" fill="#5c2d27" stroke="#291412" stroke-width="4"/>
    <line x1="880" y1="607" x2="1120" y2="607" stroke="#381915" stroke-width="4"/>
  </g>
  <!-- Trees & foliage -->
  <g opacity="0.85">
    <circle cx="330" cy="240" r="38" fill="#294225" stroke="#182915" stroke-width="3"/>
    <circle cx="760" cy="180" r="42" fill="#2e4a29" stroke="#182915" stroke-width="3"/>
    <circle cx="240" cy="480" r="34" fill="#273f23" stroke="#182915" stroke-width="3"/>
    <circle cx="810" cy="640" r="44" fill="#2d4828" stroke="#182915" stroke-width="3"/>
    <circle cx="440" cy="670" r="36" fill="#263d22" stroke="#182915" stroke-width="3"/>
  </g>
</svg>
`)}`;

const INITIAL_TOKENS: VttToken[] = [
  {
    id: 'tok-aelar',
    type: 'pc',
    name: 'Aelar',
    roleClass: 'Pícaro',
    level: 4,
    hp: 10,
    maxHp: 18,
    ac: 15,
    initiativeMod: 4,
    conditions: ['Sigilo', 'Velocidad', 'Haste'],
    baseSize: '1x1',
    model3d: 'rogue-elf',
    accentColor: '#10b981',
    avatarBg: '#16342b',
    gridX: 4,
    gridY: 6,
    availability: 'available',
  },
  {
    id: 'tok-brynn',
    type: 'pc',
    name: 'Brynn',
    roleClass: 'Paladín',
    level: 4,
    hp: 26,
    maxHp: 26,
    ac: 18,
    initiativeMod: 2,
    conditions: ['Bendición'],
    baseSize: '1x1',
    model3d: 'paladin-dwarf',
    accentColor: '#3b82f6',
    avatarBg: '#182b47',
    gridX: 6,
    gridY: 3,
    availability: 'available',
  },
  {
    id: 'tok-lyra',
    type: 'pc',
    name: 'Lyra',
    roleClass: 'Hechicera',
    level: 4,
    hp: 16,
    maxHp: 16,
    ac: 13,
    initiativeMod: 3,
    conditions: [],
    baseSize: '1x1',
    model3d: 'sorcerer-human',
    accentColor: '#a855f7',
    avatarBg: '#2e1a47',
    gridX: 3,
    gridY: 4,
    availability: 'available',
  },
  {
    id: 'tok-kaelen',
    type: 'pc',
    name: 'Kaelen',
    roleClass: 'Clérigo',
    level: 4,
    hp: 22,
    maxHp: 22,
    ac: 17,
    initiativeMod: 1,
    conditions: [],
    baseSize: '1x1',
    model3d: 'cleric-human',
    accentColor: '#f59e0b',
    avatarBg: '#3a2b14',
    gridX: 5,
    gridY: 7,
    availability: 'available',
  },
  {
    id: 'tok-trasgo-1',
    type: 'npc',
    name: 'Trasgo 1',
    roleClass: 'Hostigador',
    level: 2,
    hp: 12,
    maxHp: 12,
    ac: 13,
    initiativeMod: 2,
    conditions: [],
    baseSize: '1x1',
    model3d: 'goblin-scout',
    accentColor: '#ef4444',
    avatarBg: '#3c1818',
    gridX: 10,
    gridY: 5,
    availability: 'in_use',
  },
  {
    id: 'tok-trasgo-2',
    type: 'npc',
    name: 'Trasgo 2',
    roleClass: 'Arquero',
    level: 2,
    hp: 12,
    maxHp: 12,
    ac: 13,
    initiativeMod: 2,
    conditions: [],
    baseSize: '1x1',
    model3d: 'goblin-scout',
    accentColor: '#ef4444',
    avatarBg: '#3c1818',
    gridX: 11,
    gridY: 3,
    availability: 'in_use',
  },
];

const INITIAL_PARTICIPANTS: VideoParticipant[] = [
  {
    id: 'local-user',
    role: 'dm',
    playerName: 'Anfitrión',
    characterName: 'DM',
    isSpeaking: false,
    isMuted: false,
    isCameraOff: false,
    signalStrength: 3,
    avatarColor: '#f59e0b',
  },
];

const INITIAL_DICE_HISTORY: DiceRollRecord[] = [
  {
    id: 'roll-1',
    rollerName: 'DM',
    rollerRole: 'dm',
    dieType: 'd20',
    quantity: 1,
    modifier: 5,
    mode: 'normal',
    rolls: [13],
    keptRoll: 13,
    total: 18,
    secretDmOnly: false,
    timestamp: Date.now() - 60_000,
  },
  {
    id: 'roll-2',
    rollerName: 'DM',
    rollerRole: 'dm',
    dieType: 'd20',
    quantity: 1,
    modifier: 5,
    mode: 'normal',
    rolls: [11],
    keptRoll: 11,
    total: 16,
    secretDmOnly: false,
    timestamp: Date.now() - 120_000,
  },
  {
    id: 'roll-3',
    rollerName: 'Aelar',
    rollerRole: 'player',
    dieType: 'd20',
    quantity: 1,
    modifier: 4,
    mode: 'advantage',
    rolls: [9, 17],
    keptRoll: 17,
    total: 21,
    secretDmOnly: false,
    timestamp: Date.now() - 180_000,
  },
];

const INITIAL_NOTES: RoomNote[] = [
  {
    id: 'note-1',
    title: 'Emboscada en la Plaza de Phandalin',
    content:
      'Los trasgos vigilan desde el norte. Si Trasgo 1 cae por debajo de 6 HP, intentará huir hacia el callejón.',
    author: 'DM Carlos',
    dmOnly: true,
    updatedAt: Date.now() - 300_000,
  },
  {
    id: 'note-2',
    title: 'Objetivo del grupo',
    content: 'Reunirse con Sildar Hallwinter en la posada Stonehill tras despejar la plaza.',
    author: 'Sofía (Aelar)',
    dmOnly: false,
    updatedAt: Date.now() - 240_000,
  },
];

@Injectable({ providedIn: 'root' })
export class SessionStoreService {
  private readonly socket = inject(SocketService);
  private readonly roomStateService = inject(RoomStateService);
  private readonly peerService = inject(PeerService);
  private socketSubs: Subscription[] = [];

  // ── Room & User Identity ────────────────────────────────────────────
  readonly roomConfig = signal<RoomConfig>({
    roomId: '06967b',
    name: 'Sala 06967b',
    visibility: 'private',
    password: '',
    maxPlayers: 6,
    isStarted: true,
  });

  readonly currentUserRole = signal<UserRole>('dm');
  readonly currentPlayerName = signal<string>('Anfitrión');
  readonly claimedTokenId = signal<string | null>(null);
  readonly isConnected = signal<boolean>(true);
  readonly localMediaGranted = signal<boolean>(false);
  readonly localStream = signal<MediaStream | null>(null);
  readonly mediaError = signal<string | null>(null);

  // ── Map & Grid Configuration ────────────────────────────────────────
  readonly mapConfig = signal<MapConfig>({
    sourceType: 'image',
    imageUrl: DEFAULT_PLAZA_SVG,
    imageScale: 100,
    offsetX: 0,
    offsetY: 0,
    opacity: 100,
    youtubeUrl: '',
    youtubeVideoId: '',
    youtubePlaying: true,
    youtubeLoop: true,
    youtubeMuted: true,
    youtubeVolume: 35,
  });

  readonly gridConfig = signal<GridConfig>({
    type: 'square',
    columns: 16,
    rows: 10,
    color: '#94a3b8',
    opacity: 28,
    snapToGrid: true,
  });

  // ── Tokens & Board Interaction ──────────────────────────────────────
  readonly tokens = signal<VttToken[]>(INITIAL_TOKENS);
  readonly selectedTokenId = signal<string | null>('tok-aelar');
  readonly placingTokenId = signal<string | null>(null);
  readonly activeLayer = signal<LayerMode>('mapa');
  readonly boardViewMode = signal<BoardViewMode>('2d');
  readonly mapFilter = signal<MapFilterMode>('none');
  readonly drawings = signal<DrawStroke[]>([]);
  readonly drawColor = signal<string>('#f59e0b');
  readonly drawShape = signal<DrawShapeType>('freehand');
  readonly fogEnabled = signal<boolean>(false);
  readonly fogMode = signal<'hide' | 'reveal'>('hide');
  readonly foggedCells = signal<Set<string>>(new Set());
  readonly zoom = signal<number>(100);
  readonly panX = signal<number>(0);
  readonly panY = signal<number>(0);
  readonly activePing = signal<PingMarker | null>(null);
  readonly measurementEnabled = signal<boolean>(false);
  readonly activeRollOverlay = signal<DiceRollRecord | null>(null);
  readonly activeMeasurement = signal<MeasurementLine | null>(null);

  // ── Video Strip ─────────────────────────────────────────────────────
  readonly participants = signal<VideoParticipant[]>(INITIAL_PARTICIPANTS);
  readonly hideCameras = signal<boolean>(false);
  readonly localMicMuted = signal<boolean>(false);
  readonly localCamOff = signal<boolean>(false);

  // ── Combat & Initiative ─────────────────────────────────────────────
  readonly combatRound = signal<number>(2);
  readonly combatOrder = signal<string[]>([
    'tok-aelar',
    'tok-trasgo-1',
    'tok-brynn',
    'tok-trasgo-2',
    'tok-lyra',
  ]);
  readonly activeTurnIndex = signal<number>(0);
  readonly combatTrackerVisible = signal<boolean>(true);
  readonly turnElapsedSeconds = signal<number>(34);

  // ── Dice, Notes, Activity & Reactions ───────────────────────────────
  readonly diceHistory = signal<DiceRollRecord[]>(INITIAL_DICE_HISTORY);
  readonly notes = signal<RoomNote[]>(INITIAL_NOTES);
  readonly activityLog = signal<ActivityEntry[]>([
    {
      id: 'act-1',
      text: 'Combate iniciado en la Plaza de Phandalin (Ronda 2)',
      ts: Date.now() - 120_000,
    },
    { id: 'act-2', text: 'Aelar obtuvo Haste', ts: Date.now() - 60_000 },
  ]);
  readonly activeReaction = signal<ScreenReaction | null>(null);

  // ── Computed Selectors ──────────────────────────────────────────────
  readonly playerCount = computed(
    () => this.participants().filter((p) => p.role === 'player').length,
  );

  readonly pcTokens = computed(() => this.tokens().filter((t) => t.type === 'pc'));

  readonly npcTokens = computed(() => this.tokens().filter((t) => t.type === 'npc'));

  readonly visibleTokens = computed(() => {
    const role = this.currentUserRole();
    return this.tokens().filter((t) => role === 'dm' || !t.hiddenFromPlayers);
  });

  readonly selectedToken = computed(
    () => this.tokens().find((t) => t.id === this.selectedTokenId()) ?? null,
  );

  readonly combatTurnTokens = computed(() => {
    const map = new Map(this.tokens().map((t) => [t.id, t]));
    return this.combatOrder()
      .map((id) => map.get(id))
      .filter((t): t is VttToken => t !== undefined);
  });

  readonly activeTurnToken = computed(() => {
    const list = this.combatTurnTokens();
    if (list.length === 0) return null;
    const idx = this.activeTurnIndex() % list.length;
    return list[idx] ?? null;
  });

  readonly visibleDiceHistory = computed(() => {
    const role = this.currentUserRole();
    return this.diceHistory().filter((r) => role === 'dm' || !r.secretDmOnly);
  });

  readonly inviteUrl = computed(() => {
    const id = this.roomConfig().roomId;
    if (typeof window === 'undefined') {
      return `/join/${id}`;
    }
    return `${window.location.origin}/join/${id}`;
  });

  constructor() {
    effect(() => {
      const room = this.roomConfig();
      if (typeof document !== 'undefined') {
        document.title = `${room.name} • D20 VTT`;
      }
    });
  }

  // ── Room Actions ────────────────────────────────────────────────────
  setRoomId(roomId: string): void {
    const clean = roomId.trim() || '06967b';
    this.roomConfig.update((prev) => ({
      ...prev,
      roomId: clean,
      name: prev.roomId === clean ? prev.name : `Sala ${clean}`,
    }));
  }

  updateRoomConfig(patch: Partial<RoomConfig>): void {
    this.roomConfig.update((prev) => ({ ...prev, ...patch }));
  }

  setUserRole(role: UserRole): void {
    this.currentUserRole.set(role);
    this.syncLocalParticipant();
  }

  setPlayerName(name: string): void {
    const clean = name.trim();
    if (clean) {
      this.currentPlayerName.set(clean);
      this.syncLocalParticipant();
    }
  }

  // ── Map & Grid Actions ──────────────────────────────────────────────
  updateMapConfig(patch: Partial<MapConfig>): void {
    this.mapConfig.update((prev) => {
      const next = { ...prev, ...patch };
      if (patch.youtubeUrl !== undefined) {
        const extracted = extractYoutubeVideoId(patch.youtubeUrl);
        if (extracted) {
          next.youtubeVideoId = extracted;
        }
      }
      return next;
    });
    this.socket.emit('room:map-update', this.mapConfig());
  }

  updateGridConfig(patch: Partial<GridConfig>): void {
    this.gridConfig.update((prev) => ({ ...prev, ...patch }));
  }

  // ── Token Actions ───────────────────────────────────────────────────
  addToken(token: Omit<VttToken, 'id'>): void {
    const id = `tok-${Date.now().toString(36)}`;
    const inCombat = token.inCombat ?? false;
    this.tokens.update((list) => [...list, { ...token, id, inCombat }]);
    if (inCombat) {
      this.setTokenInCombat(id, true);
    }
  }

  updateToken(tokenId: string, patch: Partial<VttToken>): void {
    this.tokens.update((list) => list.map((t) => (t.id === tokenId ? { ...t, ...patch } : t)));
  }

  removeToken(tokenId: string): void {
    this.tokens.update((list) => list.filter((t) => t.id !== tokenId));
    this.combatOrder.update((order) => order.filter((id) => id !== tokenId));
    if (this.selectedTokenId() === tokenId) {
      this.selectedTokenId.set(null);
    }
  }

  moveToken(tokenId: string, gridX: number, gridY: number): void {
    const grid = this.gridConfig();
    const clampedX = Math.max(0, Math.min(grid.columns - 1, gridX));
    const clampedY = Math.max(0, Math.min(grid.rows - 1, gridY));
    this.updateToken(tokenId, { gridX: clampedX, gridY: clampedY });
    this.socket.emit('token:move', { tokenId, x: clampedX, y: clampedY });
  }

  startPlacingToken(tokenId: string): void {
    this.selectedTokenId.set(tokenId);
    this.placingTokenId.set(tokenId);
  }

  cancelPlacingToken(): void {
    this.placingTokenId.set(null);
  }

  placeTokenAt(gridX: number, gridY: number): void {
    const tokenId = this.placingTokenId();
    if (!tokenId) return;
    this.moveToken(tokenId, gridX, gridY);
    this.selectedTokenId.set(tokenId);
    this.triggerPing(gridX, gridY);
    this.placingTokenId.set(null);
  }

  claimCharacter(tokenId: string, playerName: string): void {
    const prevClaimedId = this.claimedTokenId();
    this.claimedTokenId.set(tokenId);
    this.tokens.update((list) =>
      list.map((t) => {
        if (t.id === tokenId) {
          return { ...t, claimedByPlayer: playerName, availability: 'selected' };
        }
        if (
          t.id === prevClaimedId ||
          (t.availability === 'selected' && t.claimedByPlayer === playerName)
        ) {
          return { ...t, claimedByPlayer: undefined, availability: 'available' };
        }
        return t;
      }),
    );
  }

  confirmCharacterSelection(): void {
    const claimedId = this.claimedTokenId();
    if (!claimedId) return;
    const playerName = this.currentPlayerName();
    this.tokens.update((list) =>
      list.map((t) =>
        t.id === claimedId ? { ...t, claimedByPlayer: playerName, availability: 'in_use' } : t,
      ),
    );
    this.placingTokenId.set(claimedId);
    this.selectedTokenId.set(claimedId);
    this.syncLocalParticipant();
  }

  private syncLocalParticipant(): void {
    const role = this.currentUserRole();
    const playerName = this.currentPlayerName();
    const claimedId = this.claimedTokenId();
    const token = claimedId ? this.tokens().find((t) => t.id === claimedId) : undefined;

    const updatedLocal: VideoParticipant = {
      id: 'local-user',
      role,
      playerName,
      characterName: role === 'dm' ? 'DM' : (token?.name ?? 'Sin personaje'),
      tokenId: role === 'player' ? token?.id : undefined,
      isSpeaking: false,
      isMuted: this.localMicMuted(),
      isCameraOff: this.localCamOff(),
      signalStrength: 3,
      avatarColor: role === 'dm' ? '#f59e0b' : (token?.accentColor ?? '#10b981'),
    };

    this.participants.update((list) => {
      const idx = list.findIndex((p) => p.id === 'local-user');
      if (idx >= 0) {
        return list.map((p, i) => (i === idx ? updatedLocal : p));
      }
      return [updatedLocal, ...list];
    });
  }

  // ── Board Camera, Ping & Measurement ────────────────────────────────
  setZoom(nextZoom: number): void {
    this.zoom.set(Math.max(50, Math.min(200, Math.round(nextZoom))));
  }

  resetView(): void {
    this.zoom.set(100);
    this.panX.set(0);
    this.panY.set(0);
  }

  panBy(dx: number, dy: number): void {
    this.panX.update((x) => x + dx);
    this.panY.update((y) => y + dy);
  }

  addDrawingStroke(points: string): void {
    if (!points.trim()) return;
    this.drawings.update((list) => [
      ...list,
      { id: `draw-${Date.now().toString(36)}`, shape: 'freehand', color: this.drawColor(), points },
    ]);
  }

  addDrawingShape(stroke: Omit<DrawStroke, 'id'>): void {
    this.drawings.update((list) => [...list, { ...stroke, id: `draw-${Date.now().toString(36)}` }]);
  }

  undoLastDrawing(): void {
    this.drawings.update((list) => list.slice(0, -1));
  }

  clearDrawings(): void {
    this.drawings.set([]);
  }

  setFogCell(gridX: number, gridY: number, hidden: boolean): void {
    const key = `${gridX},${gridY}`;
    this.foggedCells.update((prev) => {
      const next = new Set(prev);
      if (hidden) {
        next.add(key);
      } else {
        next.delete(key);
      }
      return next;
    });
    this.socket.emit('fog:update', { cells: Array.from(this.foggedCells()) });
  }

  toggleFogCell(gridX: number, gridY: number): void {
    const key = `${gridX},${gridY}`;
    this.setFogCell(gridX, gridY, !this.foggedCells().has(key));
  }

  coverAllFog(): void {
    const g = this.gridConfig();
    const all = new Set<string>();
    for (let y = 0; y < g.rows; y++) {
      for (let x = 0; x < g.columns; x++) {
        all.add(`${x},${y}`);
      }
    }
    this.fogEnabled.set(true);
    this.foggedCells.set(all);
    this.socket.emit('fog:update', { cells: Array.from(all) });
  }

  clearAllFog(): void {
    this.foggedCells.set(new Set());
    this.socket.emit('fog:update', { cells: [] });
  }

  toggleTokenCondition(tokenId: string, condition: string): void {
    const tok = this.tokens().find((t) => t.id === tokenId);
    if (!tok) return;
    const has = tok.conditions.includes(condition);
    const nextConditions = has
      ? tok.conditions.filter((c) => c !== condition)
      : [...tok.conditions, condition];
    this.updateToken(tokenId, { conditions: nextConditions });
    this.socket.emit('token:update', { tokenId, patch: { conditions: nextConditions } });
  }

  centerOnToken(tokenId: string): void {
    const token = this.tokens().find((t) => t.id === tokenId);
    if (!token) return;
    this.selectedTokenId.set(token.id);
    const grid = this.gridConfig();
    const centerX = (grid.columns - 1) / 2;
    const centerY = (grid.rows - 1) / 2;
    this.panX.set(Math.round((centerX - token.gridX) * 44));
    this.panY.set(Math.round((centerY - token.gridY) * 44));
  }

  triggerPing(gridX: number, gridY: number, label?: string): void {
    const id = `ping-${Date.now()}`;
    this.activePing.set({
      id,
      gridX,
      gridY,
      color: this.currentUserRole() === 'dm' ? '#f59e0b' : '#10b981',
      label,
    });
    setTimeout(() => {
      if (this.activePing()?.id === id) {
        this.activePing.set(null);
      }
    }, 2400);
  }

  setMeasurement(line: MeasurementLine | null): void {
    if (!this.measurementEnabled() && line !== null) return;
    this.activeMeasurement.set(line);
  }

  setMeasurementEnabled(enabled: boolean): void {
    this.measurementEnabled.set(enabled);
    if (!enabled) {
      this.activeMeasurement.set(null);
      if (this.activeLayer() === 'medir') {
        this.activeLayer.set('mapa');
      }
    }
  }

  // ── Combat Tracker Actions ──────────────────────────────────────────
  nextTurn(): void {
    const count = this.combatTurnTokens().length;
    if (count === 0) return;
    const nextIdx = (this.activeTurnIndex() + 1) % count;
    this.activeTurnIndex.set(nextIdx);
    if (nextIdx === 0) {
      this.combatRound.update((r) => r + 1);
    }
    this.turnElapsedSeconds.set(0);
  }

  incrementTurnTimer(): void {
    this.turnElapsedSeconds.update((s) => s + 1);
  }

  toggleCombatTracker(): void {
    if (!this.combatTrackerVisible()) {
      this.startCombatWithInitiative();
    } else {
      this.combatTrackerVisible.set(false);
    }
  }

  startCombatWithInitiative(): void {
    const rolledMap = new Map<string, number>();
    this.tokens.update((list) =>
      list.map((t) => {
        const participates = t.inCombat !== false;
        if (!participates) {
          return { ...t, inCombat: false, initiativeRoll: undefined };
        }
        const roll = this.randomDie(20) + t.initiativeMod;
        rolledMap.set(t.id, roll);
        return { ...t, inCombat: true, initiativeRoll: roll };
      }),
    );

    const sorted = this.tokens()
      .filter((t) => t.inCombat)
      .sort((a, b) => {
        const diff = (b.initiativeRoll ?? 0) - (a.initiativeRoll ?? 0);
        return diff !== 0 ? diff : b.initiativeMod - a.initiativeMod;
      })
      .map((t) => t.id);

    this.combatOrder.set(sorted);
    this.activeTurnIndex.set(0);
    this.combatRound.set(1);
    this.turnElapsedSeconds.set(0);
    this.combatTrackerVisible.set(true);
    this.logActivity(`Combate iniciado con iniciativa automática (${sorted.length} participantes)`);
  }

  setTokenInCombat(tokenId: string, enter: boolean): void {
    const target = this.tokens().find((t) => t.id === tokenId);
    if (!target) return;

    const currentActiveId = this.activeTurnToken()?.id ?? null;

    if (!enter) {
      this.updateToken(tokenId, { inCombat: false, initiativeRoll: undefined });
      const nextOrder = this.combatOrder().filter((id) => id !== tokenId);
      this.combatOrder.set(nextOrder);
      if (currentActiveId && nextOrder.length > 0) {
        const idx = nextOrder.indexOf(currentActiveId);
        this.activeTurnIndex.set(idx >= 0 ? idx : 0);
      } else {
        this.activeTurnIndex.set(0);
      }
      this.logActivity(`${target.name} salió del combate`);
      return;
    }

    const roll = this.randomDie(20) + target.initiativeMod;
    this.updateToken(tokenId, { inCombat: true, initiativeRoll: roll });

    const byId = new Map(this.tokens().map((t) => [t.id, t]));
    const nextOrder = [...this.combatOrder().filter((id) => id !== tokenId), tokenId].sort(
      (idA, idB) => {
        const a = byId.get(idA);
        const b = byId.get(idB);
        const diff = (b?.initiativeRoll ?? 0) - (a?.initiativeRoll ?? 0);
        return diff !== 0 ? diff : (b?.initiativeMod ?? 0) - (a?.initiativeMod ?? 0);
      },
    );

    this.combatOrder.set(nextOrder);
    if (currentActiveId) {
      const preservedIdx = nextOrder.indexOf(currentActiveId);
      if (preservedIdx >= 0) {
        this.activeTurnIndex.set(preservedIdx);
      }
    }
    this.logActivity(`${target.name} inició iniciativa (${roll})`);
  }

  // ── Video & Audio Controls ──────────────────────────────────────────
  toggleHideCameras(): void {
    this.hideCameras.update((v) => !v);
  }

  toggleParticipantMute(participantId: string): void {
    this.participants.update((list) =>
      list.map((p) => (p.id === participantId ? { ...p, isMuted: !p.isMuted } : p)),
    );
  }

  toggleParticipantCamera(participantId: string): void {
    this.participants.update((list) =>
      list.map((p) => (p.id === participantId ? { ...p, isCameraOff: !p.isCameraOff } : p)),
    );
  }

  async ensureLocalMedia(): Promise<MediaStream | null> {
    const existing = this.localStream();
    if (existing && existing.active) {
      return existing;
    }
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      this.mediaError.set('El navegador no soporta cámara/micrófono.');
      return null;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      stream.getAudioTracks().forEach((t) => {
        t.enabled = !this.localMicMuted();
      });
      stream.getVideoTracks().forEach((t) => {
        t.enabled = !this.localCamOff();
      });
      this.localStream.set(stream);
      this.localMediaGranted.set(true);
      this.mediaError.set(null);
      return stream;
    } catch {
      this.mediaError.set('Permiso de cámara/micrófono denegado o sin dispositivo.');
      return null;
    }
  }

  stopLocalMedia(): void {
    const stream = this.localStream();
    if (stream) {
      stream.getTracks().forEach((t) => t.stop());
      this.localStream.set(null);
    }
  }

  toggleLocalMic(): void {
    const nextMuted = !this.localMicMuted();
    this.localMicMuted.set(nextMuted);
    this.localStream()
      ?.getAudioTracks()
      .forEach((t) => {
        t.enabled = !nextMuted;
      });
  }

  toggleLocalCam(): void {
    const nextOff = !this.localCamOff();
    this.localCamOff.set(nextOff);
    const stream = this.localStream();
    if (!stream && !nextOff) {
      void this.ensureLocalMedia();
      return;
    }
    stream?.getVideoTracks().forEach((t) => {
      t.enabled = !nextOff;
    });
  }

  dismissRollOverlay(): void {
    this.activeRollOverlay.set(null);
  }

  // ── Dice Rolling ────────────────────────────────────────────────────
  rollDice(options: {
    dieType: DieType;
    quantity: number;
    modifier: number;
    mode: RollMode;
    secretDmOnly: boolean;
  }): DiceRollRecord {
    const sides = Number(options.dieType.slice(1));
    const qty = Math.max(1, Math.min(20, options.quantity));
    const rolls: number[] = [];

    if (options.mode !== 'normal' && qty === 1) {
      rolls.push(this.randomDie(sides), this.randomDie(sides));
    } else {
      for (let i = 0; i < qty; i++) {
        rolls.push(this.randomDie(sides));
      }
    }

    let keptRoll: number;
    if (options.mode === 'advantage' && rolls.length === 2) {
      keptRoll = Math.max(rolls[0], rolls[1]);
    } else if (options.mode === 'disadvantage' && rolls.length === 2) {
      keptRoll = Math.min(rolls[0], rolls[1]);
    } else {
      keptRoll = rolls.reduce((acc, n) => acc + n, 0);
    }

    const total = keptRoll + options.modifier;
    const role = this.currentUserRole();
    const record: DiceRollRecord = {
      id: `roll-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      rollerName: role === 'dm' ? 'DM' : this.currentPlayerName(),
      rollerRole: role,
      dieType: options.dieType,
      quantity: qty,
      modifier: options.modifier,
      mode: options.mode,
      rolls,
      keptRoll,
      total,
      secretDmOnly: options.secretDmOnly && role === 'dm',
      timestamp: Date.now(),
    };

    this.diceHistory.update((history) => [record, ...history].slice(0, 40));
    this.activeRollOverlay.set(record);
    this.logActivity(
      `${record.rollerName} lanzó ${record.quantity > 1 ? record.quantity : ''}${record.dieType} → ${record.total}`,
    );
    this.socket.emit('dice:roll', record);
    return record;
  }

  // ── Realtime Backend & P2P Sync ─────────────────────────────────────
  connectRealtime(roomId: string): void {
    this.setRoomId(roomId);
    this.loadFromStorage(roomId);
    try {
      this.socket.connect();
      this.socketSubs.forEach((s) => s.unsubscribe());
      this.socketSubs = [
        this.socket.on<RoomState>('room:state').subscribe((state) => {
          this.roomStateService.setRoomState(state);
          if (state.sessionMeta?.name) {
            this.updateRoomConfig({ name: state.sessionMeta.name });
          }
          if (state.activityLog?.length) {
            this.activityLog.set(state.activityLog);
          }
        }),
        this.socket.on<SessionStatePayload>('session:state').subscribe((session) => {
          this.roomStateService.setSessionState(session);
        }),
        this.socket.on<{ tokenId: string; x: number; y: number }>('token:move').subscribe((ev) => {
          this.updateToken(ev.tokenId, { gridX: ev.x, gridY: ev.y });
        }),
        this.socket.on<VttToken>('token:add').subscribe((tok) => {
          if (!this.tokens().some((t) => t.id === tok.id)) {
            this.tokens.update((list) => [...list, tok]);
          }
        }),
        this.socket
          .on<{ tokenId: string; patch: Partial<VttToken> }>('token:update')
          .subscribe((ev) => {
            this.updateToken(ev.tokenId, ev.patch);
          }),
        this.socket.on<{ tokenId: string }>('token:remove').subscribe((ev) => {
          this.removeToken(ev.tokenId);
        }),
        this.socket.on<{ cells: string[] }>('fog:update').subscribe((ev) => {
          this.foggedCells.set(new Set(ev.cells ?? []));
          if ((ev.cells ?? []).length > 0) {
            this.fogEnabled.set(true);
          }
        }),
        this.socket.on<ScreenReaction>('reaction:trigger').subscribe((react) => {
          this.activeReaction.set(react);
        }),
        this.socket.on<RoomNote>('note:add').subscribe((note) => {
          if (!this.notes().some((n) => n.id === note.id)) {
            this.notes.update((list) => [note, ...list]);
          }
        }),
      ];
      this.socket.emit('room:join', {
        roomId,
        role: this.currentUserRole(),
        playerName: this.currentPlayerName(),
      });
      void this.peerService
        .initialize(`${roomId}-${Date.now().toString(36)}`)
        .catch(() => undefined);
    } catch {
      // Offline / local mode remains active
    }
  }

  saveToStorage(): void {
    if (typeof localStorage === 'undefined') return;
    const roomId = this.roomConfig().roomId;
    try {
      localStorage.setItem(`d20.vtt.room.${roomId}`, this.exportCampaignJson());
    } catch {
      // ignore storage quota errors
    }
  }

  loadFromStorage(roomId: string): void {
    if (typeof localStorage === 'undefined') return;
    const raw = localStorage.getItem(`d20.vtt.room.${roomId}`);
    if (raw) {
      this.importCampaignJson(raw);
    }
  }

  exportCampaignJson(): string {
    return JSON.stringify(
      {
        version: 1,
        roomConfig: this.roomConfig(),
        mapConfig: this.mapConfig(),
        gridConfig: this.gridConfig(),
        measurementEnabled: this.measurementEnabled(),
        fogEnabled: this.fogEnabled(),
        foggedCells: Array.from(this.foggedCells()),
        tokens: this.tokens(),
        notes: this.notes(),
        combatRound: this.combatRound(),
        combatOrder: this.combatOrder(),
      },
      null,
      2,
    );
  }

  importCampaignJson(raw: string): boolean {
    try {
      const data = JSON.parse(raw) as Record<string, unknown>;
      if (data['roomConfig'] && typeof data['roomConfig'] === 'object') {
        this.roomConfig.update((prev) => ({ ...prev, ...(data['roomConfig'] as object) }));
      }
      if (data['mapConfig'] && typeof data['mapConfig'] === 'object') {
        this.mapConfig.update((prev) => ({ ...prev, ...(data['mapConfig'] as object) }));
      }
      if (data['gridConfig'] && typeof data['gridConfig'] === 'object') {
        this.gridConfig.update((prev) => ({ ...prev, ...(data['gridConfig'] as object) }));
      }
      if (typeof data['measurementEnabled'] === 'boolean') {
        this.measurementEnabled.set(data['measurementEnabled']);
      }
      if (typeof data['fogEnabled'] === 'boolean') {
        this.fogEnabled.set(data['fogEnabled']);
      }
      if (Array.isArray(data['foggedCells'])) {
        this.foggedCells.set(new Set(data['foggedCells'].map(String)));
      }
      if (Array.isArray(data['tokens'])) {
        this.tokens.set(data['tokens'] as VttToken[]);
      }
      if (Array.isArray(data['notes'])) {
        this.notes.set(data['notes'] as RoomNote[]);
      }
      if (typeof data['combatRound'] === 'number') {
        this.combatRound.set(data['combatRound']);
      }
      if (Array.isArray(data['combatOrder'])) {
        this.combatOrder.set(data['combatOrder'].map(String));
      }
      return true;
    } catch {
      return false;
    }
  }

  disconnectRealtime(): void {
    this.socketSubs.forEach((s) => s.unsubscribe());
    this.socketSubs = [];
    this.socket.disconnect();
    this.peerService.disconnect();
    this.roomStateService.clear();
  }

  rotateToken(tokenId: string, deltaDeg: number): void {
    const tok = this.tokens().find((t) => t.id === tokenId);
    if (!tok) return;
    const nextRot = ((tok.rotation ?? 0) + deltaDeg + 360) % 360;
    this.updateToken(tokenId, { rotation: nextRot });
    this.socket.emit('token:rotate', { tokenId, rotation: nextRot });
  }

  logActivity(text: string): void {
    this.activityLog.update((list) =>
      [{ id: `act-${Date.now().toString(36)}`, text, ts: Date.now() }, ...list].slice(0, 50),
    );
  }

  triggerReaction(emoji: string, label: string): void {
    const id = `react-${Date.now()}`;
    const by = this.currentUserRole() === 'dm' ? 'DM' : this.currentPlayerName();
    const payload = { id, emoji, label, by };
    this.activeReaction.set(payload);
    this.logActivity(`${by} reaccionó: ${emoji} ${label}`);
    this.socket.emit('reaction:trigger', payload);
    setTimeout(() => {
      if (this.activeReaction()?.id === id) {
        this.activeReaction.set(null);
      }
    }, 2600);
  }

  // ── Notes ───────────────────────────────────────────────────────────
  addNote(title: string, content: string, dmOnly: boolean): void {
    const cleanTitle = title.trim();
    const cleanContent = content.trim();
    if (!cleanTitle || !cleanContent) return;

    const role = this.currentUserRole();
    const author = role === 'dm' ? `DM ${this.currentPlayerName()}` : this.currentPlayerName();
    const note: RoomNote = {
      id: `note-${Date.now().toString(36)}`,
      title: cleanTitle,
      content: cleanContent,
      author,
      dmOnly: dmOnly && role === 'dm',
      updatedAt: Date.now(),
    };
    this.notes.update((list) => [note, ...list]);
    this.socket.emit('note:add', note);
    this.saveToStorage();
  }

  private randomDie(sides: number): number {
    return Math.floor(Math.random() * sides) + 1;
  }
}
