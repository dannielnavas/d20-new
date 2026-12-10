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
import { VttToken } from '../../types/vtt';
import { CombatTrackerComponent } from './combat-tracker.component';

@Component({
  selector: 'app-battlemap-canvas',
  imports: [TokenAvatarComponent, YoutubeMapPlayerComponent, CombatTrackerComponent],
  template: `
    <div class="relative flex-1 overflow-hidden bg-slate-950 select-none">
      <!-- Transformed Board Stage -->
      <div
        #boardStage
        (click)="onStageClick($event)"
        (pointermove)="onPointerMove($event)"
        (pointerup)="onPointerUp($event)"
        class="relative h-full w-full origin-center transition-transform duration-150"
        [style.transform]="
          'translate(' +
          store.panX() +
          'px, ' +
          store.panY() +
          'px) scale(' +
          store.zoom() / 100 +
          ')'
        "
      >
        <!-- Background Map: Image OR YouTube -->
        @if (store.mapConfig().sourceType === 'youtube' && store.mapConfig().youtubeVideoId) {
          <app-youtube-map-player
            class="absolute inset-0 block h-full w-full"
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

        <!-- Measurement Line SVG -->
        @if (store.activeMeasurement(); as m) {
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
            [style.left.%]="cellCenterX(tok.gridX)"
            [style.top.%]="cellCenterY(tok.gridY)"
            [style.z-index]="isSelected ? 30 : 20"
          >
            <!-- Base Ring & Standee Shadow -->
            <div
              class="relative flex flex-col items-center transition-transform duration-150"
              [class.scale-110]="isSelected"
            >
              <div
                class="rounded-full p-1 shadow-[0_10px_20px_rgba(0,0,0,0.75)] transition-all"
                [style.box-shadow]="
                  isSelected
                    ? '0 0 0 2px ' + tok.accentColor + ', 0 0 18px ' + tok.accentColor + '99'
                    : '0 8px 16px rgba(0,0,0,0.75)'
                "
              >
                <app-token-avatar
                  [name]="tok.name"
                  [model]="tok.model3d"
                  [accentColor]="tok.accentColor"
                  [bgColor]="tok.avatarBg"
                  [size]="tokenPixelSize(tok)"
                />
              </div>

              <!-- Floating Nameplate + HP -->
              <div
                class="mt-1.5 min-w-[96px] rounded-lg border border-slate-700/90 bg-slate-950/92 px-2 py-1 text-center shadow-xl backdrop-blur"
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
        }
      </div>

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

  private readonly boardStage = viewChild<ElementRef<HTMLDivElement>>('boardStage');
  private readonly draggingToken = signal<VttToken | null>(null);

  readonly gridCells = computed(() => {
    const g = this.store.gridConfig();
    return Array.from({ length: Math.min(500, g.columns * g.rows) }, (_, i) => i);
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

  onTokenPointerDown(event: PointerEvent, token: VttToken): void {
    event.stopPropagation();
    this.store.selectedTokenId.set(token.id);
    this.draggingToken.set(token);
  }

  onPointerMove(event: PointerEvent): void {
    const tok = this.draggingToken();
    if (!tok) return;
    const cell = this.pointerToGrid(event);
    if (!cell) return;

    const dx = Math.abs(cell.x - tok.gridX);
    const dy = Math.abs(cell.y - tok.gridY);
    const squares = Math.max(dx, dy);
    const feet = squares * 5;
    const meters = Math.round(feet * 0.3 * 10) / 10;

    this.store.setMeasurement({
      fromX: tok.gridX,
      fromY: tok.gridY,
      toX: cell.x,
      toY: cell.y,
      meters,
      feet,
    });
  }

  onPointerUp(event: PointerEvent): void {
    const tok = this.draggingToken();
    if (!tok) return;
    const cell = this.pointerToGrid(event);
    if (cell) {
      this.store.moveToken(tok.id, cell.x, cell.y);
    }
    this.draggingToken.set(null);
  }

  onStageClick(event: MouseEvent): void {
    if (this.store.activeLayer() !== 'medir') return;
    const cell = this.pointerToGrid(event);
    const selected = this.store.selectedToken();
    if (!cell || !selected) return;

    const squares = Math.max(Math.abs(cell.x - selected.gridX), Math.abs(cell.y - selected.gridY));
    const feet = squares * 5;
    this.store.setMeasurement({
      fromX: selected.gridX,
      fromY: selected.gridY,
      toX: cell.x,
      toY: cell.y,
      meters: Math.round(feet * 0.3 * 10) / 10,
      feet,
    });
  }

  private pointerToGrid(event: MouseEvent | PointerEvent): { x: number; y: number } | null {
    const el = this.boardStage()?.nativeElement;
    if (!el) return null;
    const rect = el.getBoundingClientRect();
    const relX = (event.clientX - rect.left) / rect.width;
    const relY = (event.clientY - rect.top) / rect.height;
    const g = this.store.gridConfig();
    return {
      x: Math.max(0, Math.min(g.columns - 1, Math.floor(relX * g.columns))),
      y: Math.max(0, Math.min(g.rows - 1, Math.floor(relY * g.rows))),
    };
  }
}
