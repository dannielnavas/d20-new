import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { SessionStoreService } from '../../core/services/session-store.service';
import { DiscordService } from '../../services/discord.service';
import { BattlemapCanvasComponent } from './battlemap-canvas.component';
import { Dice3dOverlayComponent } from './dice-3d-overlay.component';
import { DiceDrawerComponent } from './dice-drawer.component';
import { EntitiesSidebarComponent } from './entities-sidebar.component';
import { TableSettingsModalComponent } from './table-settings-modal.component';
import { TableTopbarComponent } from './table-topbar.component';
import { VideoStripComponent } from './video-strip.component';

@Component({
  selector: 'app-game-table',
  host: {
    '(window:keydown)': 'onKeyDown($event)',
  },
  imports: [
    TableTopbarComponent,
    VideoStripComponent,
    EntitiesSidebarComponent,
    BattlemapCanvasComponent,
    DiceDrawerComponent,
    Dice3dOverlayComponent,
    TableSettingsModalComponent,
  ],
  template: `
    <div class="flex h-screen w-screen flex-col overflow-hidden bg-slate-950 text-slate-100">
      <app-table-topbar (openSettings)="openModal($event)" />

      @if (discordService.isActivity()) {
        <div
          class="flex items-center justify-between border-b border-indigo-500/30 bg-indigo-950/50 px-3 py-1 text-[11px] text-indigo-200"
        >
          <span
            >Modo Discord Activity activo ({{
              discordService.participants().length
            }}
            participantes)</span
          >
          <button
            type="button"
            (click)="discordService.leaveActivity()"
            class="rounded bg-indigo-500/20 px-2 py-0.5 text-[10px] hover:bg-indigo-500/30"
          >
            Salir de actividad
          </button>
        </div>
      }

      <div class="flex min-h-0 flex-1 overflow-hidden">
        <div class="flex min-w-0 flex-1 flex-col overflow-hidden">
          <app-video-strip />
          <main class="flex min-h-0 flex-1 overflow-hidden">
            <app-entities-sidebar (openCreateCharacter)="openModal('crear')" />
            <app-battlemap-canvas class="flex min-w-0 flex-1" />
          </main>
        </div>

        <app-dice-drawer />
      </div>

      <app-dice-3d-overlay />

      @if (settingsOpen()) {
        <app-table-settings-modal (closed)="settingsOpen.set(false)" />
      }
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GameTableComponent {
  private readonly store = inject(SessionStoreService);
  readonly discordService = inject(DiscordService);
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);

  readonly settingsOpen = signal(false);
  private readonly settingsModal = viewChild(TableSettingsModalComponent);

  constructor() {
    this.route.paramMap.pipe(takeUntilDestroyed()).subscribe((params) => {
      const id = params.get('roomId');
      if (id) {
        this.store.connectRealtime(id);
      }
    });

    this.destroyRef.onDestroy(() => {
      this.store.saveToStorage();
      this.store.disconnectRealtime();
    });
  }

  openModal(tab: 'mapa' | 'grid' | 'crear'): void {
    this.settingsOpen.set(true);
    setTimeout(() => {
      this.settingsModal()?.activeTab.set(tab);
    });
  }

  onKeyDown(event: KeyboardEvent): void {
    const tag = (event.target as HTMLElement | null)?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') {
      return;
    }

    if (event.key === 'Escape') {
      this.store.cancelPlacingToken();
      this.store.dismissRollOverlay();
      this.settingsOpen.set(false);
      return;
    }

    if (event.key === 'r' || event.key === 'R') {
      const selId = this.store.selectedTokenId();
      if (selId) {
        this.store.rotateToken(selId, event.shiftKey ? -45 : 45);
      }
      return;
    }

    if (event.key === '+' || event.key === '=') {
      this.store.setZoom(this.store.zoom() + 10);
      return;
    }

    if (event.key === '-') {
      this.store.setZoom(this.store.zoom() - 10);
      return;
    }

    if (
      event.code === 'Space' &&
      this.store.currentUserRole() === 'dm' &&
      this.store.combatTrackerVisible()
    ) {
      event.preventDefault();
      this.store.nextTurn();
    }
  }
}
