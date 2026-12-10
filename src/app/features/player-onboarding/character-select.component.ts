import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { SessionStoreService } from '../../core/services/session-store.service';
import { TokenAvatarComponent } from '../../shared/components/token-avatar/token-avatar.component';
import { RaceCategory, TOKEN_CATALOG, TokenCatalogEntry } from '../../shared/data/token-catalog';
import { MiniatureModel, VttToken } from '../../types/vtt';

@Component({
  selector: 'app-character-select',
  imports: [FormsModule, RouterLink, TokenAvatarComponent],
  template: `
    <div class="min-h-screen bg-slate-950 px-6 py-10 text-slate-100">
      @if (connecting()) {
        <div
          class="mx-auto flex min-h-[70vh] max-w-md flex-col items-center justify-center text-center"
        >
          <div
            class="h-10 w-10 animate-spin rounded-full border-2 border-slate-700 border-t-emerald-400"
          ></div>
          <h2 class="mt-5 font-display text-lg font-semibold text-slate-100">
            Conectando a la mesa...
          </h2>
          <p class="mt-1 text-xs text-slate-400">Cargando mapa 3D y sincronizando tokens</p>
        </div>
      } @else {
        <div class="mx-auto max-w-5xl">
          <header
            class="mb-6 flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-5"
          >
            <div>
              <div class="flex flex-wrap items-center gap-2">
                <span
                  class="rounded border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-[10px] font-semibold tracking-wider text-emerald-300 uppercase"
                >
                  Jugador
                </span>
                <input
                  type="text"
                  [ngModel]="playerName()"
                  (ngModelChange)="onPlayerNameChange($event)"
                  placeholder="Tu nombre (obligatorio)..."
                  aria-label="Nombre del jugador"
                  class="rounded-md border bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-100 placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
                  [class.border-rose-500]="validationError() && !playerName().trim()"
                  [class.border-slate-700]="!validationError() || playerName().trim()"
                />
              </div>
              <h1 class="mt-2 font-display text-2xl font-semibold text-slate-100">
                Selección de Personaje
              </h1>
              <p class="mt-1 text-xs text-slate-400">
                Elige un héroe disponible en {{ store.roomConfig().name }} o crea el tuyo para
                entrar al tablero.
              </p>
            </div>

            <div class="flex items-center gap-2">
              <button
                type="button"
                (click)="createMode.set(!createMode())"
                class="rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors"
                [class.border-amber-500/50]="createMode()"
                [class.bg-amber-500/15]="createMode()"
                [class.text-amber-300]="createMode()"
                [class.border-emerald-500/40]="!createMode()"
                [class.bg-emerald-500/10]="!createMode()"
                [class.text-emerald-300]="!createMode()"
              >
                {{ createMode() ? '← Elegir héroe existente' : '+ Crear mi propio personaje' }}
              </button>
              <a
                [routerLink]="['/join', roomId()]"
                class="rounded-lg border border-slate-700 bg-slate-900 px-3.5 py-2 text-xs font-medium text-slate-300 hover:border-slate-600"
              >
                Audio / Video
              </a>
            </div>
          </header>

          @if (validationError()) {
            <div
              class="mb-4 rounded-lg border border-rose-500/40 bg-rose-500/10 px-4 py-2 text-xs text-rose-300"
            >
              {{ validationError() }}
            </div>
          }

          @if (createMode()) {
            <div class="space-y-4 rounded-2xl border border-slate-800 bg-slate-900/75 p-6">
              <div class="grid gap-4 sm:grid-cols-2">
                <div>
                  <label class="mb-1 block text-xs font-medium text-slate-300">
                    Nombre de tu personaje
                  </label>
                  <input
                    type="text"
                    [(ngModel)]="customName"
                    placeholder="Ej. Thorin o Vex"
                    class="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100"
                  />
                </div>
                <div>
                  <label class="mb-1 block text-xs font-medium text-slate-300">Clase</label>
                  <input
                    type="text"
                    [(ngModel)]="customClass"
                    class="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100"
                  />
                </div>
              </div>

              <div>
                <div class="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <span class="text-xs font-medium text-slate-300">Elige tu Raza y Miniatura</span>
                  <div class="flex flex-wrap gap-1">
                    @for (cat of raceCategories; track cat.id) {
                      <button
                        type="button"
                        (click)="selectedCategory.set(cat.id)"
                        class="rounded-full px-2.5 py-0.5 text-[11px] font-medium transition-colors"
                        [class.bg-amber-500/20]="selectedCategory() === cat.id"
                        [class.text-amber-300]="selectedCategory() === cat.id"
                        [class.text-slate-400]="selectedCategory() !== cat.id"
                      >
                        {{ cat.label }}
                      </button>
                    }
                  </div>
                </div>

                <div class="grid max-h-64 grid-cols-3 gap-2.5 overflow-y-auto sm:grid-cols-5">
                  @for (item of filteredCatalog(); track item.model) {
                    <button
                      type="button"
                      (click)="pickCustomModel(item)"
                      class="flex flex-col items-center rounded-xl border p-2.5 text-center transition-all"
                      [class.border-emerald-500]="customModel() === item.model"
                      [class.bg-emerald-500/10]="customModel() === item.model"
                      [class.border-slate-800]="customModel() !== item.model"
                      [class.bg-slate-950/70]="customModel() !== item.model"
                    >
                      <img
                        [src]="item.spriteUrl"
                        [alt]="item.label"
                        class="h-14 w-14 object-contain"
                      />
                      <span class="mt-1.5 line-clamp-1 text-[11px] font-medium text-slate-200">
                        {{ item.label }}
                      </span>
                    </button>
                  }
                </div>
              </div>

              <div class="flex justify-end pt-2">
                <button
                  type="button"
                  (click)="confirmCustomAndEnter()"
                  class="rounded-lg bg-emerald-600 px-6 py-3 text-sm font-semibold text-slate-950 transition-colors hover:bg-emerald-500"
                >
                  Crear Personaje y Entrar a la Mesa
                </button>
              </div>
            </div>
          } @else {
            <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              @for (char of store.pcTokens(); track char.id) {
                <button
                  type="button"
                  (click)="selectCharacter(char)"
                  class="group flex flex-col justify-between rounded-xl border p-4 text-left transition-all"
                  [class.border-emerald-500]="selectedId() === char.id"
                  [class.bg-slate-900]="selectedId() === char.id"
                  [class.ring-1]="selectedId() === char.id"
                  [class.ring-emerald-500/40]="selectedId() === char.id"
                  [class.border-slate-800]="selectedId() !== char.id"
                  [class.bg-slate-900/60]="selectedId() !== char.id"
                  [class.hover:border-slate-700]="selectedId() !== char.id"
                >
                  <div>
                    <div class="mb-4 flex items-center justify-between">
                      <span
                        class="rounded-full px-2 py-0.5 text-[10px] font-semibold"
                        [class.bg-emerald-500/15]="
                          selectedId() === char.id || char.availability === 'available'
                        "
                        [class.text-emerald-300]="
                          selectedId() === char.id || char.availability === 'available'
                        "
                        [class.bg-amber-500/15]="
                          char.availability === 'in_use' && selectedId() !== char.id
                        "
                        [class.text-amber-300]="
                          char.availability === 'in_use' && selectedId() !== char.id
                        "
                      >
                        @if (selectedId() === char.id) {
                          Seleccionado
                        } @else if (char.availability === 'in_use') {
                          En uso ({{ char.claimedByPlayer }})
                        } @else {
                          Disponible
                        }
                      </span>
                      <span class="font-mono text-[11px] text-slate-400">
                        Init
                        {{
                          char.initiativeMod >= 0 ? '+' + char.initiativeMod : char.initiativeMod
                        }}
                      </span>
                    </div>

                    <div class="mb-4 flex justify-center">
                      <app-token-avatar
                        [name]="char.name"
                        [model]="char.model3d"
                        [accentColor]="char.accentColor"
                        [bgColor]="char.avatarBg"
                        [size]="76"
                      />
                    </div>

                    <h2 class="text-center font-display text-base font-semibold text-slate-100">
                      {{ char.name }}
                    </h2>
                    <p class="text-center text-xs text-slate-400">
                      {{ char.roleClass }} Nvl {{ char.level }}
                    </p>
                  </div>

                  <div class="mt-4 space-y-2 border-t border-slate-800 pt-3">
                    <div class="flex items-center justify-between text-xs">
                      <span class="text-slate-400">HP</span>
                      <span class="font-mono font-semibold text-emerald-300">
                        {{ char.hp }}/{{ char.maxHp }}
                      </span>
                    </div>
                    <div class="h-1.5 overflow-hidden rounded-full bg-slate-800">
                      <div
                        class="h-full rounded-full bg-emerald-500"
                        [style.width.%]="(char.hp / char.maxHp) * 100"
                      ></div>
                    </div>
                  </div>
                </button>
              }
            </div>

            <div class="mt-8 flex justify-end">
              <button
                type="button"
                (click)="confirmAndEnter()"
                class="rounded-lg bg-emerald-600 px-6 py-3 text-sm font-semibold text-slate-950 transition-colors hover:bg-emerald-500"
              >
                Confirmar Personaje y Entrar
              </button>
            </div>
          }
        </div>
      }
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CharacterSelectComponent {
  readonly store = inject(SessionStoreService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  readonly roomId = signal('06967b');
  readonly playerName = signal(
    this.store.currentPlayerName() === 'Anfitrión' ? '' : this.store.currentPlayerName(),
  );
  readonly selectedId = signal<string | null>(
    this.store.claimedTokenId() ?? this.store.pcTokens()[0]?.id ?? null,
  );
  readonly connecting = signal(false);
  readonly createMode = signal(false);
  readonly validationError = signal<string | null>(null);

  // Custom player character state
  readonly customName = signal('');
  readonly customClass = signal('Pícaro');
  readonly customModel = signal<MiniatureModel>('rogue-elf');
  readonly customEntry = signal<TokenCatalogEntry>(TOKEN_CATALOG[0]);
  readonly selectedCategory = signal<RaceCategory>('todos');

  readonly raceCategories: { id: RaceCategory; label: string }[] = [
    { id: 'todos', label: 'Todos' },
    { id: 'elfos', label: 'Elfos' },
    { id: 'enanos', label: 'Enanos' },
    { id: 'humanos', label: 'Humanos' },
    { id: 'goblins', label: 'Goblins' },
    { id: 'otras', label: 'Otras' },
  ];

  constructor() {
    this.store.setUserRole('player');
    this.route.paramMap.pipe(takeUntilDestroyed()).subscribe((params) => {
      const id = params.get('roomId') ?? '06967b';
      this.roomId.set(id);
      this.store.setRoomId(id);
    });
  }

  filteredCatalog(): TokenCatalogEntry[] {
    const cat = this.selectedCategory();
    return cat === 'todos' ? TOKEN_CATALOG : TOKEN_CATALOG.filter((i) => i.category === cat);
  }

  pickCustomModel(item: TokenCatalogEntry): void {
    this.customModel.set(item.model);
    this.customEntry.set(item);
    this.customClass.set(item.defaultRoleClass);
  }

  onPlayerNameChange(name: string): void {
    this.playerName.set(name);
    if (name.trim()) {
      this.validationError.set(null);
      this.store.setPlayerName(name);
    }
  }

  selectCharacter(char: VttToken): void {
    this.selectedId.set(char.id);
    this.validationError.set(null);
    this.store.claimCharacter(char.id, this.playerName().trim() || 'Jugador');
  }

  confirmAndEnter(): void {
    const name = this.playerName().trim();
    const id = this.selectedId();
    if (!name) {
      this.validationError.set('Escribe tu nombre arriba para poder entrar a la mesa.');
      return;
    }
    if (!id) {
      this.validationError.set('Selecciona un personaje disponible o crea el tuyo.');
      return;
    }
    this.validationError.set(null);
    this.store.setPlayerName(name);
    this.store.claimCharacter(id, name);
    this.store.confirmCharacterSelection();
    this.connecting.set(true);
    setTimeout(() => {
      void this.router.navigate(['/table', this.roomId()]);
    }, 550);
  }

  confirmCustomAndEnter(): void {
    const player = this.playerName().trim();
    const heroName = this.customName().trim();
    if (!player) {
      this.validationError.set('Escribe tu nombre de jugador arriba para poder entrar.');
      return;
    }
    if (!heroName) {
      this.validationError.set('Escribe el nombre de tu personaje.');
      return;
    }
    const preset = this.customEntry();
    this.store.setPlayerName(player);
    this.store.addToken({
      type: 'pc',
      name: heroName,
      roleClass: this.customClass().trim() || preset.defaultRoleClass,
      level: 1,
      hp: preset.defaultHp,
      maxHp: preset.defaultHp,
      ac: preset.defaultAc,
      initiativeMod: preset.defaultInit,
      conditions: [],
      baseSize: '1x1',
      model3d: preset.model,
      accentColor: preset.accentColor,
      avatarBg: preset.avatarBg,
      gridX: 6,
      gridY: 5,
      claimedByPlayer: player,
      availability: 'in_use',
    });
    const created = this.store.tokens()[this.store.tokens().length - 1];
    if (created) {
      this.store.claimCharacter(created.id, player);
      this.store.confirmCharacterSelection();
    }
    this.connecting.set(true);
    setTimeout(() => {
      void this.router.navigate(['/table', this.roomId()]);
    }, 550);
  }
}
