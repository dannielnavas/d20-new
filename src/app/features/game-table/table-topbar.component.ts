import { ChangeDetectionStrategy, Component, inject, output, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';

import { SessionStoreService } from '../../core/services/session-store.service';
import { LayerMode } from '../../types/vtt';

interface LayerOption {
  id: LayerMode;
  label: string;
  icon: string;
}

@Component({
  selector: 'app-table-topbar',
  imports: [RouterLink],
  template: `
    <header
      class="flex h-12 shrink-0 items-center justify-between gap-3 border-b border-slate-800/90 bg-slate-950 px-3 text-slate-200"
    >
      <!-- Left: Room Identity & Status -->
      <div class="flex min-w-0 items-center gap-2.5">
        <span class="truncate font-display text-sm font-semibold text-slate-100">
          {{ store.roomConfig().name }}
        </span>

        <span class="flex items-center gap-1.5 text-xs text-emerald-400">
          <span class="h-1.5 w-1.5 rounded-full bg-emerald-400"></span>
          {{ store.isConnected() ? 'Conectado' : 'Sin conexión' }}
        </span>

        <button
          type="button"
          (click)="toggleRolePreview()"
          title="Cambiar vista DM / Jugador para pruebas"
          class="rounded border px-2 py-0.5 text-[10px] font-semibold tracking-wider uppercase transition-colors"
          [class.border-amber-500/40]="store.currentUserRole() === 'dm'"
          [class.bg-amber-500/15]="store.currentUserRole() === 'dm'"
          [class.text-amber-300]="store.currentUserRole() === 'dm'"
          [class.border-emerald-500/40]="store.currentUserRole() === 'player'"
          [class.bg-emerald-500/15]="store.currentUserRole() === 'player'"
          [class.text-emerald-300]="store.currentUserRole() === 'player'"
        >
          {{ store.currentUserRole() === 'dm' ? 'DUNGEON MASTER' : 'JUGADOR' }}
        </button>

        <span class="hidden text-xs text-slate-400 sm:inline">
          • {{ store.playerCount() }} jugadores
        </span>

        <a
          [routerLink]="['/join', store.roomConfig().roomId, 'character-select']"
          class="inline-flex items-center gap-1 rounded border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[11px] font-medium text-emerald-300 transition-colors hover:bg-emerald-500/20"
        >
          <span class="material-symbols-outlined text-[13px]">person</span>
          <span class="hidden sm:inline">
            {{ store.currentUserRole() === 'player' ? 'Cambiar personaje' : 'Elegir personaje' }}
          </span>
        </a>
      </div>

      <!-- Center: Layer Selector -->
      <nav
        aria-label="Capas del tablero"
        class="hidden items-center gap-0.5 rounded-lg border border-slate-800 bg-slate-900/90 p-0.5 lg:flex"
      >
        @for (layer of layers; track layer.id) {
          @if (layer.id !== 'medir' || store.measurementEnabled()) {
            <button
              type="button"
              (click)="store.activeLayer.set(layer.id)"
              class="flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors"
              [class.bg-slate-800]="store.activeLayer() === layer.id"
              [class.text-slate-100]="store.activeLayer() === layer.id"
              [class.text-slate-400]="store.activeLayer() !== layer.id"
              [class.hover:text-slate-200]="store.activeLayer() !== layer.id"
            >
              <span class="material-symbols-outlined text-[15px]">{{ layer.icon }}</span>
              <span>{{ layer.label }}</span>
            </button>
          }
        }
      </nav>

      <!-- Right: Zoom, View, Media & Invite -->
      <div class="flex items-center gap-1.5">
        <!-- Zoom Controls -->
        <div
          class="hidden items-center rounded-lg border border-slate-800 bg-slate-900/80 px-1 py-0.5 md:flex"
        >
          <button
            type="button"
            (click)="store.setZoom(store.zoom() - 10)"
            aria-label="Alejar zoom"
            class="flex h-6 w-6 items-center justify-center rounded text-slate-400 hover:bg-slate-800 hover:text-slate-100"
          >
            −
          </button>
          <span class="w-11 text-center font-mono text-[11px] text-slate-200">
            {{ store.zoom() }}%
          </span>
          <button
            type="button"
            (click)="store.setZoom(store.zoom() + 10)"
            aria-label="Acercar zoom"
            class="flex h-6 w-6 items-center justify-center rounded text-slate-400 hover:bg-slate-800 hover:text-slate-100"
          >
            +
          </button>
        </div>

        <!-- Reactions Quick Bar -->
        <div
          class="hidden items-center gap-0.5 rounded-lg border border-slate-800 bg-slate-900/80 px-1 py-0.5 xl:flex"
        >
          <button
            type="button"
            (click)="store.triggerReaction('⚔️', '¡Ataque!')"
            title="Reacción: Ataque"
            class="rounded px-1.5 py-0.5 text-xs hover:bg-slate-800"
          >
            ⚔️
          </button>
          <button
            type="button"
            (click)="store.triggerReaction('🛡️', '¡Defensa!')"
            title="Reacción: Defensa"
            class="rounded px-1.5 py-0.5 text-xs hover:bg-slate-800"
          >
            🛡️
          </button>
          <button
            type="button"
            (click)="store.triggerReaction('✨', '¡Conjuro!')"
            title="Reacción: Conjuro"
            class="rounded px-1.5 py-0.5 text-xs hover:bg-slate-800"
          >
            ✨
          </button>
        </div>

        <button
          type="button"
          (click)="toggleViewMode()"
          title="Alternar vista 2D / 3D"
          class="flex h-8 items-center gap-1 rounded-lg border px-2 text-[11px] font-semibold transition-colors"
          [class.border-violet-500/50]="store.boardViewMode() === '3d'"
          [class.bg-violet-500/15]="store.boardViewMode() === '3d'"
          [class.text-violet-300]="store.boardViewMode() === '3d'"
          [class.border-slate-800]="store.boardViewMode() !== '3d'"
          [class.bg-slate-900/80]="store.boardViewMode() !== '3d'"
          [class.text-slate-300]="store.boardViewMode() !== '3d'"
        >
          <span>{{ store.boardViewMode().toUpperCase() }}</span>
        </button>

        <button
          type="button"
          (click)="store.resetView()"
          title="Centrar vista"
          aria-label="Centrar vista"
          class="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-800 bg-slate-900/80 text-slate-300 hover:border-slate-700 hover:text-white"
        >
          <span class="material-symbols-outlined text-[16px]">center_focus_strong</span>
        </button>

        <!-- Local Audio / Video -->
        <div
          class="hidden items-center gap-1 rounded-lg border border-slate-800 bg-slate-900/80 p-0.5 sm:flex"
        >
          <button
            type="button"
            (click)="store.toggleLocalCam()"
            [title]="store.localCamOff() ? 'Activar cámara' : 'Apagar cámara'"
            class="flex h-7 w-7 items-center justify-center rounded-md transition-colors"
            [class.bg-rose-500/20]="store.localCamOff()"
            [class.text-rose-300]="store.localCamOff()"
            [class.text-slate-300]="!store.localCamOff()"
          >
            <span class="material-symbols-outlined text-[16px]">
              {{ store.localCamOff() ? 'videocam_off' : 'videocam' }}
            </span>
          </button>
          <button
            type="button"
            (click)="store.toggleLocalMic()"
            [title]="store.localMicMuted() ? 'Activar micrófono' : 'Silenciar micrófono'"
            class="flex h-7 w-7 items-center justify-center rounded-md transition-colors"
            [class.bg-rose-500/20]="store.localMicMuted()"
            [class.text-rose-300]="store.localMicMuted()"
            [class.text-slate-300]="!store.localMicMuted()"
          >
            <span class="material-symbols-outlined text-[16px]">
              {{ store.localMicMuted() ? 'mic_off' : 'mic' }}
            </span>
          </button>
        </div>

        <button
          type="button"
          (click)="openSettings.emit('mapa')"
          title="Configuración de mapa y sala"
          aria-label="Configuración de mapa y sala"
          class="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-800 bg-slate-900/80 text-slate-300 hover:border-amber-500/50 hover:text-amber-300"
        >
          <span class="material-symbols-outlined text-[16px]">settings</span>
        </button>

        <button
          type="button"
          (click)="copyInvite()"
          class="flex h-8 items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-2.5 text-xs font-medium text-slate-200 transition-colors hover:border-slate-600 hover:bg-slate-800"
        >
          <span class="material-symbols-outlined text-[15px]">person_add</span>
          <span>{{ copied() ? 'Copiado' : 'Invitar' }}</span>
        </button>
      </div>
    </header>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TableTopbarComponent {
  readonly store = inject(SessionStoreService);
  private readonly router = inject(Router);
  readonly copied = signal(false);
  readonly openSettings = output<'mapa' | 'grid' | 'crear'>();

  readonly layers: LayerOption[] = [
    { id: 'mapa', label: 'Mapa', icon: 'map' },
    { id: 'tokens', label: 'Tokens', icon: 'person_pin_circle' },
    { id: 'dm', label: 'DM', icon: 'shield_person' },
    { id: 'medir', label: 'Medir', icon: 'straighten' },
    { id: 'dibujo', label: 'Dibujo', icon: 'edit' },
    { id: 'filtros', label: 'Filtros', icon: 'filter_alt' },
  ];

  toggleRolePreview(): void {
    const nextRole = this.store.currentUserRole() === 'dm' ? 'player' : 'dm';
    this.store.setUserRole(nextRole);
    if (nextRole === 'player' && !this.store.claimedTokenId()) {
      void this.router.navigate(['/join', this.store.roomConfig().roomId, 'character-select']);
    }
  }

  toggleViewMode(): void {
    this.store.boardViewMode.set(this.store.boardViewMode() === '2d' ? '3d' : '2d');
  }

  async copyInvite(): Promise<void> {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      await navigator.clipboard.writeText(this.store.inviteUrl()).catch(() => undefined);
    }
    this.copied.set(true);
    setTimeout(() => this.copied.set(false), 1800);
  }
}
