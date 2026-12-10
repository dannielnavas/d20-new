import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { SessionStoreService } from '../../core/services/session-store.service';

@Component({
  selector: 'app-join-room',
  imports: [FormsModule, RouterLink],
  template: `
    <div class="flex min-h-screen items-center justify-center bg-slate-950 p-6 text-slate-100">
      <div
        class="w-full max-w-lg rounded-2xl border border-slate-800 bg-slate-900/90 p-6 shadow-2xl"
      >
        <div class="mb-5 flex items-center justify-between border-b border-slate-800 pb-4">
          <div>
            <span
              class="rounded border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold tracking-wider text-emerald-300 uppercase"
            >
              Acceso Jugador
            </span>
            <h1 class="mt-1.5 font-display text-xl font-semibold text-slate-100">
              Unirse a {{ store.roomConfig().name }}
            </h1>
          </div>
          <a
            [routerLink]="['/dm/setup', roomId()]"
            class="text-xs text-slate-400 underline-offset-4 hover:text-slate-200 hover:underline"
          >
            Vista DM
          </a>
        </div>

        <div class="space-y-5">
          <div>
            <label for="player-name" class="mb-1.5 block text-xs font-medium text-slate-300">
              Nombre del jugador
            </label>
            <input
              id="player-name"
              type="text"
              [(ngModel)]="playerName"
              placeholder="Ej. Sofía"
              class="w-full rounded-lg border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-slate-100 placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
            />
          </div>

          <div>
            <div class="mb-2 flex items-center justify-between">
              <span class="text-xs font-medium text-slate-300">Configurar Video y Audio</span>
              <button
                type="button"
                (click)="requestMediaPreview()"
                class="text-xs font-medium text-emerald-400 hover:text-emerald-300"
              >
                {{ mediaActive() ? 'Cámara lista' : 'Activar cámara / mic' }}
              </button>
            </div>

            <div
              class="relative aspect-video overflow-hidden rounded-xl border border-slate-800 bg-slate-950"
            >
              <video
                #previewVideo
                autoplay
                muted
                playsinline
                class="h-full w-full object-cover"
                [class.hidden]="!mediaActive() || store.localCamOff()"
              ></video>

              @if (!mediaActive() || store.localCamOff()) {
                <div
                  class="flex h-full w-full flex-col items-center justify-center gap-2 text-center"
                >
                  <div
                    class="flex h-12 w-12 items-center justify-center rounded-full border border-slate-700 bg-slate-900 text-sm font-semibold text-slate-300"
                  >
                    {{ (playerName() || 'J').slice(0, 2).toUpperCase() }}
                  </div>
                  <p class="text-xs text-slate-400">
                    {{ mediaError() || 'Previsualización de cámara desactivada' }}
                  </p>
                </div>
              }

              <div
                class="absolute bottom-3 left-1/2 flex -translate-x-1/2 items-center gap-2 rounded-full border border-slate-700/80 bg-slate-900/90 px-3 py-1.5"
              >
                <button
                  type="button"
                  (click)="store.toggleLocalMic()"
                  class="rounded-full px-2.5 py-1 text-xs font-medium transition-colors"
                  [class.bg-rose-500/20]="store.localMicMuted()"
                  [class.text-rose-300]="store.localMicMuted()"
                  [class.text-slate-200]="!store.localMicMuted()"
                >
                  {{ store.localMicMuted() ? 'Mic OFF' : 'Mic ON' }}
                </button>
                <button
                  type="button"
                  (click)="store.toggleLocalCam()"
                  class="rounded-full px-2.5 py-1 text-xs font-medium transition-colors"
                  [class.bg-rose-500/20]="store.localCamOff()"
                  [class.text-rose-300]="store.localCamOff()"
                  [class.text-slate-200]="!store.localCamOff()"
                >
                  {{ store.localCamOff() ? 'Cam OFF' : 'Cam ON' }}
                </button>
              </div>
            </div>
          </div>

          <button
            type="button"
            [disabled]="!playerName().trim()"
            (click)="continueToCharacterSelect()"
            class="w-full rounded-lg bg-emerald-600 py-3 text-sm font-semibold text-slate-950 transition-colors hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Unirse a la mesa
          </button>
        </div>
      </div>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class JoinRoomComponent {
  readonly store = inject(SessionStoreService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  readonly roomId = signal('06967b');
  readonly playerName = signal('Sofía');
  readonly mediaActive = signal(false);
  readonly mediaError = signal<string | null>(null);

  private readonly videoEl = viewChild<ElementRef<HTMLVideoElement>>('previewVideo');
  private activeStream: MediaStream | null = null;

  constructor() {
    this.store.setUserRole('player');
    this.route.paramMap.pipe(takeUntilDestroyed()).subscribe((params) => {
      const id = params.get('roomId') ?? '06967b';
      this.roomId.set(id);
      this.store.setRoomId(id);
    });

    this.destroyRef.onDestroy(() => {
      this.stopStream();
    });
  }

  async requestMediaPreview(): Promise<void> {
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      this.mediaError.set('Tu navegador no soporta previsualización de cámara/micrófono.');
      return;
    }

    try {
      this.stopStream();
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      this.activeStream = stream;
      this.mediaActive.set(true);
      this.mediaError.set(null);
      this.store.localMediaGranted.set(true);

      const el = this.videoEl()?.nativeElement;
      if (el) {
        el.srcObject = stream;
      }
    } catch {
      this.mediaError.set(
        'Permiso denegado o sin dispositivo disponible. Puedes entrar sin cámara.',
      );
      this.mediaActive.set(false);
    }
  }

  continueToCharacterSelect(): void {
    this.store.setUserRole('player');
    this.store.setPlayerName(this.playerName());
    this.stopStream();
    void this.router.navigate(['/join', this.roomId(), 'character-select']);
  }

  private stopStream(): void {
    this.activeStream?.getTracks().forEach((track) => track.stop());
    this.activeStream = null;
  }
}
