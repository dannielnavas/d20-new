import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  inject,
  signal,
} from '@angular/core';

import { SessionStoreService } from '../../core/services/session-store.service';
import { PeerService } from '../../services/peer.service';
import { VideoParticipant } from '../../types/vtt';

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
        <div class="flex flex-wrap items-center gap-2.5">
          @for (p of store.participants(); track p.id; let isLast = $last) {
            @let stream = streamFor(p);
            @let isLocal = isLocalParticipant(p);
            @let camOff = isLocal ? store.localCamOff() : p.isCameraOff;
            @let micOff = isLocal ? store.localMicMuted() : p.isMuted;
            @let speaking = isSpeaking(p);

            <div
              class="relative h-24 w-52 shrink-0 overflow-hidden rounded-lg border bg-slate-900 transition-colors"
              [class.border-emerald-500]="speaking"
              [class.ring-1]="speaking"
              [class.ring-emerald-500/40]="speaking"
              [class.border-slate-800]="!speaking"
            >
              <!-- Live Video Feed when stream is available -->
              @if (stream && !camOff) {
                <video
                  autoplay
                  playsinline
                  [muted]="isLocal"
                  [srcObject]="stream"
                  class="h-full w-full object-cover"
                  [class.-scale-x-100]="isLocal"
                ></video>
              } @else {
                <!-- Fallback Avatar / Enable Camera Prompt -->
                <div
                  class="flex h-full w-full flex-col items-center justify-center gap-1"
                  [style.background]="
                    'radial-gradient(circle at 50% 35%, ' + p.avatarColor + '2e 0%, #0f172a 75%)'
                  "
                >
                  <div
                    class="flex h-10 w-10 items-center justify-center rounded-full border-2 text-xs font-bold text-slate-100 shadow"
                    [style.border-color]="p.avatarColor"
                    [style.background-color]="'#1e293b'"
                  >
                    {{ p.playerName.slice(0, 2).toUpperCase() }}
                  </div>
                  @if (isLocal && !camOff) {
                    <button
                      type="button"
                      (click)="enableLocalCamera()"
                      class="rounded bg-slate-950/80 px-2 py-0.5 text-[10px] font-medium text-emerald-300 hover:bg-slate-800"
                    >
                      Activar cámara
                    </button>
                  }
                </div>
              }

              <!-- Top-left Role / Speaking Indicator -->
              @if (p.role === 'dm') {
                <span
                  class="absolute top-1.5 left-1.5 rounded bg-amber-500 px-1.5 py-0.5 text-[10px] font-bold text-slate-950"
                >
                  DM
                </span>
              } @else if (speaking) {
                <span
                  class="absolute top-1.5 left-1.5 flex h-5 w-5 items-center justify-center rounded bg-emerald-500/20 text-emerald-400"
                >
                  <span class="material-symbols-outlined text-[14px]">graphic_eq</span>
                </span>
              }

              <!-- Top-right "Ocultar cámaras" & Devices button on last card -->
              @if (isLast) {
                <div class="absolute top-1.5 right-1.5 flex items-center gap-1">
                  <button
                    type="button"
                    (click)="devicesOpen.set(!devicesOpen())"
                    title="Configurar cámara y micrófono"
                    class="flex items-center justify-center rounded-md border border-slate-700/80 bg-slate-950/85 p-1 text-slate-200 backdrop-blur hover:border-slate-600"
                  >
                    <span class="material-symbols-outlined text-[12px]">tune</span>
                  </button>
                  <button
                    type="button"
                    (click)="store.toggleHideCameras()"
                    class="flex items-center gap-1 rounded-md border border-slate-700/80 bg-slate-950/85 px-2 py-0.5 text-[10px] font-medium text-slate-200 backdrop-blur hover:border-slate-600"
                  >
                    <span class="material-symbols-outlined text-[12px]">visibility_off</span>
                    Ocultar cámaras
                  </button>
                </div>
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
                    (click)="onToggleMic(p)"
                    [attr.aria-label]="'Silenciar a ' + p.playerName"
                    class="rounded p-0.5 text-slate-300 hover:bg-slate-800"
                    [class.text-rose-400]="micOff"
                  >
                    <span class="material-symbols-outlined text-[13px]">
                      {{ micOff ? 'mic_off' : 'mic' }}
                    </span>
                  </button>
                  <button
                    type="button"
                    (click)="onToggleCam(p)"
                    [attr.aria-label]="'Cámara de ' + p.playerName"
                    class="rounded p-0.5 text-slate-300 hover:bg-slate-800"
                    [class.text-rose-400]="camOff"
                  >
                    <span class="material-symbols-outlined text-[13px]">
                      {{ camOff ? 'videocam_off' : 'videocam' }}
                    </span>
                  </button>
                </div>
              </div>
            </div>
          }
        </div>

        @if (devicesOpen()) {
          <div
            class="mt-2 flex flex-wrap items-center gap-3 rounded-lg border border-slate-800 bg-slate-900/95 px-3 py-2 text-xs text-slate-200"
          >
            <label class="flex items-center gap-1.5">
              <span class="text-slate-400">Cámara:</span>
              <select
                (change)="onCameraChange($event)"
                class="rounded border border-slate-700 bg-slate-950 px-2 py-1 text-[11px] text-slate-200"
              >
                @for (cam of peerService.availableCameras(); track cam.deviceId) {
                  <option
                    [value]="cam.deviceId"
                    [selected]="peerService.selectedCameraId() === cam.deviceId"
                  >
                    {{ cam.label || 'Cámara ' + ($index + 1) }}
                  </option>
                }
              </select>
            </label>
            <label class="flex items-center gap-1.5">
              <span class="text-slate-400">Micrófono:</span>
              <select
                (change)="onMicChange($event)"
                class="rounded border border-slate-700 bg-slate-950 px-2 py-1 text-[11px] text-slate-200"
              >
                @for (mic of peerService.availableMicrophones(); track mic.deviceId) {
                  <option
                    [value]="mic.deviceId"
                    [selected]="peerService.selectedMicrophoneId() === mic.deviceId"
                  >
                    {{ mic.label || 'Micrófono ' + ($index + 1) }}
                  </option>
                }
              </select>
            </label>
          </div>
        }
      </section>
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class VideoStripComponent {
  readonly store = inject(SessionStoreService);
  readonly peerService = inject(PeerService);
  private readonly destroyRef = inject(DestroyRef);
  readonly devicesOpen = signal(false);

  readonly localParticipantId = computed(() => 'local-user');

  constructor() {
    void this.store.ensureLocalMedia();
    void this.peerService.updateAvailableDevices();
    this.destroyRef.onDestroy(() => {
      this.store.stopLocalMedia();
    });
  }

  isSpeaking(p: VideoParticipant): boolean {
    return p.isSpeaking || this.peerService.speakingPeers().has(p.id);
  }

  isLocalParticipant(p: VideoParticipant): boolean {
    return p.id === this.localParticipantId();
  }

  streamFor(p: VideoParticipant): MediaStream | null {
    if (this.isLocalParticipant(p)) {
      return this.store.localStream() ?? this.peerService.localStream();
    }
    return this.peerService.remoteStreams().get(p.id) ?? null;
  }

  enableLocalCamera(): void {
    if (this.store.localCamOff()) {
      this.store.toggleLocalCam();
    } else {
      void this.store.ensureLocalMedia();
    }
  }

  onToggleMic(p: VideoParticipant): void {
    if (this.isLocalParticipant(p)) {
      this.store.toggleLocalMic();
    } else {
      this.store.toggleParticipantMute(p.id);
    }
  }

  onToggleCam(p: VideoParticipant): void {
    if (this.isLocalParticipant(p)) {
      this.store.toggleLocalCam();
    } else {
      this.store.toggleParticipantCamera(p.id);
    }
  }

  onCameraChange(event: Event): void {
    const id = (event.target as HTMLSelectElement).value;
    if (id) {
      void this.peerService.setCamera(id);
    }
  }

  onMicChange(event: Event): void {
    const id = (event.target as HTMLSelectElement).value;
    if (id) {
      void this.peerService.setMicrophone(id);
    }
  }
}
