import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core';

import { SessionStoreService } from '../../core/services/session-store.service';
import { TokenAvatarComponent } from '../../shared/components/token-avatar/token-avatar.component';
import { YoutubeMapPlayerComponent } from '../../shared/components/youtube-map-player/youtube-map-player.component';
import { MapFilterMode, VttToken } from '../../types/vtt';
import { CombatTrackerComponent } from './combat-tracker.component';

@Component({
  selector: 'app-battlemap-canvas',
  imports: [TokenAvatarComponent, YoutubeMapPlayerComponent, CombatTrackerComponent],
  template: `
    <div
      #boardViewport
      (wheel)="onWheel($event)"
      class="relative flex-1 overflow-hidden bg-slate-950 select-none"
      [style.perspective]="store.boardViewMode() === '3d' ? '1100px' : 'none'"
    >
      <!-- Layer Contextual Sub-Toolbar -->
      @if (placingToken(); as pTok) {
        <div
          class="absolute top-3 left-1/2 z-40 flex -translate-x-1/2 items-center gap-2 rounded-full border border-emerald-500/60 bg-slate-950/95 px-3.5 py-1.5 text-xs text-emerald-300 shadow-xl backdrop-blur"
        >
          <span class="material-symbols-outlined text-[15px]">add_location_alt</span>
          <span
            >Haz clic en una casilla para colocar a <strong>{{ pTok.name }}</strong></span
          >
          <button
            type="button"
            (click)="store.cancelPlacingToken()"
            class="rounded-full bg-slate-800 px-2.5 py-0.5 text-[11px] text-slate-200 hover:bg-slate-700"
          >
            Cancelar
          </button>
        </div>
      } @else if (store.activeLayer() === 'tokens') {
        <div
          class="absolute top-3 left-1/2 z-40 flex -translate-x-1/2 items-center gap-2 rounded-full border border-slate-700/90 bg-slate-950/90 px-3 py-1 text-xs shadow-xl backdrop-blur"
        >
          @if (placeableTokenId(); as pid) {
            <button
              type="button"
              (click)="store.startPlacingToken(pid)"
              class="flex items-center gap-1 rounded-full bg-emerald-600/20 px-2.5 py-0.5 text-[11px] font-medium text-emerald-300 hover:bg-emerald-600/30"
            >
              <span class="material-symbols-outlined text-[14px]">add_location_alt</span>
              Colocar ficha
            </button>
          }
          <button
            type="button"
            (click)="spawnPlayerToken()"
            class="flex items-center gap-1 rounded-full bg-slate-800 px-2.5 py-0.5 text-[11px] font-medium text-slate-200 hover:bg-slate-700"
          >
            + Nueva ficha
          </button>
        </div>
      } @else if (store.activeLayer() === 'dibujo') {
        <div
          class="absolute top-3 left-1/2 z-40 flex flex-wrap -translate-x-1/2 items-center gap-2 rounded-full border border-slate-700/90 bg-slate-950/90 px-3 py-1.5 text-xs shadow-xl backdrop-blur"
        >
          <div class="flex items-center gap-1 rounded-full bg-slate-900 p-0.5 text-[10px]">
            <button
              type="button"
              (click)="store.drawShape.set('freehand')"
              class="rounded-full px-2 py-0.5"
              [class.bg-slate-700]="store.drawShape() === 'freehand'"
              [class.text-white]="store.drawShape() === 'freehand'"
              [class.text-slate-400]="store.drawShape() !== 'freehand'"
            >
              Trazo
            </button>
            <button
              type="button"
              (click)="store.drawShape.set('circle')"
              class="rounded-full px-2 py-0.5"
              [class.bg-slate-700]="store.drawShape() === 'circle'"
              [class.text-white]="store.drawShape() === 'circle'"
              [class.text-slate-400]="store.drawShape() !== 'circle'"
            >
              Esfera AoE
            </button>
            <button
              type="button"
              (click)="store.drawShape.set('square')"
              class="rounded-full px-2 py-0.5"
              [class.bg-slate-700]="store.drawShape() === 'square'"
              [class.text-white]="store.drawShape() === 'square'"
              [class.text-slate-400]="store.drawShape() !== 'square'"
            >
              Cuadro AoE
            </button>
          </div>
          @for (c of drawColors; track c) {
            <button
              type="button"
              (click)="store.drawColor.set(c)"
              [attr.aria-label]="'Color ' + c"
              class="h-4 w-4 rounded-full border transition-transform"
              [style.background-color]="c"
              [class.scale-125]="store.drawColor() === c"
              [class.border-white]="store.drawColor() === c"
              [class.border-slate-700]="store.drawColor() !== c"
            ></button>
          }
          <button
            type="button"
            (click)="store.undoLastDrawing()"
            class="rounded bg-slate-800 px-2 py-0.5 text-[11px] text-slate-200 hover:bg-slate-700"
          >
            Deshacer
          </button>
          <button
            type="button"
            (click)="store.clearDrawings()"
            class="rounded bg-slate-800 px-2 py-0.5 text-[11px] text-slate-200 hover:bg-slate-700"
          >
            Limpiar
          </button>
        </div>
      } @else if (store.activeLayer() === 'filtros') {
        <div
          class="absolute top-3 left-1/2 z-40 flex -translate-x-1/2 items-center gap-1.5 rounded-full border border-slate-700/90 bg-slate-950/90 px-3 py-1 text-xs shadow-xl backdrop-blur"
        >
          @for (f of filterOptions; track f.id) {
            <button
              type="button"
              (click)="store.mapFilter.set(f.id)"
              class="rounded-full px-2.5 py-0.5 text-[11px] font-medium transition-colors"
              [class.bg-violet-600]="store.mapFilter() === f.id"
              [class.text-white]="store.mapFilter() === f.id"
              [class.text-slate-300]="store.mapFilter() !== f.id"
            >
              {{ f.label }}
            </button>
          }
        </div>
      } @else if (store.activeLayer() === 'medir') {
        <div
          class="absolute top-3 left-1/2 z-40 flex -translate-x-1/2 items-center gap-2 rounded-full border border-emerald-500/40 bg-slate-950/90 px-3 py-1 text-[11px] text-emerald-300 shadow-xl backdrop-blur"
        >
          <span>Arrastra sobre el tablero para medir distancia</span>
          <button
            type="button"
            (click)="store.setMeasurement(null)"
            class="rounded bg-slate-800 px-2 py-0.5 text-slate-200 hover:bg-slate-700"
          >
            Limpiar
          </button>
        </div>
      } @else if (store.activeLayer() === 'dm' && store.currentUserRole() === 'dm') {
        <div
          class="absolute top-3 left-1/2 z-40 flex flex-wrap -translate-x-1/2 items-center gap-1.5 rounded-full border border-amber-500/40 bg-slate-950/90 px-3 py-1 text-[11px] text-amber-300 shadow-xl backdrop-blur"
        >
          <button
            type="button"
            (click)="store.fogEnabled.set(!store.fogEnabled())"
            class="rounded px-2 py-0.5 text-slate-200 transition-colors"
            [class.bg-violet-600/40]="store.fogEnabled()"
            [class.text-violet-200]="store.fogEnabled()"
            [class.bg-slate-800]="!store.fogEnabled()"
          >
            Niebla: {{ store.fogEnabled() ? 'ON' : 'OFF' }}
          </button>
          @if (store.fogEnabled()) {
            <button
              type="button"
              (click)="store.fogMode.set(store.fogMode() === 'hide' ? 'reveal' : 'hide')"
              class="rounded bg-slate-800 px-2 py-0.5 text-slate-200 hover:bg-slate-700"
            >
              {{ store.fogMode() === 'hide' ? 'Pincel: Ocultar' : 'Pincel: Revelar' }}
            </button>
            <button
              type="button"
              (click)="store.coverAllFog()"
              class="rounded bg-slate-800 px-2 py-0.5 text-slate-200 hover:bg-slate-700"
            >
              Cubrir todo
            </button>
            <button
              type="button"
              (click)="store.clearAllFog()"
              class="rounded bg-slate-800 px-2 py-0.5 text-slate-200 hover:bg-slate-700"
            >
              Revelar todo
            </button>
          }
          <button
            type="button"
            (click)="store.setMeasurementEnabled(!store.measurementEnabled())"
            class="rounded px-2 py-0.5 text-slate-200 transition-colors"
            [class.bg-emerald-600/30]="store.measurementEnabled()"
            [class.text-emerald-200]="store.measurementEnabled()"
            [class.bg-slate-800]="!store.measurementEnabled()"
          >
            Medida: {{ store.measurementEnabled() ? 'ON' : 'OFF' }}
          </button>
          @if (store.selectedToken(); as sel) {
            <button
              type="button"
              (click)="store.updateToken(sel.id, { hiddenFromPlayers: !sel.hiddenFromPlayers })"
              class="rounded bg-slate-800 px-2 py-0.5 text-slate-200 hover:bg-slate-700"
            >
              {{ sel.hiddenFromPlayers ? 'Mostrar ' + sel.name : 'Ocultar ' + sel.name }}
            </button>
          }
        </div>
      }

      <!-- Transformed Board Stage -->
      <div
        #boardStage
        (pointerdown)="onStagePointerDown($event)"
        (pointermove)="onPointerMove($event)"
        (pointerup)="onPointerUp($event)"
        class="relative h-full w-full origin-center transition-transform duration-150"
        [class.cursor-crosshair]="
          store.placingTokenId() !== null ||
          store.activeLayer() === 'medir' ||
          store.activeLayer() === 'dibujo'
        "
        [class.cursor-grab]="store.activeLayer() === 'mapa' && !isPanning()"
        [class.cursor-grabbing]="isPanning()"
        [style.transform]="stageTransform()"
        [style.transform-style]="store.boardViewMode() === '3d' ? 'preserve-3d' : 'flat'"
      >
        <!-- Background Map: Image OR YouTube -->
        @if (store.mapConfig().sourceType === 'youtube' && store.mapConfig().youtubeVideoId) {
          <app-youtube-map-player
            class="absolute inset-0 block h-full w-full"
            [style.filter]="mapCssFilter()"
            [videoId]="store.mapConfig().youtubeVideoId"
            [playing]="store.mapConfig().youtubePlaying"
            [loop]="store.mapConfig().youtubeLoop"
            [muted]="store.mapConfig().youtubeMuted"
            [volume]="store.mapConfig().youtubeVolume"
          />
        } @else {
          <img
            [src]="store.mapConfig().imageUrl"
            alt="Mapa táctico de la mesa"
            draggable="false"
            class="pointer-events-none absolute inset-0 h-full w-full object-cover"
            [style.filter]="mapCssFilter()"
            [style.opacity]="store.mapConfig().opacity / 100"
            [style.transform]="
              'translate(' +
              store.mapConfig().offsetX +
              'px, ' +
              store.mapConfig().offsetY +
              'px) scale(' +
              store.mapConfig().imageScale / 100 +
              ')'
            "
          />
        }

        <!-- Grid Overlay -->
        <div
          class="pointer-events-none absolute inset-0 grid"
          [style.grid-template-columns]="
            'repeat(' + store.gridConfig().columns + ', minmax(0, 1fr))'
          "
          [style.grid-template-rows]="'repeat(' + store.gridConfig().rows + ', minmax(0, 1fr))'"
          [style.opacity]="store.gridConfig().opacity / 100"
        >
          @for (cell of gridCells(); track cell) {
            <div
              class="border border-slate-200/35"
              [class.rounded-full]="store.gridConfig().type === 'hex'"
            ></div>
          }
        </div>

        <!-- Tactical Drawings & AoE Layer -->
        <svg
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          class="pointer-events-none absolute inset-0 h-full w-full"
        >
          @for (stroke of store.drawings(); track stroke.id) {
            @if (stroke.shape === 'circle' && stroke.cx !== undefined && stroke.cy !== undefined) {
              <circle
                [attr.cx]="stroke.cx"
                [attr.cy]="stroke.cy"
                [attr.r]="stroke.radius ?? 8"
                [attr.fill]="stroke.color + '26'"
                [attr.stroke]="stroke.color"
                stroke-width="0.45"
                stroke-dasharray="1.2 0.8"
              />
            } @else if (
              stroke.shape === 'square' && stroke.cx !== undefined && stroke.cy !== undefined
            ) {
              <rect
                [attr.x]="stroke.cx - (stroke.radius ?? 8)"
                [attr.y]="stroke.cy - (stroke.radius ?? 8)"
                [attr.width]="(stroke.radius ?? 8) * 2"
                [attr.height]="(stroke.radius ?? 8) * 2"
                [attr.fill]="stroke.color + '26'"
                [attr.stroke]="stroke.color"
                stroke-width="0.45"
                stroke-dasharray="1.2 0.8"
              />
            } @else {
              <polyline
                [attr.points]="stroke.points"
                fill="none"
                [attr.stroke]="stroke.color"
                stroke-width="0.45"
                stroke-linecap="round"
                stroke-linejoin="round"
              />
            }
          }
          @if (activeStrokePoints()) {
            <polyline
              [attr.points]="activeStrokePoints()"
              fill="none"
              [attr.stroke]="store.drawColor()"
              stroke-width="0.45"
              stroke-linecap="round"
              stroke-linejoin="round"
            />
          }
        </svg>

        <!-- Fog of War Overlay -->
        @if (store.fogEnabled()) {
          <div
            class="pointer-events-none absolute inset-0 z-35 grid"
            [style.grid-template-columns]="
              'repeat(' + store.gridConfig().columns + ', minmax(0, 1fr))'
            "
            [style.grid-template-rows]="'repeat(' + store.gridConfig().rows + ', minmax(0, 1fr))'"
          >
            @for (cellKey of fogGridKeys(); track cellKey) {
              @if (store.foggedCells().has(cellKey)) {
                <div
                  [class.bg-slate-950/65]="store.currentUserRole() === 'dm'"
                  [class.bg-slate-950]="store.currentUserRole() !== 'dm'"
                ></div>
              } @else {
                <div></div>
              }
            }
          </div>
        }

        <!-- Target Cell Highlight when Placing or Dragging -->
        @if (hoverCell(); as hc) {
          <div
            class="pointer-events-none absolute border-2 border-emerald-400/80 bg-emerald-400/15"
            [style.left.%]="(hc.x / store.gridConfig().columns) * 100"
            [style.top.%]="(hc.y / store.gridConfig().rows) * 100"
            [style.width.%]="100 / store.gridConfig().columns"
            [style.height.%]="100 / store.gridConfig().rows"
          ></div>
        }

        <!-- Measurement Line SVG (only when DM enabled) -->
        @if (store.measurementEnabled() && store.activeMeasurement(); as m) {
          <svg
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            class="pointer-events-none absolute inset-0 h-full w-full"
          >
            <path
              [attr.d]="measurementPath(m.fromX, m.fromY, m.toX, m.toY)"
              fill="none"
              stroke="#34d399"
              stroke-width="0.45"
              stroke-dasharray="1.4 1.1"
            />
          </svg>

          <div
            class="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 rounded-full border border-emerald-400/50 bg-emerald-950/90 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-emerald-300 shadow-lg"
            [style.left.%]="measurementMidX(m.fromX, m.toX)"
            [style.top.%]="measurementMidY(m.fromY, m.toY)"
          >
            {{ m.meters }}m / {{ m.feet }} pies
          </div>
        }

        <!-- Ping Marker -->
        @if (store.activePing(); as ping) {
          <div
            class="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2"
            [style.left.%]="cellCenterX(ping.gridX)"
            [style.top.%]="cellCenterY(ping.gridY)"
          >
            <span
              class="block h-12 w-12 animate-ping rounded-full border-2 opacity-75"
              [style.border-color]="ping.color"
            ></span>
          </div>
        }

        <!-- 3D-Styled Standee Tokens -->
        @for (tok of store.visibleTokens(); track tok.id) {
          @let isSelected = store.selectedTokenId() === tok.id;
          <div
            (pointerdown)="onTokenPointerDown($event, tok)"
            (click)="$event.stopPropagation(); store.selectedTokenId.set(tok.id)"
            class="group absolute -translate-x-1/2 -translate-y-1/2 cursor-grab active:cursor-grabbing"
            [class.opacity-50]="tok.hiddenFromPlayers"
            [style.left.%]="cellCenterX(tok.gridX)"
            [style.top.%]="cellCenterY(tok.gridY)"
            [style.z-index]="isSelected ? 30 : 20"
            [style.transform-style]="store.boardViewMode() === '3d' ? 'preserve-3d' : 'flat'"
            [style.transform]="'translate(-50%, -50%)'"
          >
            <div
              class="relative flex flex-col items-center transition-transform duration-150"
              [style.transform-style]="store.boardViewMode() === '3d' ? 'preserve-3d' : 'flat'"
              [class.scale-110]="isSelected"
            >
              <div
                class="relative flex items-center justify-center transition-all"
                [style.transform-style]="store.boardViewMode() === '3d' ? 'preserve-3d' : 'flat'"
              >
                <app-token-avatar
                  variant="standee"
                  [name]="tok.name"
                  [model]="tok.model3d"
                  [accentColor]="tok.accentColor"
                  [bgColor]="tok.avatarBg"
                  [size]="tokenPixelSize(tok)"
                  [facingDeg]="tok.rotation ?? 0"
                  [is3d]="store.boardViewMode() === '3d'"
                />
              </div>

              <!-- Floating Nameplate + Quick Actions (anchored below circular base) -->
              <div
                class="pointer-events-auto absolute top-full left-1/2 mt-1 flex flex-col items-center"
                [style.transform]="
                  store.boardViewMode() === '3d'
                    ? 'translateX(-50%) rotateX(-28deg) translateZ(10px)'
                    : 'translateX(-50%)'
                "
              >
                @if (isSelected) {
                  <div
                    (pointerdown)="$event.stopPropagation()"
                    (click)="$event.stopPropagation()"
                    class="mb-1 flex items-center gap-1 rounded-full border border-slate-700 bg-slate-950/95 px-2 py-0.5 text-[10px] text-slate-200 shadow-lg"
                  >
                    <button
                      type="button"
                      (click)="store.rotateToken(tok.id, -45)"
                      title="Rotar -45°"
                      class="px-1 hover:text-amber-300"
                    >
                      ↺
                    </button>
                    <button
                      type="button"
                      (click)="store.rotateToken(tok.id, 45)"
                      title="Rotar +45°"
                      class="px-1 hover:text-amber-300"
                    >
                      ↻
                    </button>
                    @if (store.currentUserRole() === 'dm') {
                      <span class="text-slate-600">|</span>
                      <button
                        type="button"
                        (click)="store.updateToken(tok.id, { hp: Math.max(0, tok.hp - 1) })"
                        class="px-1 text-rose-300 hover:text-rose-200"
                      >
                        −1
                      </button>
                      <button
                        type="button"
                        (click)="store.updateToken(tok.id, { hp: Math.min(tok.maxHp, tok.hp + 1) })"
                        class="px-1 text-emerald-300 hover:text-emerald-200"
                      >
                        +1
                      </button>
                    }
                  </div>
                }

                <div
                  class="min-w-[96px] rounded-lg border border-slate-700/90 bg-slate-950/92 px-2 py-1 text-center shadow-xl backdrop-blur"
                >
                  <div class="text-[11px] font-semibold text-slate-100">
                    {{ tok.name }}
                  </div>
                  <div class="text-[10px] text-slate-300">
                    @if (tok.type === 'pc') {
                      Nvl {{ tok.level }} |
                    }
                    HP {{ tok.hp }}/{{ tok.maxHp }}
                  </div>
                  <div class="mt-1 h-1 overflow-hidden rounded-full bg-slate-800">
                    <div
                      class="h-full rounded-full"
                      [class.bg-emerald-500]="tok.type === 'pc'"
                      [class.bg-rose-500]="tok.type === 'npc'"
                      [style.width.%]="Math.max(0, Math.min(100, (tok.hp / tok.maxHp) * 100))"
                    ></div>
                  </div>
                </div>

                @if (tok.conditions.includes('Haste')) {
                  <span
                    class="mt-1 rounded-full border border-emerald-500/40 bg-slate-950/90 px-2 py-0.5 text-[9px] font-medium text-emerald-300"
                  >
                    Haste
                  </span>
                }
              </div>
            </div>
          </div>
        }
      </div>

      <!-- Screen Reaction Overlay -->
      @if (store.activeReaction(); as react) {
        <div
          class="pointer-events-none absolute top-14 left-1/2 z-40 flex -translate-x-1/2 animate-bounce items-center gap-2 rounded-full border border-amber-400/50 bg-slate-950/95 px-4 py-2 text-sm font-semibold text-amber-200 shadow-2xl"
        >
          <span class="text-lg">{{ react.emoji }}</span>
          <span>{{ react.by }}: {{ react.label }}</span>
        </div>
      }

      <!-- Floating Combat Tracker at Bottom Center -->
      <div class="pointer-events-none absolute inset-x-4 bottom-3 z-40">
        <app-combat-tracker />
      </div>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BattlemapCanvasComponent {
  readonly store = inject(SessionStoreService);
  protected readonly Math = Math;

  readonly drawColors = ['#f59e0b', '#ef4444', '#10b981', '#3b82f6', '#a855f7'];
  readonly filterOptions: { id: MapFilterMode; label: string }[] = [
    { id: 'none', label: 'Normal' },
    { id: 'night', label: 'Noche' },
    { id: 'sepia', label: 'Pergamino' },
    { id: 'arcane', label: 'Arcano' },
  ];

  private readonly boardViewport = viewChild<ElementRef<HTMLDivElement>>('boardViewport');
  private readonly boardStage = viewChild<ElementRef<HTMLDivElement>>('boardStage');
  private readonly draggingToken = signal<VttToken | null>(null);
  private dragOrigin: { x: number; y: number } | null = null;
  readonly hoverCell = signal<{ x: number; y: number } | null>(null);
  private readonly measuringFrom = signal<{ x: number; y: number } | null>(null);
  readonly isPanning = signal(false);
  readonly activeStrokePoints = signal('');
  private lastPanClient: { x: number; y: number } | null = null;

  readonly placingToken = computed(() => {
    const id = this.store.placingTokenId();
    return id ? (this.store.tokens().find((t) => t.id === id) ?? null) : null;
  });

  readonly placeableTokenId = computed(
    () =>
      this.store.claimedTokenId() ??
      this.store.selectedTokenId() ??
      this.store.pcTokens()[0]?.id ??
      null,
  );

  readonly gridCells = computed(() => {
    const g = this.store.gridConfig();
    return Array.from({ length: Math.min(500, g.columns * g.rows) }, (_, i) => i);
  });

  readonly fogGridKeys = computed(() => {
    const g = this.store.gridConfig();
    const keys: string[] = [];
    for (let y = 0; y < g.rows; y++) {
      for (let x = 0; x < g.columns; x++) {
        keys.push(`${x},${y}`);
      }
    }
    return keys;
  });

  readonly mapCssFilter = computed(() => {
    switch (this.store.mapFilter()) {
      case 'night':
        return 'brightness(0.55) contrast(1.15) saturate(0.75) hue-rotate(190deg)';
      case 'sepia':
        return 'sepia(0.65) contrast(1.05)';
      case 'arcane':
        return 'hue-rotate(250deg) saturate(1.25) brightness(0.85)';
      default:
        return 'none';
    }
  });

  readonly stageTransform = computed(() => {
    const base = `translate(${this.store.panX()}px, ${this.store.panY()}px) scale(${this.store.zoom() / 100})`;
    return this.store.boardViewMode() === '3d' ? `${base} rotateX(44deg)` : base;
  });

  tokenPixelSize(tok: VttToken): number {
    if (tok.baseSize === '3x3') return 72;
    if (tok.baseSize === '2x2') return 58;
    return 46;
  }

  cellCenterX(gridX: number): number {
    const cols = this.store.gridConfig().columns;
    return ((gridX + 0.5) / cols) * 100;
  }

  cellCenterY(gridY: number): number {
    const rows = this.store.gridConfig().rows;
    return ((gridY + 0.5) / rows) * 100;
  }

  measurementPath(x1: number, y1: number, x2: number, y2: number): string {
    const sx = this.cellCenterX(x1);
    const sy = this.cellCenterY(y1);
    const ex = this.cellCenterX(x2);
    const ey = this.cellCenterY(y2);
    const cx = (sx + ex) / 2;
    const cy = Math.min(sy, ey) - 6;
    return `M ${sx} ${sy} Q ${cx} ${cy} ${ex} ${ey}`;
  }

  measurementMidX(x1: number, x2: number): number {
    return (this.cellCenterX(x1) + this.cellCenterX(x2)) / 2;
  }

  measurementMidY(y1: number, y2: number): number {
    return (this.cellCenterY(y1) + this.cellCenterY(y2)) / 2 - 4;
  }

  onWheel(event: WheelEvent): void {
    event.preventDefault();
    const delta = event.deltaY < 0 ? 8 : -8;
    this.store.setZoom(this.store.zoom() + delta);
  }

  onTokenPointerDown(event: PointerEvent, token: VttToken): void {
    event.stopPropagation();
    event.preventDefault();
    this.store.selectedTokenId.set(token.id);
    this.draggingToken.set(token);
    this.dragOrigin = { x: token.gridX, y: token.gridY };
    this.hoverCell.set({ x: token.gridX, y: token.gridY });
    this.boardStage()?.nativeElement.setPointerCapture?.(event.pointerId);
  }

  onStagePointerDown(event: PointerEvent): void {
    if (this.store.placingTokenId()) {
      const cell = this.pointerToGrid(event);
      if (cell) {
        this.store.placeTokenAt(cell.x, cell.y);
      }
      this.hoverCell.set(null);
      return;
    }

    const layer = this.store.activeLayer();
    if (layer === 'dibujo') {
      const pt = this.pointerToPercent(event);
      if (pt) {
        const shape = this.store.drawShape();
        if (shape === 'circle' || shape === 'square') {
          this.store.addDrawingShape({
            shape,
            color: this.store.drawColor(),
            points: '',
            cx: pt.x,
            cy: pt.y,
            radius: 10,
          });
        } else {
          this.activeStrokePoints.set(`${pt.x.toFixed(2)},${pt.y.toFixed(2)}`);
        }
      }
      return;
    }

    if (layer === 'medir') {
      const cell = this.pointerToGrid(event);
      if (cell) {
        this.measuringFrom.set(cell);
        this.store.setMeasurement({
          fromX: cell.x,
          fromY: cell.y,
          toX: cell.x,
          toY: cell.y,
          meters: 0,
          feet: 0,
        });
      }
      return;
    }

    if (layer === 'dm') {
      const cell = this.pointerToGrid(event);
      if (cell) {
        if (this.store.fogEnabled()) {
          this.store.setFogCell(cell.x, cell.y, this.store.fogMode() === 'hide');
        } else {
          this.store.triggerPing(cell.x, cell.y);
        }
      }
      return;
    }

    if (layer === 'mapa') {
      this.isPanning.set(true);
      this.lastPanClient = { x: event.clientX, y: event.clientY };
    }
  }

  onPointerMove(event: PointerEvent): void {
    if (this.store.placingTokenId()) {
      this.hoverCell.set(this.pointerToGrid(event));
      return;
    }

    const tok = this.draggingToken();
    if (tok) {
      const cell = this.pointerToGrid(event);
      if (!cell) return;
      this.hoverCell.set(cell);
      this.store.moveToken(tok.id, cell.x, cell.y);

      if (this.store.measurementEnabled() && this.dragOrigin) {
        const squares = Math.max(
          Math.abs(cell.x - this.dragOrigin.x),
          Math.abs(cell.y - this.dragOrigin.y),
        );
        const feet = squares * 5;
        this.store.setMeasurement({
          fromX: this.dragOrigin.x,
          fromY: this.dragOrigin.y,
          toX: cell.x,
          toY: cell.y,
          meters: Math.round(feet * 0.3 * 10) / 10,
          feet,
        });
      }
      return;
    }

    if (this.activeStrokePoints()) {
      const pt = this.pointerToPercent(event);
      if (pt) {
        this.activeStrokePoints.update((prev) => `${prev} ${pt.x.toFixed(2)},${pt.y.toFixed(2)}`);
      }
      return;
    }

    const from = this.measuringFrom();
    if (from) {
      const cell = this.pointerToGrid(event);
      if (cell) {
        const squares = Math.max(Math.abs(cell.x - from.x), Math.abs(cell.y - from.y));
        const feet = squares * 5;
        this.store.setMeasurement({
          fromX: from.x,
          fromY: from.y,
          toX: cell.x,
          toY: cell.y,
          meters: Math.round(feet * 0.3 * 10) / 10,
          feet,
        });
      }
      return;
    }

    if (this.isPanning() && this.lastPanClient) {
      const dx = event.clientX - this.lastPanClient.x;
      const dy = event.clientY - this.lastPanClient.y;
      this.lastPanClient = { x: event.clientX, y: event.clientY };
      this.store.panBy(dx, dy);
    }
  }

  onPointerUp(event: PointerEvent): void {
    const tok = this.draggingToken();
    if (tok) {
      const cell = this.pointerToGrid(event);
      if (cell) {
        this.store.moveToken(tok.id, cell.x, cell.y);
      }
      this.draggingToken.set(null);
      this.dragOrigin = null;
      this.hoverCell.set(null);
      try {
        this.boardStage()?.nativeElement.releasePointerCapture?.(event.pointerId);
      } catch {
        // ignore if pointer was not captured
      }
    }

    if (this.activeStrokePoints()) {
      this.store.addDrawingStroke(this.activeStrokePoints());
      this.activeStrokePoints.set('');
    }

    this.measuringFrom.set(null);
    this.isPanning.set(false);
    this.lastPanClient = null;
  }

  spawnPlayerToken(): void {
    const owner = this.store.currentPlayerName();
    const label = `${owner} (Ficha)`;
    this.store.addToken({
      type: 'pc',
      name: label,
      roleClass: 'Aventurero',
      level: 1,
      hp: 15,
      maxHp: 15,
      ac: 14,
      initiativeMod: 2,
      conditions: [],
      baseSize: '1x1',
      model3d: 'rogue-elf',
      accentColor: '#10b981',
      avatarBg: '#16342b',
      gridX: 7,
      gridY: 4,
      claimedByPlayer: owner,
      availability: 'in_use',
    });
    const created = this.store.tokens()[this.store.tokens().length - 1];
    if (created) {
      this.store.startPlacingToken(created.id);
    }
  }

  private pointerToGrid(event: MouseEvent | PointerEvent): { x: number; y: number } | null {
    const rel = this.pointerToPercent(event);
    if (!rel) return null;
    const g = this.store.gridConfig();
    return {
      x: Math.max(0, Math.min(g.columns - 1, Math.floor((rel.x / 100) * g.columns))),
      y: Math.max(0, Math.min(g.rows - 1, Math.floor((rel.y / 100) * g.rows))),
    };
  }

  private pointerToPercent(event: MouseEvent | PointerEvent): { x: number; y: number } | null {
    const vp = this.boardViewport()?.nativeElement;
    if (!vp) return null;
    const rect = vp.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;

    const scale = this.store.zoom() / 100;
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;

    const untransformedX = (event.clientX - cx - this.store.panX()) / scale + rect.width / 2;
    const untransformedY = (event.clientY - cy - this.store.panY()) / scale + rect.height / 2;

    return {
      x: Math.max(0, Math.min(100, (untransformedX / rect.width) * 100)),
      y: Math.max(0, Math.min(100, (untransformedY / rect.height) * 100)),
    };
  }
}
