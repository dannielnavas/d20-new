import { ChangeDetectionStrategy, Component, DestroyRef, inject } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { SessionStoreService } from '../../core/services/session-store.service';
import { BattlemapCanvasComponent } from './battlemap-canvas.component';
import { Dice3dOverlayComponent } from './dice-3d-overlay.component';
import { DiceDrawerComponent } from './dice-drawer.component';
import { EntitiesSidebarComponent } from './entities-sidebar.component';
import { TableTopbarComponent } from './table-topbar.component';
import { VideoStripComponent } from './video-strip.component';

@Component({
  selector: 'app-game-table',
  imports: [
    TableTopbarComponent,
    VideoStripComponent,
    EntitiesSidebarComponent,
    BattlemapCanvasComponent,
    DiceDrawerComponent,
    Dice3dOverlayComponent,
  ],
  template: `
    <div class="flex h-screen w-screen flex-col overflow-hidden bg-slate-950 text-slate-100">
      <app-table-topbar />
      <app-video-strip />

      <main class="flex min-h-0 flex-1 overflow-hidden">
        <app-entities-sidebar />
        <app-battlemap-canvas class="flex min-w-0 flex-1" />
        <app-dice-drawer />
      </main>

      <app-dice-3d-overlay />
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GameTableComponent {
  private readonly store = inject(SessionStoreService);
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);

  constructor() {
    this.route.paramMap.pipe(takeUntilDestroyed()).subscribe((params) => {
      const id = params.get('roomId');
      if (id) {
        this.store.connectRealtime(id);
      }
    });

    this.destroyRef.onDestroy(() => {
      this.store.disconnectRealtime();
    });
  }
}
