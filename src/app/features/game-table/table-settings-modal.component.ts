import { ChangeDetectionStrategy, Component, inject, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';

import { SessionStoreService } from '../../core/services/session-store.service';
import { ImageUploadService } from '../../services/image-upload.service';
import { YoutubeMapPlayerComponent } from '../../shared/components/youtube-map-player/youtube-map-player.component';
import { RaceCategory, TOKEN_CATALOG, TokenCatalogEntry } from '../../shared/data/token-catalog';
import { extractYoutubeVideoId } from '../../shared/utils/youtube.util';
import { GridType, MapSourceType, MiniatureModel, TokenBaseSize } from '../../types/vtt';

type SettingsTab = 'mapa' | 'grid' | 'crear';

@Component({
  selector: 'app-table-settings-modal',
  imports: [FormsModule, RouterLink, YoutubeMapPlayerComponent],
  template: `
    <div
      role="dialog"
      aria-label="Configuración de la mesa"
      (click)="closed.emit()"
      class="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm"
    >
      <div
        (click)="$event.stopPropagation()"
        class="flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-700 bg-slate-900 text-slate-100 shadow-2xl"
      >
        <!-- Header -->
        <header class="flex items-center justify-between border-b border-slate-800 px-5 py-3.5">
          <div>
            <h2 class="font-display text-base font-semibold text-slate-100">
              Configuración de Mesa y Mapa
            </h2>
            <p class="text-xs text-slate-400">{{ store.roomConfig().name }}</p>
          </div>
          <button
            type="button"
            (click)="closed.emit()"
            aria-label="Cerrar configuración"
            class="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <span class="material-symbols-outlined text-[18px]">close</span>
          </button>
        </header>

        <!-- Tabs -->
        <div class="grid grid-cols-3 gap-1 border-b border-slate-800 bg-slate-950/60 px-5 py-2">
          <button
            type="button"
            (click)="activeTab.set('mapa')"
            class="rounded-lg py-1.5 text-xs font-medium transition-colors"
            [class.bg-slate-800]="activeTab() === 'mapa'"
            [class.text-amber-300]="activeTab() === 'mapa'"
            [class.text-slate-400]="activeTab() !== 'mapa'"
          >
            Mapa (Imagen / YouTube)
          </button>
          <button
            type="button"
            (click)="activeTab.set('grid')"
            class="rounded-lg py-1.5 text-xs font-medium transition-colors"
            [class.bg-slate-800]="activeTab() === 'grid'"
            [class.text-amber-300]="activeTab() === 'grid'"
            [class.text-slate-400]="activeTab() !== 'grid'"
          >
            Cuadrícula y Reglas
          </button>
          <button
            type="button"
            (click)="activeTab.set('crear')"
            class="rounded-lg py-1.5 text-xs font-medium transition-colors"
            [class.bg-slate-800]="activeTab() === 'crear'"
            [class.text-emerald-300]="activeTab() === 'crear'"
            [class.text-slate-400]="activeTab() !== 'crear'"
          >
            + Crear Personaje / NPC
          </button>
        </div>

        <!-- Body -->
        <div class="flex-1 space-y-4 overflow-y-auto p-5">
          @switch (activeTab()) {
            @case ('mapa') {
              <div
                class="grid grid-cols-2 gap-2 rounded-lg border border-slate-800 bg-slate-950 p-1"
              >
                <button
                  type="button"
                  (click)="setSourceType('image')"
                  class="rounded-md py-2 text-xs font-medium transition-colors"
                  [class.bg-slate-800]="store.mapConfig().sourceType === 'image'"
                  [class.text-slate-100]="store.mapConfig().sourceType === 'image'"
                  [class.text-slate-400]="store.mapConfig().sourceType !== 'image'"
                >
                  Imagen (JPG / PNG / WEBP)
                </button>
                <button
                  type="button"
                  (click)="setSourceType('youtube')"
                  class="rounded-md py-2 text-xs font-medium transition-colors"
                  [class.bg-slate-800]="store.mapConfig().sourceType === 'youtube'"
                  [class.text-rose-400]="store.mapConfig().sourceType === 'youtube'"
                  [class.text-slate-400]="store.mapConfig().sourceType !== 'youtube'"
                >
                  Video de YouTube
                </button>
              </div>

              @if (store.mapConfig().sourceType === 'image') {
                <div class="space-y-3">
                  <div>
                    <label class="mb-1 block text-xs text-slate-300">URL de la imagen</label>
                    <input
                      type="url"
                      [ngModel]="store.mapConfig().imageUrl"
                      (ngModelChange)="store.updateMapConfig({ imageUrl: $event })"
                      placeholder="https://..."
                      class="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-slate-100"
                    />
                  </div>
                  <div>
                    <label class="mb-1 block text-xs text-slate-300">Subir imagen local</label>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      (change)="onLocalImageSelected($event)"
                      class="block w-full cursor-pointer rounded-lg border border-dashed border-slate-700 bg-slate-950 px-3 py-2 text-xs text-slate-400 file:mr-3 file:rounded file:border-0 file:bg-slate-800 file:px-3 file:py-1 file:text-xs file:text-slate-200"
                    />
                    @if (uploadError()) {
                      <p class="mt-1 text-xs text-rose-400">{{ uploadError() }}</p>
                    }
                  </div>
                  <div class="grid grid-cols-2 gap-3">
                    <div>
                      <label class="mb-1 flex justify-between text-xs text-slate-400">
                        <span>Escala</span>
                        <span class="font-mono text-slate-200"
                          >{{ store.mapConfig().imageScale }}%</span
                        >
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
                        <span class="font-mono text-slate-200"
                          >{{ store.mapConfig().opacity }}%</span
                        >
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
                </div>
              } @else {
                <div class="space-y-3">
                  <div>
                    <label class="mb-1 block text-xs text-slate-300">URL de YouTube</label>
                    <input
                      type="url"
                      [ngModel]="store.mapConfig().youtubeUrl"
                      (ngModelChange)="onYoutubeUrlChange($event)"
                      placeholder="https://www.youtube.com/watch?v=..."
                      class="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-slate-100"
                    />
                    @if (store.mapConfig().youtubeVideoId) {
                      <p class="mt-1 font-mono text-[11px] text-emerald-400">
                        Video ID: {{ store.mapConfig().youtubeVideoId }}
                      </p>
                    }
                  </div>

                  <div class="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      (click)="
                        store.updateMapConfig({ youtubePlaying: !store.mapConfig().youtubePlaying })
                      "
                      class="rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200"
                    >
                      {{ store.mapConfig().youtubePlaying ? 'Pausar' : 'Reproducir' }}
                    </button>
                    <button
                      type="button"
                      (click)="
                        store.updateMapConfig({ youtubeLoop: !store.mapConfig().youtubeLoop })
                      "
                      class="rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200"
                    >
                      Loop {{ store.mapConfig().youtubeLoop ? 'ON' : 'OFF' }}
                    </button>
                    <button
                      type="button"
                      (click)="
                        store.updateMapConfig({ youtubeMuted: !store.mapConfig().youtubeMuted })
                      "
                      class="rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200"
                    >
                      {{ store.mapConfig().youtubeMuted ? 'Silenciado' : 'Audio activo' }}
                    </button>
                  </div>

                  <div>
                    <label class="mb-1 flex justify-between text-xs text-slate-400">
                      <span>Volumen</span>
                      <span class="font-mono text-slate-200"
                        >{{ store.mapConfig().youtubeVolume }}%</span
                      >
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

                  <div class="h-40 overflow-hidden rounded-lg border border-slate-800 bg-slate-950">
                    <app-youtube-map-player
                      [videoId]="store.mapConfig().youtubeVideoId"
                      [playing]="store.mapConfig().youtubePlaying"
                      [loop]="store.mapConfig().youtubeLoop"
                      [muted]="store.mapConfig().youtubeMuted"
                      [volume]="store.mapConfig().youtubeVolume"
                    />
                  </div>
                </div>
              }
            }

            @case ('grid') {
              <div class="space-y-4">
                <div class="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    (click)="setGridType('square')"
                    class="rounded-lg border py-2 text-xs font-medium"
                    [class.border-amber-500/50]="store.gridConfig().type === 'square'"
                    [class.bg-amber-500/10]="store.gridConfig().type === 'square'"
                    [class.text-amber-300]="store.gridConfig().type === 'square'"
                    [class.border-slate-800]="store.gridConfig().type !== 'square'"
                    [class.text-slate-400]="store.gridConfig().type !== 'square'"
                  >
                    Cuadrícula Cuadrada
                  </button>
                  <button
                    type="button"
                    (click)="setGridType('hex')"
                    class="rounded-lg border py-2 text-xs font-medium"
                    [class.border-amber-500/50]="store.gridConfig().type === 'hex'"
                    [class.bg-amber-500/10]="store.gridConfig().type === 'hex'"
                    [class.text-amber-300]="store.gridConfig().type === 'hex'"
                    [class.border-slate-800]="store.gridConfig().type !== 'hex'"
                    [class.text-slate-400]="store.gridConfig().type !== 'hex'"
                  >
                    Cuadrícula Hexagonal
                  </button>
                </div>

                <div class="grid grid-cols-3 gap-3">
                  <div>
                    <label class="mb-1 block text-xs text-slate-400">Columnas</label>
                    <input
                      type="number"
                      min="6"
                      max="36"
                      [ngModel]="store.gridConfig().columns"
                      (ngModelChange)="store.updateGridConfig({ columns: +$event })"
                      class="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-slate-100"
                    />
                  </div>
                  <div>
                    <label class="mb-1 block text-xs text-slate-400">Filas</label>
                    <input
                      type="number"
                      min="6"
                      max="24"
                      [ngModel]="store.gridConfig().rows"
                      (ngModelChange)="store.updateGridConfig({ rows: +$event })"
                      class="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-slate-100"
                    />
                  </div>
                  <div>
                    <label class="mb-1 block text-xs text-slate-400">Opacidad (%)</label>
                    <input
                      type="number"
                      min="0"
                      max="100"
                      [ngModel]="store.gridConfig().opacity"
                      (ngModelChange)="store.updateGridConfig({ opacity: +$event })"
                      class="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-slate-100"
                    />
                  </div>
                </div>

                <div
                  class="flex flex-wrap gap-5 rounded-lg border border-slate-800 bg-slate-950 p-3"
                >
                  <label class="flex cursor-pointer items-center gap-2 text-xs text-slate-200">
                    <input
                      type="checkbox"
                      [ngModel]="store.gridConfig().snapToGrid"
                      (ngModelChange)="store.updateGridConfig({ snapToGrid: $event })"
                      class="accent-emerald-500"
                    />
                    Snap-to-grid
                  </label>
                  <label class="flex cursor-pointer items-center gap-2 text-xs text-slate-200">
                    <input
                      type="checkbox"
                      [ngModel]="store.measurementEnabled()"
                      (ngModelChange)="store.setMeasurementEnabled($event)"
                      class="accent-emerald-500"
                    />
                    Sistema de medición de distancia
                  </label>
                </div>

                <!-- Campaign Persistence & JSON Backup -->
                <div class="space-y-2 rounded-lg border border-slate-800 bg-slate-950 p-3">
                  <div class="text-xs font-medium text-slate-300">Respaldo de campaña</div>
                  <div class="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      (click)="saveLocal()"
                      class="rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-emerald-500/50"
                    >
                      {{ savedNotice() ? 'Guardado' : 'Guardar en navegador' }}
                    </button>
                    <button
                      type="button"
                      (click)="exportJson()"
                      class="rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-amber-500/50"
                    >
                      Exportar JSON
                    </button>
                    <label
                      class="cursor-pointer rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-slate-600"
                    >
                      Importar JSON
                      <input
                        type="file"
                        accept="application/json,.json"
                        (change)="importJson($event)"
                        class="hidden"
                      />
                    </label>
                  </div>
                </div>
              </div>
            }

            @case ('crear') {
              <div class="space-y-3">
                <div class="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label class="mb-1 block text-xs text-slate-300">Nombre del personaje</label>
                    <input
                      type="text"
                      [(ngModel)]="charName"
                      placeholder="Ej. Gandalf o Trasgo Jefe"
                      class="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-slate-100"
                    />
                  </div>
                  <div>
                    <label class="mb-1 block text-xs text-slate-300">Tipo</label>
                    <select
                      [(ngModel)]="charType"
                      class="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-slate-100"
                    >
                      <option value="pc">Jugador (PC)</option>
                      <option value="npc">NPC / Enemigo</option>
                    </select>
                  </div>
                </div>

                <div class="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <div>
                    <label class="mb-1 block text-xs text-slate-300">Clase / Rol</label>
                    <input
                      type="text"
                      [(ngModel)]="charClass"
                      class="w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-slate-100"
                    />
                  </div>
                  <div>
                    <label class="mb-1 block text-xs text-slate-300">Nivel</label>
                    <input
                      type="number"
                      min="1"
                      max="20"
                      [(ngModel)]="charLevel"
                      class="w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-slate-100"
                    />
                  </div>
                  <div>
                    <label class="mb-1 block text-xs text-slate-300">HP Máx</label>
                    <input
                      type="number"
                      min="1"
                      [(ngModel)]="charHp"
                      class="w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-slate-100"
                    />
                  </div>
                  <div>
                    <label class="mb-1 block text-xs text-slate-300">CA / Init</label>
                    <div class="flex gap-1">
                      <input
                        type="number"
                        [(ngModel)]="charAc"
                        aria-label="CA"
                        class="w-1/2 rounded-lg border border-slate-700 bg-slate-950 px-2 py-1.5 text-xs text-slate-100"
                      />
                      <input
                        type="number"
                        [(ngModel)]="charInit"
                        aria-label="Iniciativa"
                        class="w-1/2 rounded-lg border border-slate-700 bg-slate-950 px-2 py-1.5 text-xs text-slate-100"
                      />
                    </div>
                  </div>
                </div>

                <!-- Visual Race & Miniature Selector -->
                <div>
                  <div class="mb-2 flex flex-wrap items-center justify-between gap-2">
                    <span class="text-xs font-medium text-slate-300">Raza y Miniatura 3D</span>
                    <div class="flex flex-wrap gap-1">
                      @for (cat of raceCategories; track cat.id) {
                        <button
                          type="button"
                          (click)="selectedRaceCategory.set(cat.id)"
                          class="rounded-full px-2 py-0.5 text-[10px] font-medium transition-colors"
                          [class.bg-amber-500/20]="selectedRaceCategory() === cat.id"
                          [class.text-amber-300]="selectedRaceCategory() === cat.id"
                          [class.text-slate-400]="selectedRaceCategory() !== cat.id"
                        >
                          {{ cat.label }}
                        </button>
                      }
                    </div>
                  </div>

                  <div class="grid max-h-40 grid-cols-3 gap-2 overflow-y-auto sm:grid-cols-4">
                    @for (item of filteredCatalog(); track item.model) {
                      <button
                        type="button"
                        (click)="pickCatalogModel(item)"
                        class="flex flex-col items-center rounded-lg border p-2 text-center transition-all"
                        [class.border-emerald-500]="charModel() === item.model"
                        [class.bg-emerald-500/10]="charModel() === item.model"
                        [class.border-slate-800]="charModel() !== item.model"
                        [class.bg-slate-950/70]="charModel() !== item.model"
                      >
                        <img
                          [src]="item.spriteUrl"
                          [alt]="item.label"
                          class="h-12 w-12 object-contain"
                        />
                        <span class="mt-1 line-clamp-1 text-[10px] font-medium text-slate-200">
                          {{ item.label }}
                        </span>
                      </button>
                    }
                  </div>
                </div>

                <div>
                  <label class="mb-1 block text-xs text-slate-300">Base</label>
                  <select
                    [(ngModel)]="charSize"
                    class="w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-2 text-xs text-slate-100"
                  >
                    <option value="1x1">1x1</option>
                    <option value="2x2">2x2</option>
                    <option value="3x3">3x3</option>
                  </select>
                </div>

                <div>
                  <label class="mb-1 block text-xs text-slate-300">
                    Ficha / Notas del personaje (rasgos, ataques, conjuros)
                  </label>
                  <textarea
                    rows="3"
                    [(ngModel)]="charSheetNotes"
                    placeholder="Ej. Espada corta +5 (1d6+3), Ataque furtivo 2d6, Visión en la oscuridad..."
                    class="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-slate-100 placeholder-slate-500"
                  ></textarea>
                </div>

                <button
                  type="button"
                  [disabled]="!charName().trim()"
                  (click)="createCharacter()"
                  class="w-full rounded-lg bg-emerald-600 py-2.5 text-xs font-semibold text-slate-950 hover:bg-emerald-500 disabled:opacity-50"
                >
                  Crear Personaje y Colocar en el Mapa
                </button>
              </div>
            }
          }
        </div>

        <!-- Footer -->
        <footer
          class="flex items-center justify-between border-t border-slate-800 bg-slate-950/70 px-5 py-3"
        >
          <a
            [routerLink]="['/dm/setup', store.roomConfig().roomId]"
            class="text-xs text-slate-400 hover:text-amber-300"
          >
            Abrir asistente completo de sala →
          </a>
          <button
            type="button"
            (click)="closed.emit()"
            class="rounded-lg bg-amber-600 px-4 py-1.5 text-xs font-semibold text-slate-950 hover:bg-amber-500"
          >
            Listo
          </button>
        </footer>
      </div>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TableSettingsModalComponent {
  readonly store = inject(SessionStoreService);
  private readonly imageUpload = inject(ImageUploadService);

  readonly initialTab = signal<SettingsTab>('mapa');
  readonly activeTab = signal<SettingsTab>('mapa');
  readonly uploadError = signal<string | null>(null);
  readonly savedNotice = signal(false);
  readonly closed = output<void>();

  saveLocal(): void {
    this.store.saveToStorage();
    this.savedNotice.set(true);
    setTimeout(() => this.savedNotice.set(false), 1800);
  }

  exportJson(): void {
    const json = this.store.exportCampaignJson();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sala-${this.store.roomConfig().roomId}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  importJson(event: Event): void {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        this.store.importCampaignJson(reader.result);
      }
    };
    reader.readAsText(file);
  }

  // Character Creator fields
  readonly charName = signal('');
  readonly charType = signal<'pc' | 'npc'>('pc');
  readonly charClass = signal('Guerrero');
  readonly charLevel = signal(1);
  readonly charHp = signal(18);
  readonly charAc = signal(15);
  readonly charInit = signal(2);
  readonly charModel = signal<MiniatureModel>('rogue-elf');
  readonly charSize = signal<TokenBaseSize>('1x1');
  readonly charSheetNotes = signal('');
  readonly selectedRaceCategory = signal<RaceCategory>('todos');

  readonly raceCategories: { id: RaceCategory; label: string }[] = [
    { id: 'todos', label: 'Todos' },
    { id: 'elfos', label: 'Elfos' },
    { id: 'enanos', label: 'Enanos' },
    { id: 'humanos', label: 'Humanos' },
    { id: 'goblins', label: 'Goblins' },
    { id: 'otras', label: 'Otras' },
  ];

  filteredCatalog(): TokenCatalogEntry[] {
    const cat = this.selectedRaceCategory();
    return cat === 'todos' ? TOKEN_CATALOG : TOKEN_CATALOG.filter((i) => i.category === cat);
  }

  pickCatalogModel(item: TokenCatalogEntry): void {
    this.charModel.set(item.model);
    this.charClass.set(item.defaultRoleClass);
    this.charHp.set(item.defaultHp);
    this.charAc.set(item.defaultAc);
    this.charInit.set(item.defaultInit);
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
    try {
      const url = await this.imageUpload.uploadImage(file, 'maps');
      this.store.updateMapConfig({ imageUrl: url, sourceType: 'image' });
    } catch {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          this.store.updateMapConfig({ imageUrl: reader.result, sourceType: 'image' });
        }
      };
      reader.readAsDataURL(file);
    }
  }

  createCharacter(): void {
    const name = this.charName().trim();
    if (!name) return;

    const isNpc = this.charType() === 'npc';
    this.store.addToken({
      type: this.charType(),
      name,
      roleClass: this.charClass().trim() || 'Aventurero',
      level: this.charLevel(),
      hp: this.charHp(),
      maxHp: this.charHp(),
      ac: this.charAc(),
      initiativeMod: this.charInit(),
      conditions: [],
      baseSize: this.charSize(),
      model3d: this.charModel(),
      accentColor: isNpc ? '#ef4444' : '#10b981',
      avatarBg: isNpc ? '#3c1818' : '#16342b',
      gridX: 7,
      gridY: 4,
      availability: isNpc ? 'in_use' : 'available',
      sheetNotes: this.charSheetNotes().trim() || undefined,
    });

    const created = this.store.tokens()[this.store.tokens().length - 1];
    if (created) {
      this.store.startPlacingToken(created.id);
    }

    this.charName.set('');
    this.charSheetNotes.set('');
    this.closed.emit();
  }
}
