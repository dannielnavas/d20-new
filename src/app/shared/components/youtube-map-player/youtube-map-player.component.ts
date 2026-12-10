import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  effect,
  inject,
  input,
  viewChild,
} from '@angular/core';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';

@Component({
  selector: 'app-youtube-map-player',
  template: `
    @if (safeUrl(); as url) {
      <div class="relative h-full w-full overflow-hidden bg-slate-950">
        <iframe
          #ytFrame
          class="h-full w-full border-0"
          [class.pointer-events-none]="!interactive()"
          [src]="url"
          title="Mapa animado de YouTube"
          allow="autoplay; encrypted-media; picture-in-picture"
          allowfullscreen
        ></iframe>
      </div>
    } @else {
      <div
        class="flex h-full w-full items-center justify-center bg-slate-950/90 text-xs text-slate-400"
      >
        Ingresa una URL válida de YouTube para previsualizar el mapa animado
      </div>
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class YoutubeMapPlayerComponent {
  private readonly sanitizer = inject(DomSanitizer);

  readonly videoId = input<string>('');
  readonly playing = input<boolean>(true);
  readonly loop = input<boolean>(true);
  readonly muted = input<boolean>(true);
  readonly volume = input<number>(35);
  readonly interactive = input<boolean>(false);

  private readonly iframeRef = viewChild<ElementRef<HTMLIFrameElement>>('ytFrame');

  readonly safeUrl = computed<SafeResourceUrl | null>(() => {
    const id = this.videoId().trim();
    if (!id) return null;
    const params = new URLSearchParams({
      enablejsapi: '1',
      autoplay: this.playing() ? '1' : '0',
      mute: this.muted() ? '1' : '0',
      loop: this.loop() ? '1' : '0',
      playlist: id,
      controls: this.interactive() ? '1' : '0',
      rel: '0',
      modestbranding: '1',
    });
    return this.sanitizer.bypassSecurityTrustResourceUrl(
      `https://www.youtube.com/embed/${encodeURIComponent(id)}?${params.toString()}`,
    );
  });

  constructor() {
    effect(() => {
      const frame = this.iframeRef()?.nativeElement;
      if (!frame?.contentWindow) return;

      this.postCommand(frame, this.playing() ? 'playVideo' : 'pauseVideo');
      this.postCommand(frame, this.muted() ? 'mute' : 'unMute');
      this.postCommand(frame, 'setVolume', [Math.max(0, Math.min(100, this.volume()))]);
    });
  }

  private postCommand(frame: HTMLIFrameElement, func: string, args: unknown[] = []): void {
    frame.contentWindow?.postMessage(
      JSON.stringify({ event: 'command', func, args }),
      'https://www.youtube.com',
    );
  }
}
