import { ChangeDetectionStrategy, Component, inject, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';

import { SessionStoreService } from '../../core/services/session-store.service';
import { TokenAvatarComponent } from '../../shared/components/token-avatar/token-avatar.component';
import { VttToken } from '../../types/vtt';

type SidebarTab = 'personajes' | 'jugadores' | 'notas';
type EntityFilter = 'all' | 'pc' | 'npc';

@Component({
  selector: 'app-entities-sidebar',
  imports: [FormsModule, TokenAvatarComponent],
  template: `
    @if (collapsed()) {
      <aside
        class="flex h-full w-10 shrink-0 flex-col items-center border-r border-slate-800/90 bg-slate-950 py-3"
      >
        <button
          type="button"
          (click)="collapsed.set(false)"
          aria-label="Expandir panel de personajes"
          class="flex h-7 w-7 items-center justify-center rounded-md border border-slate-800 bg-slate-900 text-slate-300 hover:border-slate-700 hover:text-white"
        >
          <span class="material-symbols-outlined text-[16px]">chevron_right</span>
        </button>
      </aside>
    } @else {
      <aside
        class="flex h-full w-64 shrink-0 flex-col border-r border-slate-800/90 bg-slate-950 text-slate-200"
      >
        <!-- Header -->
        <div class="flex items-center justify-between border-b border-slate-800/80 px-3 py-2.5">
          <h2 class="font-display text-xs font-semibold tracking-wide text-slate-100">
            Personajes
          </h2>
          <button
            type="button"
            (click)="collapsed.set(true)"
            aria-label="Colapsar panel"
            class="flex h-6 w-6 items-center justify-center rounded text-slate-400 hover:bg-slate-900 hover:text-slate-100"
          >
            <span class="material-symbols-outlined text-[16px]">chevron_left</span>
          </button>
        </div>

        <!-- Tabs -->
        <div class="grid grid-cols-3 gap-1 border-b border-slate-800/80 px-2.5 py-2">
          <button
            type="button"
            (click)="activeTab.set('personajes')"
            class="rounded-full py-1 text-[11px] font-medium transition-colors"
            [class.bg-slate-800]="activeTab() === 'personajes'"
            [class.text-slate-100]="activeTab() === 'personajes'"
            [class.text-slate-400]="activeTab() !== 'personajes'"
          >
            Personajes
          </button>
          <button
            type="button"
            (click)="activeTab.set('jugadores')"
            class="rounded-full py-1 text-[11px] font-medium transition-colors"
            [class.bg-slate-800]="activeTab() === 'jugadores'"
            [class.text-slate-100]="activeTab() === 'jugadores'"
            [class.text-slate-400]="activeTab() !== 'jugadores'"
          >
            Jugadores
          </button>
          <button
            type="button"
            (click)="activeTab.set('notas')"
            class="rounded-full py-1 text-[11px] font-medium transition-colors"
            [class.bg-slate-800]="activeTab() === 'notas'"
            [class.text-slate-100]="activeTab() === 'notas'"
            [class.text-slate-400]="activeTab() !== 'notas'"
          >
            Notas
          </button>
        </div>

        <!-- Tab Body -->
        <div class="flex-1 space-y-2.5 overflow-y-auto p-2.5">
          @switch (activeTab()) {
            @case ('personajes') {
              <!-- Filter & Quick Create -->
              <div class="flex items-center justify-between gap-1.5">
                <div
                  class="grid flex-1 grid-cols-3 gap-0.5 rounded-lg border border-slate-800 bg-slate-900/80 p-0.5"
                >
                  <button
                    type="button"
                    (click)="entityFilter.set('all')"
                    class="rounded-md py-1 text-[10px] font-medium transition-colors"
                    [class.bg-slate-800]="entityFilter() === 'all'"
                    [class.text-slate-100]="entityFilter() === 'all'"
                    [class.text-slate-400]="entityFilter() !== 'all'"
                  >
                    Todos
                  </button>
                  <button
                    type="button"
                    (click)="entityFilter.set('pc')"
                    class="rounded-md py-1 text-[10px] font-medium transition-colors"
                    [class.bg-slate-800]="entityFilter() === 'pc'"
                    [class.text-emerald-300]="entityFilter() === 'pc'"
                    [class.text-slate-400]="entityFilter() !== 'pc'"
                  >
                    Héroes
                  </button>
                  <button
                    type="button"
                    (click)="entityFilter.set('npc')"
                    class="rounded-md py-1 text-[10px] font-medium transition-colors"
                    [class.bg-slate-800]="entityFilter() === 'npc'"
                    [class.text-rose-300]="entityFilter() === 'npc'"
                    [class.text-slate-400]="entityFilter() !== 'npc'"
                  >
                    NPCs
                  </button>
                </div>

                @if (store.currentUserRole() === 'dm') {
                  <button
                    type="button"
                    (click)="openCreateCharacter.emit()"
                    title="Crear personaje o NPC"
                    aria-label="Crear personaje o NPC"
                    class="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-emerald-500/40 bg-emerald-500/15 text-emerald-300 transition-colors hover:bg-emerald-500/25"
                  >
                    <span class="material-symbols-outlined text-[16px]">person_add</span>
                  </button>
                }
              </div>

              @for (char of filteredTokens(); track char.id) {
                @let isSelected = store.selectedTokenId() === char.id;
                @let isCurrentTurn = store.activeTurnToken()?.id === char.id;
                @let hpPct = Math.max(0, Math.min(100, (char.hp / char.maxHp) * 100));

                <article
                  (click)="store.selectedTokenId.set(char.id)"
                  class="cursor-pointer rounded-xl border bg-slate-900/75 p-2.5 transition-all"
                  [class.border-emerald-500/70]="isSelected"
                  [class.ring-1]="isSelected"
                  [class.ring-emerald-500/25]="isSelected"
                  [class.border-slate-800]="!isSelected"
                  [class.hover:border-slate-700]="!isSelected"
                >
                  <div class="flex items-center gap-2.5">
                    <app-token-avatar
                      [name]="char.name"
                      [model]="char.model3d"
                      [accentColor]="char.accentColor"
                      [bgColor]="char.avatarBg"
                      [size]="38"
                    />
                    <div class="min-w-0 flex-1">
                      <div class="flex items-center justify-between gap-1">
                        <span class="truncate text-xs font-semibold text-slate-100">
                          {{ char.name }}
                        </span>
                        <div class="flex shrink-0 items-center gap-1">
                          @if (isCurrentTurn) {
                            <span
                              class="rounded bg-emerald-500/20 px-1.5 py-0.5 text-[9px] font-semibold text-emerald-300 uppercase"
                            >
                              Turno
                            </span>
                          }
                          @if (char.type === 'npc') {
                            <span
                              class="rounded bg-rose-500/15 px-1.5 py-0.5 text-[9px] font-semibold text-rose-300 uppercase"
                            >
                              NPC
                            </span>
                          }
                        </div>
                      </div>
                      <div
                        class="mt-0.5 flex items-center justify-between text-[11px] text-slate-400"
                      >
                        <span class="truncate">{{ char.roleClass }} Nvl {{ char.level }}</span>
                        <span class="font-mono text-[10px] text-slate-400">CA {{ char.ac }}</span>
                      </div>
                    </div>
                  </div>

                  <!-- HP & Initiative -->
                  <div class="mt-2.5 flex items-center justify-between text-[11px]">
                    <span class="font-medium text-slate-300">
                      HP
                      <span class="font-mono text-slate-100">{{ char.hp }}/{{ char.maxHp }}</span>
                    </span>
                    <span class="text-slate-400">
                      Init
                      <span class="font-mono font-semibold text-slate-200">
                        {{
                          char.initiativeMod >= 0 ? '+' + char.initiativeMod : char.initiativeMod
                        }}
                      </span>
                    </span>
                  </div>

                  <div class="mt-1 h-1.5 overflow-hidden rounded-full bg-slate-800">
                    <div
                      class="h-full rounded-full transition-all"
                      [class.bg-emerald-500]="hpPct > 50"
                      [class.bg-amber-500]="hpPct <= 50 && hpPct > 25"
                      [class.bg-rose-500]="hpPct <= 25"
                      [style.width.%]="hpPct"
                    ></div>
                  </div>

                  <!-- Conditions -->
                  @if (char.conditions.length > 0) {
                    <div class="mt-2 flex flex-wrap gap-1">
                      @for (cond of char.conditions; track cond) {
                        <span
                          class="rounded-full border border-slate-700/80 bg-slate-950 px-2 py-0.5 text-[10px] text-slate-300"
                        >
                          {{ cond }}
                        </span>
                      }
                    </div>
                  }

                  <!-- Actions (Icon-only with clean button boxes & tooltips) -->
                  <div
                    (click)="$event.stopPropagation()"
                    class="mt-2.5 grid grid-cols-5 gap-1 border-t border-slate-800/80 pt-2"
                  >
                    <button
                      type="button"
                      (click)="store.startPlacingToken(char.id)"
                      title="Colocar en el mapa"
                      aria-label="Colocar en el mapa"
                      class="flex h-7 items-center justify-center rounded-lg border border-slate-800/90 bg-slate-950/60 text-emerald-300 transition-colors hover:border-emerald-500/40 hover:bg-slate-800"
                    >
                      <span class="material-symbols-outlined text-[15px]">add_location_alt</span>
                    </button>
                    <button
                      type="button"
                      (click)="store.centerOnToken(char.id)"
                      title="Centrar vista"
                      aria-label="Centrar vista"
                      class="flex h-7 items-center justify-center rounded-lg border border-slate-800/90 bg-slate-950/60 text-slate-300 transition-colors hover:border-slate-700 hover:bg-slate-800 hover:text-white"
                    >
                      <span class="material-symbols-outlined text-[15px]">my_location</span>
                    </button>
                    <button
                      type="button"
                      (click)="pingToken(char)"
                      title="Enviar ping"
                      aria-label="Enviar ping"
                      class="flex h-7 items-center justify-center rounded-lg border border-slate-800/90 bg-slate-950/60 text-slate-300 transition-colors hover:border-slate-700 hover:bg-slate-800 hover:text-white"
                    >
                      <span class="material-symbols-outlined text-[15px]"
                        >notifications_active</span
                      >
                    </button>
                    <button
                      type="button"
                      (click)="sheetToken.set(char)"
                      title="Ver ficha"
                      aria-label="Ver ficha"
                      class="flex h-7 items-center justify-center rounded-lg border border-slate-800/90 bg-slate-950/60 text-slate-300 transition-colors hover:border-slate-700 hover:bg-slate-800 hover:text-white"
                    >
                      <span class="material-symbols-outlined text-[15px]">description</span>
                    </button>
                    <button
                      type="button"
                      (click)="store.setTokenInCombat(char.id, !char.inCombat)"
                      [title]="
                        char.inCombat
                          ? 'Salir del combate'
                          : 'Iniciar iniciativa y entrar al combate'
                      "
                      [attr.aria-label]="
                        char.inCombat
                          ? 'Salir del combate'
                          : 'Iniciar iniciativa y entrar al combate'
                      "
                      class="flex h-7 items-center justify-center rounded-lg border transition-colors"
                      [class.border-amber-500/50]="char.inCombat"
                      [class.bg-amber-500/15]="char.inCombat"
                      [class.text-amber-300]="char.inCombat"
                      [class.border-slate-800/90]="!char.inCombat"
                      [class.bg-slate-950/60]="!char.inCombat"
                      [class.text-slate-400]="!char.inCombat"
                      [class.hover:text-emerald-300]="!char.inCombat"
                    >
                      <span class="material-symbols-outlined text-[15px]">swords</span>
                    </button>
                  </div>
                </article>
              }
            }

            @case ('jugadores') {
              @for (p of store.participants(); track p.id) {
                <div
                  class="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-900/70 p-2.5"
                >
                  <div class="min-w-0">
                    <div class="flex items-center gap-1.5">
                      <span
                        class="h-2 w-2 rounded-full"
                        [style.background-color]="p.avatarColor"
                      ></span>
                      <span class="truncate text-xs font-semibold text-slate-100">
                        {{ p.playerName }}
                      </span>
                    </div>
                    <p class="mt-0.5 text-[11px] text-slate-400">
                      {{ p.role === 'dm' ? 'Dungeon Master' : p.characterName }}
                    </p>
                  </div>
                  <span
                    class="rounded px-1.5 py-0.5 text-[10px] font-medium"
                    [class.bg-emerald-500/15]="!p.isMuted"
                    [class.text-emerald-300]="!p.isMuted"
                    [class.bg-rose-500/15]="p.isMuted"
                    [class.text-rose-300]="p.isMuted"
                  >
                    {{ p.isMuted ? 'Silenciado' : 'Activo' }}
                  </span>
                </div>
              }
            }

            @case ('notas') {
              <div class="space-y-2.5">
                <div class="space-y-2 rounded-lg border border-slate-800 bg-slate-900/80 p-2.5">
                  <input
                    type="text"
                    [(ngModel)]="noteTitle"
                    placeholder="Título de la nota"
                    class="w-full rounded border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-slate-100 placeholder-slate-500"
                  />
                  <textarea
                    rows="2"
                    [(ngModel)]="noteContent"
                    placeholder="Escribe una nota táctica o de historia..."
                    class="w-full rounded border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-slate-100 placeholder-slate-500"
                  ></textarea>
                  <button
                    type="button"
                    (click)="saveNote()"
                    class="w-full rounded bg-slate-800 py-1.5 text-[11px] font-semibold text-slate-200 hover:bg-slate-700"
                  >
                    Guardar nota
                  </button>
                </div>

                @for (note of store.notes(); track note.id) {
                  @if (!note.dmOnly || store.currentUserRole() === 'dm') {
                    <div class="rounded-lg border border-slate-800 bg-slate-900/60 p-2.5">
                      <div class="flex items-center justify-between gap-1">
                        <span class="text-xs font-semibold text-slate-100">{{ note.title }}</span>
                        @if (note.dmOnly) {
                          <span
                            class="rounded bg-amber-500/15 px-1.5 py-0.5 text-[9px] font-bold text-amber-300"
                          >
                            DM
                          </span>
                        }
                      </div>
                      <p class="mt-1 text-[11px] leading-relaxed text-slate-300">
                        {{ note.content }}
                      </p>
                      <div class="mt-1.5 text-[10px] text-slate-500">{{ note.author }}</div>
                    </div>
                  }
                }

                <!-- Activity Log -->
                <div class="border-t border-slate-800 pt-3">
                  <h3
                    class="mb-2 text-[11px] font-semibold tracking-wider text-slate-400 uppercase"
                  >
                    Registro de actividad
                  </h3>
                  <div class="space-y-1.5">
                    @for (act of store.activityLog(); track act.id) {
                      <div
                        class="rounded border border-slate-800/80 bg-slate-950/70 px-2.5 py-1.5 text-[11px] text-slate-300"
                      >
                        {{ act.text }}
                      </div>
                    }
                  </div>
                </div>
              </div>
            }
          }
        </div>
      </aside>
    }

    <!-- Quick Character Sheet Modal -->
    @if (sheetToken(); as tok) {
      <div
        class="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm"
        (click)="sheetToken.set(null)"
      >
        <div
          class="w-full max-w-md rounded-2xl border border-slate-700 bg-slate-900 p-5 text-slate-100 shadow-2xl"
          (click)="$event.stopPropagation()"
        >
          <div class="flex items-start justify-between border-b border-slate-800 pb-3">
            <div class="flex items-center gap-3">
              <app-token-avatar
                [name]="tok.name"
                [model]="tok.model3d"
                [accentColor]="tok.accentColor"
                [bgColor]="tok.avatarBg"
                [size]="48"
              />
              <div>
                <h3 class="font-display text-base font-semibold">{{ tok.name }}</h3>
                <p class="text-xs text-slate-400">
                  {{ tok.roleClass }} Nvl {{ tok.level }} · Base {{ tok.baseSize }}
                </p>
              </div>
            </div>
            <button
              type="button"
              (click)="sheetToken.set(null)"
              class="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
            >
              <span class="material-symbols-outlined text-[18px]">close</span>
            </button>
          </div>

          <div class="mt-4 grid grid-cols-3 gap-2 text-center">
            <div class="rounded-lg border border-slate-800 bg-slate-950 p-2.5">
              <div class="text-[10px] text-slate-400 uppercase">HP</div>
              <div class="mt-0.5 font-mono text-sm font-bold text-emerald-400">
                {{ tok.hp }}/{{ tok.maxHp }}
              </div>
            </div>
            <div class="rounded-lg border border-slate-800 bg-slate-950 p-2.5">
              <div class="text-[10px] text-slate-400 uppercase">CA</div>
              <div class="mt-0.5 font-mono text-sm font-bold text-slate-100">{{ tok.ac }}</div>
            </div>
            <div class="rounded-lg border border-slate-800 bg-slate-950 p-2.5">
              <div class="text-[10px] text-slate-400 uppercase">Iniciativa</div>
              <div class="mt-0.5 font-mono text-sm font-bold text-amber-300">
                {{ tok.initiativeMod >= 0 ? '+' + tok.initiativeMod : tok.initiativeMod }}
              </div>
            </div>
          </div>

          <!-- Quick Rolls from Sheet -->
          <div class="mt-3 grid grid-cols-2 gap-2">
            <button
              type="button"
              (click)="rollForToken(tok, tok.initiativeMod)"
              class="flex items-center justify-center gap-1.5 rounded-lg border border-amber-500/40 bg-amber-500/10 py-1.5 text-xs font-medium text-amber-300 hover:bg-amber-500/20"
            >
              <span class="material-symbols-outlined text-[15px]">casino</span>
              Tirar Iniciativa ({{
                tok.initiativeMod >= 0 ? '+' + tok.initiativeMod : tok.initiativeMod
              }})
            </button>
            <button
              type="button"
              (click)="rollForToken(tok, 0)"
              class="flex items-center justify-center gap-1.5 rounded-lg border border-violet-500/40 bg-violet-500/15 py-1.5 text-xs font-medium text-violet-200 hover:bg-violet-500/25"
            >
              <span class="material-symbols-outlined text-[15px]">casino</span>
              Tirar d20
            </button>
          </div>

          <!-- Visual Conditions Manager -->
          <div class="mt-3">
            <div class="mb-1.5 text-[10px] font-semibold tracking-wider text-slate-400 uppercase">
              Condiciones activas
            </div>
            <div class="flex flex-wrap gap-1.5">
              @for (cond of availableConditions; track cond) {
                @let active = currentSheetToken(tok).conditions.includes(cond);
                <button
                  type="button"
                  (click)="toggleCondition(tok, cond)"
                  class="rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition-colors"
                  [class.border-emerald-500]="active"
                  [class.bg-emerald-500/15]="active"
                  [class.text-emerald-300]="active"
                  [class.border-slate-800]="!active"
                  [class.bg-slate-950]="!active"
                  [class.text-slate-400]="!active"
                >
                  {{ cond }}
                </button>
              }
            </div>
          </div>

          @if (store.currentUserRole() === 'dm') {
            <div
              class="mt-4 flex items-center justify-between rounded-lg border border-slate-800 bg-slate-950/70 px-3 py-2"
            >
              <span class="text-xs text-slate-300">Ajustar HP rápido</span>
              <div class="flex items-center gap-1.5">
                <button
                  type="button"
                  (click)="adjustHp(tok, -5)"
                  class="rounded border border-slate-700 bg-slate-800 px-2 py-1 text-xs font-bold text-rose-300"
                >
                  −5
                </button>
                <button
                  type="button"
                  (click)="adjustHp(tok, -1)"
                  class="rounded border border-slate-700 bg-slate-800 px-2 py-1 text-xs font-bold text-rose-300"
                >
                  −1
                </button>
                <button
                  type="button"
                  (click)="adjustHp(tok, 1)"
                  class="rounded border border-slate-700 bg-slate-800 px-2 py-1 text-xs font-bold text-emerald-300"
                >
                  +1
                </button>
                <button
                  type="button"
                  (click)="adjustHp(tok, 5)"
                  class="rounded border border-slate-700 bg-slate-800 px-2 py-1 text-xs font-bold text-emerald-300"
                >
                  +5
                </button>
              </div>
            </div>

            <div class="mt-3">
              <label class="mb-1 block text-xs text-slate-300">Ficha / Notas del personaje</label>
              <textarea
                rows="3"
                [ngModel]="tok.sheetNotes ?? ''"
                (ngModelChange)="updateSheetNotes(tok, $event)"
                placeholder="Ataques, rasgos, conjuros o notas..."
                class="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-slate-100 placeholder-slate-500"
              ></textarea>
            </div>
          } @else if (tok.sheetNotes) {
            <div class="mt-4 rounded-lg border border-slate-800 bg-slate-950/70 p-3">
              <div class="mb-1 text-[10px] font-semibold tracking-wider text-slate-400 uppercase">
                Ficha / Rasgos
              </div>
              <p class="whitespace-pre-wrap text-xs text-slate-200">{{ tok.sheetNotes }}</p>
            </div>
          }
        </div>
      </div>
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EntitiesSidebarComponent {
  readonly store = inject(SessionStoreService);
  protected readonly Math = Math;

  readonly collapsed = signal(false);
  readonly activeTab = signal<SidebarTab>('personajes');
  readonly entityFilter = signal<EntityFilter>('all');
  readonly sheetToken = signal<VttToken | null>(null);
  readonly openCreateCharacter = output<void>();

  filteredTokens(): VttToken[] {
    const filter = this.entityFilter();
    const list = this.store.visibleTokens();
    return filter === 'all' ? list : list.filter((t) => t.type === filter);
  }

  readonly noteTitle = signal('');
  readonly noteContent = signal('');
  readonly availableConditions = [
    'Sigilo',
    'Haste',
    'Bendición',
    'Velocidad',
    'Concentración',
    'Envenenado',
    'Derribado',
    'Inconsciente',
  ];

  currentSheetToken(fallback: VttToken): VttToken {
    return this.store.tokens().find((t) => t.id === fallback.id) ?? fallback;
  }

  toggleCondition(token: VttToken, condition: string): void {
    this.store.toggleTokenCondition(token.id, condition);
  }

  rollForToken(token: VttToken, modifier: number): void {
    this.store.rollDice({
      dieType: 'd20',
      quantity: 1,
      modifier,
      mode: 'normal',
      secretDmOnly: false,
    });
    this.sheetToken.set(null);
  }

  pingToken(token: VttToken): void {
    this.store.centerOnToken(token.id);
    this.store.triggerPing(token.gridX, token.gridY, token.name);
  }

  adjustHp(token: VttToken, delta: number): void {
    const nextHp = Math.max(0, Math.min(token.maxHp, token.hp + delta));
    this.store.updateToken(token.id, { hp: nextHp });
    this.sheetToken.update((curr) => (curr ? { ...curr, hp: nextHp } : null));
  }

  updateSheetNotes(token: VttToken, notes: string): void {
    this.store.updateToken(token.id, { sheetNotes: notes });
    this.sheetToken.update((curr) => (curr ? { ...curr, sheetNotes: notes } : null));
  }

  saveNote(): void {
    this.store.addNote(this.noteTitle(), this.noteContent(), this.store.currentUserRole() === 'dm');
    this.noteTitle.set('');
    this.noteContent.set('');
  }
}
