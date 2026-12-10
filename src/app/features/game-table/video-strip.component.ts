import { ChangeDetectionStrategy, Component, inject } from '@angular/core';

import { SessionStoreService } from '../../core/services/session-store.service';

@Component({
  selector: 'app-video-strip',
  template: `
    @if (store.hideCameras()) {
      <div
        class="flex h-8 shrink-0 items-center justify-between border-b border-slate-800/80 bg-slate-950 px-3 text-xs text-slate-400"
      >
        <span>Videollamada minimizada ({{ store.participants().length }} conectados)</span>
        <button
          type="button"
          (click)="store.toggleHideCameras()"
          class="flex items-center gap-1.5 rounded-md border border-slate-800 bg-slate-900 px-2.5 py-0.5 text-[11px] font-medium text-slate-200 hover:border-slate-700"
        >
          <span class="material-symbols-outlined text-[14px]">visibility</span>
          Mostrar cámaras
        </button>
      </div>
    } @else {
      <section
        aria-label="Videollamada de la mesa"
        class="relative shrink-0 border-b border-slate-800/80 bg-slate-950 px-3 py-2"
      >
        <div class="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
          @for (p of store.participants(); track p.id; let isLast = $last) {
            <div
              class="relative h-24 overflow-hidden rounded-lg border bg-slate-900 transition-colors"
              [class.border-emerald-500]="p.isSpeaking"
              [class.ring-1]="p.isSpeaking"
              [class.ring-emerald-500/40]="p.isSpeaking"
              [class.border-slate-800]="!p.isSpeaking"
            >
              <!-- Subtle Studio Portrait / Camera Placeholder -->
              <div
                class="flex h-full w-full items-center justify-center"
                [style.background]="
                  'radial-gradient(circle at 50% 35%, ' + p.avatarColor + '2e 0%, #0f172a 75%)'
                "
              >
                @if (p.isCameraOff) {
                  <div
                    class="flex h-10 w-10 items-center justify-center rounded-full border border-slate-700 bg-slate-950 text-xs font-semibold text-slate-300"
                  >
                    {{ p.playerName.slice(0, 2).toUpperCase() }}
                  </div>
                } @else {
                  <div class="flex flex-col items-center">
                    <div
                      class="flex h-11 w-11 items-center justify-center rounded-full border-2 text-sm font-bold text-slate-100 shadow"
                      [style.border-color]="p.avatarColor"
                      [style.background-color]="'#1e293b'"
                    >
                      {{ p.playerName.slice(0, 2).toUpperCase() }}
                    </div>
                  </div>
                }
              </div>

              <!-- Top-left Role / Speaking Indicator -->
              @if (p.role === 'dm') {
                <span
                  class="absolute top-1.5 left-1.5 rounded bg-amber-500 px-1.5 py-0.5 text-[10px] font-bold text-slate-950"
                >
                  DM
                </span>
              } @else if (p.isSpeaking) {
                <span
                  class="absolute top-1.5 left-1.5 flex h-5 w-5 items-center justify-center rounded bg-emerald-500/20 text-emerald-400"
                >
                  <span class="material-symbols-outlined text-[14px]">graphic_eq</span>
                </span>
              }

              <!-- Top-right "Ocultar cámaras" button on last card -->
              @if (isLast) {
                <button
                  type="button"
                  (click)="store.toggleHideCameras()"
                  class="absolute top-1.5 right-1.5 flex items-center gap-1 rounded-md border border-slate-700/80 bg-slate-950/85 px-2 py-0.5 text-[10px] font-medium text-slate-200 backdrop-blur hover:border-slate-600"
                >
                  <span class="material-symbols-outlined text-[12px]">visibility_off</span>
                  Ocultar cámaras
                </button>
              }

              <!-- Bottom Overlay Bar -->
              <div
                class="absolute inset-x-0 bottom-0 flex items-center justify-between bg-gradient-to-t from-slate-950/95 via-slate-950/70 to-transparent px-2 py-1"
              >
                <div class="flex min-w-0 items-center gap-1.5 text-[11px]">
                  <span
                    class="h-2 w-2 shrink-0 rounded-full"
                    [style.background-color]="p.avatarColor"
                  ></span>
                  <span class="truncate font-medium text-slate-100">
                    {{ p.characterName }} • {{ p.playerName }}
                  </span>
                </div>

                <div class="flex items-center gap-1">
                  <button
                    type="button"
                    (click)="store.toggleParticipantMute(p.id)"
                    [attr.aria-label]="'Silenciar a ' + p.playerName"
                    class="rounded p-0.5 text-slate-300 hover:bg-slate-800"
                    [class.text-rose-400]="p.isMuted"
                  >
                    <span class="material-symbols-outlined text-[13px]">
                      {{ p.isMuted ? 'mic_off' : 'mic' }}
                    </span>
                  </button>
                  <button
                    type="button"
                    (click)="store.toggleParticipantCamera(p.id)"
                    [attr.aria-label]="'Cámara de ' + p.playerName"
                    class="rounded p-0.5 text-slate-300 hover:bg-slate-800"
                    [class.text-rose-400]="p.isCameraOff"
                  >
                    <span class="material-symbols-outlined text-[13px]">
                      {{ p.isCameraOff ? 'videocam_off' : 'videocam' }}
                    </span>
                  </button>
                </div>
              </div>
            </div>
          }
        </div>
      </section>
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class VideoStripComponent {
  readonly store = inject(SessionStoreService);
}
