import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';

import { SessionStoreService } from '../../core/services/session-store.service';
import { ImageUploadService } from '../../services/image-upload.service';
import { YoutubeMapPlayerComponent } from '../../shared/components/youtube-map-player/youtube-map-player.component';
import { extractYoutubeVideoId } from '../../shared/utils/youtube.util';
import { GridType, MapSourceType } from '../../types/vtt';

@Component({
  selector: 'app-dm-map-config',
  imports: [FormsModule, YoutubeMapPlayerComponent],
  template: `
    <div class="grid gap-6 lg:grid-cols-12">
      <!-- Controls -->
      <div class="space-y-5 rounded-xl border border-slate-800 bg-slate-900/80 p-6 lg:col-span-5">
        <div class="border-b border-slate-800 pb-4">
          <h2 class="font-display text-lg font-semibold text-slate-100">
            Fuente del Mapa & Cuadrícula
          </h2>
          <p class="mt-1 text-xs text-slate-400">
            Elige una imagen táctica o un video animado de YouTube sincronizado con los jugadores.
          </p>
        </div>

        <!-- Source Mode Toggle -->
        <div class="grid grid-cols-2 gap-2 rounded-lg border border-slate-800 bg-slate-950 p-1">
          <button
            type="button"
            (click)="setSourceType('image')"
            class="rounded-md px-3 py-2 text-xs font-medium transition-colors"
            [class.bg-slate-800]="store.mapConfig().sourceType === 'image'"
            [class.text-slate-100]="store.mapConfig().sourceType === 'image'"
            [class.text-slate-400]="store.mapConfig().sourceType !== 'image'"
          >
            Imagen (JPG / PNG / WEBP)
          </button>
          <button
            type="button"
            (click)="setSourceType('youtube')"
            class="rounded-md px-3 py-2 text-xs font-medium transition-colors"
            [class.bg-slate-800]="store.mapConfig().sourceType === 'youtube'"
            [class.text-rose-400]="store.mapConfig().sourceType === 'youtube'"
            [class.text-slate-400]="store.mapConfig().sourceType !== 'youtube'"
          >
            Video de YouTube
          </button>
        </div>

        @if (store.mapConfig().sourceType === 'image') {
          <div class="space-y-4">
            <div>
              <label for="map-image-url" class="mb-1.5 block text-xs font-medium text-slate-300">
                URL de la imagen
              </label>
              <input
                id="map-image-url"
                type="url"
                [ngModel]="store.mapConfig().imageUrl"
                (ngModelChange)="store.updateMapConfig({ imageUrl: $event })"
                placeholder="https://..."
                class="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-slate-100 focus:border-amber-500 focus:outline-none"
              />
            </div>

            <div>
              <label class="mb-1.5 block text-xs font-medium text-slate-300">
                Cargar archivo local
              </label>
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                (change)="onLocalImageSelected($event)"
                class="block w-full cursor-pointer rounded-lg border border-dashed border-slate-700 bg-slate-950 px-3 py-2 text-xs text-slate-400 file:mr-3 file:rounded-md file:border-0 file:bg-slate-800 file:px-3 file:py-1 file:text-xs file:font-medium file:text-slate-200"
              />
              @if (uploadError()) {
                <p class="mt-1 text-xs text-rose-400">{{ uploadError() }}</p>
              }
            </div>

            <div class="grid grid-cols-2 gap-3">
              <div>
                <label class="mb-1 flex justify-between text-xs text-slate-400">
                  <span>Escala</span>
                  <span class="font-mono text-slate-200">{{ store.mapConfig().imageScale }}%</span>
                </label>
                <input
                  type="range"
                  min="50"
                  max="200"
                  [ngModel]="store.mapConfig().imageScale"
                  (ngModelChange)="store.updateMapConfig({ imageScale: +$event })"
                  class="w-full accent-amber-500"
                />
              </div>
              <div>
                <label class="mb-1 flex justify-between text-xs text-slate-400">
                  <span>Opacidad</span>
                  <span class="font-mono text-slate-200">{{ store.mapConfig().opacity }}%</span>
                </label>
                <input
                  type="range"
                  min="20"
                  max="100"
                  [ngModel]="store.mapConfig().opacity"
                  (ngModelChange)="store.updateMapConfig({ opacity: +$event })"
                  class="w-full accent-amber-500"
                />
              </div>
            </div>

            <div class="grid grid-cols-2 gap-3">
              <div>
                <label class="mb-1 block text-xs text-slate-400">Offset X (px)</label>
                <input
                  type="number"
                  [ngModel]="store.mapConfig().offsetX"
                  (ngModelChange)="store.updateMapConfig({ offsetX: +$event })"
                  class="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-slate-100"
                />
              </div>
              <div>
                <label class="mb-1 block text-xs text-slate-400">Offset Y (px)</label>
                <input
                  type="number"
                  [ngModel]="store.mapConfig().offsetY"
                  (ngModelChange)="store.updateMapConfig({ offsetY: +$event })"
                  class="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-slate-100"
                />
              </div>
            </div>
          </div>
        } @else {
          <div class="space-y-4">
            <div>
              <label for="yt-url" class="mb-1.5 block text-xs font-medium text-slate-300">
                URL de YouTube
              </label>
              <input
                id="yt-url"
                type="url"
                [ngModel]="store.mapConfig().youtubeUrl"
                (ngModelChange)="onYoutubeUrlChange($event)"
                placeholder="https://www.youtube.com/watch?v=..."
                class="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-slate-100 focus:border-amber-500 focus:outline-none"
              />
              @if (store.mapConfig().youtubeVideoId) {
                <p class="mt-1 font-mono text-[11px] text-emerald-400">
                  ID detectado: {{ store.mapConfig().youtubeVideoId }}
                </p>
              } @else if (store.mapConfig().youtubeUrl) {
                <p class="mt-1 text-xs text-rose-400">No se pudo extraer un videoId válido.</p>
              }
            </div>

            <div class="flex flex-wrap items-center gap-2">
              <button
                type="button"
                (click)="
                  store.updateMapConfig({ youtubePlaying: !store.mapConfig().youtubePlaying })
                "
                class="rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-slate-600"
              >
                {{ store.mapConfig().youtubePlaying ? 'Pausar' : 'Reproducir' }}
              </button>
              <button
                type="button"
                (click)="store.updateMapConfig({ youtubeLoop: !store.mapConfig().youtubeLoop })"
                class="rounded-lg border px-3 py-1.5 text-xs font-medium"
                [class.border-emerald-500/40]="store.mapConfig().youtubeLoop"
                [class.bg-emerald-500/10]="store.mapConfig().youtubeLoop"
                [class.text-emerald-300]="store.mapConfig().youtubeLoop"
                [class.border-slate-700]="!store.mapConfig().youtubeLoop"
                [class.text-slate-400]="!store.mapConfig().youtubeLoop"
              >
                Loop {{ store.mapConfig().youtubeLoop ? 'ON' : 'OFF' }}
              </button>
              <button
                type="button"
                (click)="store.updateMapConfig({ youtubeMuted: !store.mapConfig().youtubeMuted })"
                class="rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200"
              >
                {{ store.mapConfig().youtubeMuted ? 'Silenciado' : 'Audio activo' }}
              </button>
            </div>

            <div>
              <label class="mb-1 flex justify-between text-xs text-slate-400">
                <span>Volumen sincronizado</span>
                <span class="font-mono text-slate-200">{{ store.mapConfig().youtubeVolume }}%</span>
              </label>
              <input
                type="range"
                min="0"
                max="100"
                [ngModel]="store.mapConfig().youtubeVolume"
                (ngModelChange)="store.updateMapConfig({ youtubeVolume: +$event })"
                class="w-full accent-amber-500"
              />
            </div>
          </div>
        }

        <!-- Grid Configuration -->
        <div class="space-y-3 border-t border-slate-800 pt-4">
          <div class="flex items-center justify-between">
            <h3 class="text-xs font-semibold tracking-wider text-slate-300 uppercase">
              Cuadrícula (Grid)
            </h3>
            <div class="flex items-center gap-4">
              <label class="flex cursor-pointer items-center gap-2 text-xs text-slate-300">
                <input
                  type="checkbox"
                  [ngModel]="store.measurementEnabled()"
                  (ngModelChange)="store.setMeasurementEnabled($event)"
                  class="accent-emerald-500"
                />
                Medición de distancia
              </label>
              <label class="flex cursor-pointer items-center gap-2 text-xs text-slate-300">
                <input
                  type="checkbox"
                  [ngModel]="store.gridConfig().snapToGrid"
                  (ngModelChange)="store.updateGridConfig({ snapToGrid: $event })"
                  class="accent-emerald-500"
                />
                Snap-to-grid
              </label>
            </div>
          </div>

          <div class="grid grid-cols-2 gap-2">
            <button
              type="button"
              (click)="setGridType('square')"
              class="rounded-lg border px-3 py-1.5 text-xs font-medium"
              [class.border-amber-500/50]="store.gridConfig().type === 'square'"
              [class.bg-amber-500/10]="store.gridConfig().type === 'square'"
              [class.text-amber-300]="store.gridConfig().type === 'square'"
              [class.border-slate-800]="store.gridConfig().type !== 'square'"
              [class.text-slate-400]="store.gridConfig().type !== 'square'"
            >
              Cuadrada
            </button>
            <button
              type="button"
              (click)="setGridType('hex')"
              class="rounded-lg border px-3 py-1.5 text-xs font-medium"
              [class.border-amber-500/50]="store.gridConfig().type === 'hex'"
              [class.bg-amber-500/10]="store.gridConfig().type === 'hex'"
              [class.text-amber-300]="store.gridConfig().type === 'hex'"
              [class.border-slate-800]="store.gridConfig().type !== 'hex'"
              [class.text-slate-400]="store.gridConfig().type !== 'hex'"
            >
              Hexagonal
            </button>
          </div>

          <div class="grid grid-cols-3 gap-2">
            <div>
              <label class="mb-1 block text-[11px] text-slate-400">Columnas</label>
              <input
                type="number"
                min="6"
                max="36"
                [ngModel]="store.gridConfig().columns"
                (ngModelChange)="store.updateGridConfig({ columns: +$event })"
                class="w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-slate-100"
              />
            </div>
            <div>
              <label class="mb-1 block text-[11px] text-slate-400">Filas</label>
              <input
                type="number"
                min="6"
                max="24"
                [ngModel]="store.gridConfig().rows"
                (ngModelChange)="store.updateGridConfig({ rows: +$event })"
                class="w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-slate-100"
              />
            </div>
            <div>
              <label class="mb-1 block text-[11px] text-slate-400">Opacidad (%)</label>
              <input
                type="number"
                min="0"
                max="100"
                [ngModel]="store.gridConfig().opacity"
                (ngModelChange)="store.updateGridConfig({ opacity: +$event })"
                class="w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-slate-100"
              />
            </div>
          </div>
        </div>
      </div>

      <!-- Live Preview -->
      <div
        class="flex flex-col rounded-xl border border-slate-800 bg-slate-900/80 p-4 lg:col-span-7"
      >
        <div class="mb-3 flex items-center justify-between">
          <span class="text-xs font-medium text-slate-300">Vista previa del tablero</span>
          <span class="font-mono text-[11px] text-slate-400">
            {{ store.gridConfig().columns }} × {{ store.gridConfig().rows }} ({{
              store.gridConfig().type
            }})
          </span>
        </div>

        <div
          class="relative min-h-[380px] flex-1 overflow-hidden rounded-lg border border-slate-800 bg-slate-950"
        >
          @if (store.mapConfig().sourceType === 'youtube') {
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
              alt="Vista previa del mapa"
              class="h-full w-full object-cover transition-transform duration-150"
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

          <!-- Grid Overlay Preview -->
          <div
            class="pointer-events-none absolute inset-0 grid"
            [style.grid-template-columns]="
              'repeat(' + store.gridConfig().columns + ', minmax(0, 1fr))'
            "
            [style.grid-template-rows]="'repeat(' + store.gridConfig().rows + ', minmax(0, 1fr))'"
            [style.opacity]="store.gridConfig().opacity / 100"
          >
            @for (cell of previewCells(); track cell) {
              <div
                class="border border-slate-300/40"
                [class.rounded-full]="store.gridConfig().type === 'hex'"
              ></div>
            }
          </div>
        </div>
      </div>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DmMapConfigComponent {
  readonly store = inject(SessionStoreService);
  private readonly imageUpload = inject(ImageUploadService);
  readonly uploadError = signal<string | null>(null);
  readonly uploading = signal(false);

  previewCells(): number[] {
    const total = Math.min(400, this.store.gridConfig().columns * this.store.gridConfig().rows);
    return Array.from({ length: total }, (_, idx) => idx);
  }

  setSourceType(sourceType: MapSourceType): void {
    this.store.updateMapConfig({ sourceType });
  }

  setGridType(type: GridType): void {
    this.store.updateGridConfig({ type });
  }

  onYoutubeUrlChange(url: string): void {
    const extracted = extractYoutubeVideoId(url);
    this.store.updateMapConfig({
      youtubeUrl: url,
      youtubeVideoId: extracted ?? '',
    });
  }

  async onLocalImageSelected(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      this.uploadError.set('Solo se permiten imágenes JPG, PNG o WEBP.');
      return;
    }

    this.uploadError.set(null);
    this.uploading.set(true);
    try {
      const uploadedUrl = await this.imageUpload.uploadImage(file, 'maps');
      this.store.updateMapConfig({ imageUrl: uploadedUrl, sourceType: 'image' });
    } catch {
      // Fallback to local FileReader preview when backend upload is unavailable
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          this.store.updateMapConfig({ imageUrl: reader.result, sourceType: 'image' });
        }
      };
      reader.readAsDataURL(file);
    } finally {
      this.uploading.set(false);
    }
  }
}
