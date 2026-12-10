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
        <!-- Top-right Strip Controls (Ocultar cámaras + Dispositivos) -->
        <div class="absolute top-3.5 right-4.5 z-20 flex items-center gap-1.5">
          <button
            type="button"
            (click)="devicesOpen.set(!devicesOpen())"
            title="Configurar cámara y micrófono"
            aria-label="Configurar cámara y micrófono"
            class="flex h-6 w-6 items-center justify-center rounded-md border border-slate-700/70 bg-slate-950/80 text-slate-200 backdrop-blur transition-colors hover:border-slate-500"
          >
            <span class="material-symbols-outlined text-[13px]">tune</span>
          </button>
          <button
            type="button"
            (click)="store.toggleHideCameras()"
            class="flex items-center gap-1.5 rounded-md border border-slate-700/70 bg-slate-950/80 px-2.5 py-1 text-[11px] font-medium text-slate-100 backdrop-blur transition-colors hover:border-slate-500"
          >
            <span class="material-symbols-outlined text-[13px]">visibility_off</span>
            <span>Ocultar cámaras</span>
          </button>
        </div>

        <div class="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5">
          @for (p of store.participants(); track p.id) {
            @let stream = streamFor(p);
            @let isLocal = isLocalParticipant(p);
            @let camOff = isLocal ? store.localCamOff() : p.isCameraOff;
            @let micOff = isLocal ? store.localMicMuted() : p.isMuted;
            @let speaking = isSpeaking(p);

            <div
              class="relative h-28 overflow-hidden rounded-lg border bg-slate-900 transition-all"
              [class.border-emerald-400]="speaking"
              [class.shadow-[0_0_16px_rgba(16,185,129,0.35)]]="speaking"
              [class.border-slate-800/90]="!speaking"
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
                <div
                  class="flex h-full w-full flex-col items-center justify-center gap-1.5"
                  [style.background]="
                    'radial-gradient(circle at 50% 35%, ' + p.avatarColor + '26 0%, #0f172a 75%)'
                  "
                >
                  <div
                    class="flex h-11 w-11 items-center justify-center rounded-full border-2 text-xs font-bold text-slate-100 shadow"
                    [style.border-color]="p.avatarColor"
                    [style.background-color]="'#1e293b'"
                  >
                    {{ p.playerName.slice(0, 2).toUpperCase() }}
                  </div>
                  @if (isLocal && !camOff) {
                    <button
                      type="button"
                      (click)="enableLocalCamera()"
                      class="rounded bg-slate-950/85 px-2.5 py-0.5 text-[10px] font-medium text-emerald-300 hover:bg-slate-800"
                    >
                      Activar cámara
                    </button>
                  }
                </div>
              }

              <!-- Top-left DM Badge or Active Speaker Waveform -->
              @if (p.role === 'dm') {
                <span
                  class="absolute top-2 left-2 rounded bg-amber-500 px-1.5 py-0.5 text-[10px] font-bold tracking-wide text-slate-950 shadow"
                >
                  DM
                </span>
              } @else if (speaking) {
                <span
                  class="absolute top-2 left-2 flex items-center gap-0.5 rounded bg-slate-950/60 px-1.5 py-1 text-emerald-400 backdrop-blur-sm"
                  aria-label="Hablando"
                >
                  <span class="h-1.5 w-0.5 rounded-full bg-emerald-400"></span>
                  <span class="h-3 w-0.5 rounded-full bg-emerald-400"></span>
                  <span class="h-2 w-0.5 rounded-full bg-emerald-400"></span>
                  <span class="h-3.5 w-0.5 rounded-full bg-emerald-400"></span>
                  <span class="h-1.5 w-0.5 rounded-full bg-emerald-400"></span>
                </span>
              }

              <!-- Bottom Gradient Overlay -->
              <div
                class="absolute inset-x-0 bottom-0 flex items-center justify-between bg-gradient-to-t from-black/90 via-black/55 to-transparent px-2.5 pt-4 pb-1.5"
              >
                <div class="flex min-w-0 items-center gap-1.5 text-[11px]">
                  <span
                    class="material-symbols-outlined shrink-0 text-[14px]"
                    [style.color]="p.avatarColor"
                  >
                    {{ roleIcon(p) }}
                  </span>
                  <span class="truncate">
                    <strong class="font-semibold text-white">{{ p.characterName }}</strong>
                    <span class="text-slate-300"> • {{ p.playerName }}</span>
                  </span>
                </div>

                <div class="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    (click)="onToggleMic(p)"
                    [attr.aria-label]="'Silenciar a ' + p.playerName"
                    class="rounded p-0.5 text-slate-200 transition-colors hover:bg-white/10"
                    [class.text-rose-400]="micOff"
                  >
                    <span class="material-symbols-outlined text-[14px]">
                      {{ micOff ? 'mic_off' : 'mic' }}
                    </span>
                  </button>
                  <button
                    type="button"
                    (click)="onToggleCam(p)"
                    [attr.aria-label]="'Cámara de ' + p.playerName"
                    class="rounded p-0.5 text-slate-200 transition-colors hover:bg-white/10"
                    [class.text-rose-400]="camOff"
                  >
                    <span class="material-symbols-outlined text-[14px]">
                      {{ camOff ? 'videocam_off' : 'videocam' }}
                    </span>
                  </button>

                  <!-- Signal Strength Bars -->
                  <div class="flex items-end gap-[2px] pl-0.5" aria-label="Calidad de señal">
                    <span
                      class="h-1.5 w-[2.5px] rounded-full"
                      [class.bg-emerald-400]="p.signalStrength >= 1"
                      [class.bg-slate-600]="p.signalStrength < 1"
                    ></span>
                    <span
                      class="h-2.5 w-[2.5px] rounded-full"
                      [class.bg-emerald-400]="p.signalStrength >= 2"
                      [class.bg-slate-600]="p.signalStrength < 2"
                    ></span>
                    <span
                      class="h-3.5 w-[2.5px] rounded-full"
                      [class.bg-emerald-400]="p.signalStrength >= 3"
                      [class.bg-slate-600]="p.signalStrength < 3"
                    ></span>
                  </div>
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

  isLocalParticipant(p: VideoParticipant): boolean {
    return p.id === this.localParticipantId();
  }

  isSpeaking(p: VideoParticipant): boolean {
    return p.isSpeaking || this.peerService.speakingPeers().has(p.id);
  }

  roleIcon(p: VideoParticipant): string {
    if (p.role === 'dm') return 'crown';
    const name = (p.characterName ?? '').toLowerCase();
    if (name.includes('brynn')) return 'shield';
    if (name.includes('lyra')) return 'auto_fix_high';
    if (name.includes('kaelen')) return 'wb_sunny';
    return 'person';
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
