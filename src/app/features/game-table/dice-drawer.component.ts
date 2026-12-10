import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';

import { SessionStoreService } from '../../core/services/session-store.service';
import { DieType, RollMode } from '../../types/vtt';

@Component({
  selector: 'app-dice-drawer',
  template: `
    @if (collapsed()) {
      <aside
        class="flex h-full w-10 shrink-0 flex-col items-center border-l border-slate-800/90 bg-slate-950 py-3"
      >
        <button
          type="button"
          (click)="collapsed.set(false)"
          aria-label="Expandir herramientas de dados"
          class="flex h-7 w-7 items-center justify-center rounded-md border border-slate-800 bg-slate-900 text-slate-300 hover:border-slate-700 hover:text-white"
        >
          <span class="material-symbols-outlined text-[16px]">chevron_left</span>
        </button>
      </aside>
    } @else {
      <aside
        class="flex h-full w-72 shrink-0 flex-col border-l border-slate-800/90 bg-slate-950 text-slate-200"
      >
        <!-- Header -->
        <div class="flex items-center justify-between border-b border-slate-800/80 px-3.5 py-2.5">
          <h2 class="font-display text-xs font-semibold tracking-wide text-slate-100">
            Herramientas - Dados
          </h2>
          <button
            type="button"
            (click)="collapsed.set(true)"
            aria-label="Colapsar panel de dados"
            class="flex h-6 w-6 items-center justify-center rounded text-slate-400 hover:bg-slate-900 hover:text-slate-100"
          >
            <span class="material-symbols-outlined text-[16px]">chevron_right</span>
          </button>
        </div>

        <div class="flex-1 overflow-y-auto p-3">
          <!-- Dice Selector Card -->
          <section class="rounded-xl border border-slate-800/90 bg-slate-900/65 p-3">
            <button
              type="button"
              (click)="diceSectionOpen.set(!diceSectionOpen())"
              class="flex w-full items-center justify-between text-xs font-semibold text-slate-100"
            >
              <span class="flex items-center gap-1.5">
                <span class="material-symbols-outlined text-[16px] text-slate-300">
                  sports_esports
                </span>
                Dados
              </span>
              <span class="material-symbols-outlined text-[16px] text-slate-400">
                {{ diceSectionOpen() ? 'expand_less' : 'expand_more' }}
              </span>
            </button>

            @if (diceSectionOpen()) {
              <!-- Faceted Polyhedral Die Grid -->
              <div class="mt-3 grid grid-cols-4 gap-2">
                @for (die of diceTypes; track die) {
                  @let active = selectedDie() === die;
                  <button
                    type="button"
                    (click)="selectedDie.set(die)"
                    [attr.aria-label]="'Seleccionar ' + die"
                    [title]="die"
                    class="flex aspect-square items-center justify-center rounded-xl border transition-all"
                    [class.border-slate-300]="active"
                    [class.bg-slate-800/90]="active"
                    [class.shadow-[0_0_0_1px_rgba(226,232,240,0.4)]]="active"
                    [class.border-slate-800]="!active"
                    [class.bg-slate-950/60]="!active"
                    [class.hover:border-slate-700]="!active"
                  >
                    <svg viewBox="0 0 48 48" class="h-9 w-9" aria-hidden="true">
                      @switch (die) {
                        @case ('d4') {
                          <polygon
                            points="24,6 8,38 24,42"
                            fill="#cbd5e1"
                            stroke="#0f172a"
                            stroke-width="1.6"
                            stroke-linejoin="round"
                          />
                          <polygon
                            points="24,6 40,38 24,42"
                            fill="#94a3b8"
                            stroke="#0f172a"
                            stroke-width="1.6"
                            stroke-linejoin="round"
                          />
                        }
                        @case ('d6') {
                          <polygon
                            points="24,7 39,15 24,23 9,15"
                            fill="#e2e8f0"
                            stroke="#0f172a"
                            stroke-width="1.6"
                            stroke-linejoin="round"
                          />
                          <polygon
                            points="9,15 24,23 24,41 9,33"
                            fill="#cbd5e1"
                            stroke="#0f172a"
                            stroke-width="1.6"
                            stroke-linejoin="round"
                          />
                          <polygon
                            points="39,15 24,23 24,41 39,33"
                            fill="#94a3b8"
                            stroke="#0f172a"
                            stroke-width="1.6"
                            stroke-linejoin="round"
                          />
                        }
                        @case ('d8') {
                          <polygon
                            points="24,5 8,24 24,18"
                            fill="#cbd5e1"
                            stroke="#0f172a"
                            stroke-width="1.5"
                            stroke-linejoin="round"
                          />
                          <polygon
                            points="24,5 40,24 24,18"
                            fill="#94a3b8"
                            stroke="#0f172a"
                            stroke-width="1.5"
                            stroke-linejoin="round"
                          />
                          <polygon
                            points="8,24 40,24 24,43"
                            fill="#64748b"
                            stroke="#0f172a"
                            stroke-width="1.5"
                            stroke-linejoin="round"
                          />
                          <polygon
                            points="24,13 35,26 13,26"
                            fill="#e2e8f0"
                            stroke="#0f172a"
                            stroke-width="1.5"
                            stroke-linejoin="round"
                          />
                          <text
                            x="24"
                            y="24"
                            text-anchor="middle"
                            fill="#0f172a"
                            font-size="9.5"
                            font-weight="700"
                          >
                            8
                          </text>
                        }
                        @case ('d10') {
                          <polygon
                            points="24,5 7,24 24,43 41,24"
                            fill="#94a3b8"
                            stroke="#0f172a"
                            stroke-width="1.5"
                            stroke-linejoin="round"
                          />
                          <polygon
                            points="24,5 13,25 24,33 35,25"
                            fill="#e2e8f0"
                            stroke="#0f172a"
                            stroke-width="1.5"
                            stroke-linejoin="round"
                          />
                          <line
                            x1="24"
                            y1="33"
                            x2="24"
                            y2="43"
                            stroke="#0f172a"
                            stroke-width="1.5"
                          />
                          <text
                            x="24"
                            y="24"
                            text-anchor="middle"
                            fill="#0f172a"
                            font-size="9"
                            font-weight="700"
                          >
                            10
                          </text>
                        }
                        @case ('d12') {
                          <polygon
                            points="24,6 38,13 42,27 33,40 15,40 6,27 10,13"
                            fill="#94a3b8"
                            stroke="#0f172a"
                            stroke-width="1.5"
                            stroke-linejoin="round"
                          />
                          <polygon
                            points="24,13 34,20 30,32 18,32 14,20"
                            fill="#e2e8f0"
                            stroke="#0f172a"
                            stroke-width="1.5"
                            stroke-linejoin="round"
                          />
                          <line
                            x1="24"
                            y1="6"
                            x2="24"
                            y2="13"
                            stroke="#0f172a"
                            stroke-width="1.4"
                          />
                          <line
                            x1="38"
                            y1="13"
                            x2="34"
                            y2="20"
                            stroke="#0f172a"
                            stroke-width="1.4"
                          />
                          <line
                            x1="10"
                            y1="13"
                            x2="14"
                            y2="20"
                            stroke="#0f172a"
                            stroke-width="1.4"
                          />
                          <line
                            x1="33"
                            y1="40"
                            x2="30"
                            y2="32"
                            stroke="#0f172a"
                            stroke-width="1.4"
                          />
                          <line
                            x1="15"
                            y1="40"
                            x2="18"
                            y2="32"
                            stroke="#0f172a"
                            stroke-width="1.4"
                          />
                          <text
                            x="24"
                            y="27"
                            text-anchor="middle"
                            fill="#0f172a"
                            font-size="9"
                            font-weight="700"
                          >
                            12
                          </text>
                        }
                        @case ('d20') {
                          <polygon
                            points="24,5 40,14 40,34 24,43 8,34 8,14"
                            fill="#94a3b8"
                            stroke="#0f172a"
                            stroke-width="1.5"
                            stroke-linejoin="round"
                          />
                          <polygon
                            points="24,14 34,31 14,31"
                            fill="#e2e8f0"
                            stroke="#0f172a"
                            stroke-width="1.5"
                            stroke-linejoin="round"
                          />
                          <line
                            x1="24"
                            y1="5"
                            x2="24"
                            y2="14"
                            stroke="#0f172a"
                            stroke-width="1.3"
                          />
                          <line
                            x1="8"
                            y1="14"
                            x2="24"
                            y2="14"
                            stroke="#0f172a"
                            stroke-width="1.3"
                          />
                          <line
                            x1="40"
                            y1="14"
                            x2="24"
                            y2="14"
                            stroke="#0f172a"
                            stroke-width="1.3"
                          />
                          <line
                            x1="8"
                            y1="34"
                            x2="14"
                            y2="31"
                            stroke="#0f172a"
                            stroke-width="1.3"
                          />
                          <line
                            x1="40"
                            y1="34"
                            x2="34"
                            y2="31"
                            stroke="#0f172a"
                            stroke-width="1.3"
                          />
                          <line
                            x1="24"
                            y1="43"
                            x2="14"
                            y2="31"
                            stroke="#0f172a"
                            stroke-width="1.3"
                          />
                          <line
                            x1="24"
                            y1="43"
                            x2="34"
                            y2="31"
                            stroke="#0f172a"
                            stroke-width="1.3"
                          />
                          <text
                            x="24"
                            y="28"
                            text-anchor="middle"
                            fill="#0f172a"
                            font-size="9"
                            font-weight="800"
                          >
                            20
                          </text>
                        }
                        @case ('d100') {
                          <polygon
                            points="24,5 7,24 24,43 41,24"
                            fill="#94a3b8"
                            stroke="#0f172a"
                            stroke-width="1.5"
                            stroke-linejoin="round"
                          />
                          <polygon
                            points="24,5 12,25 24,33 36,25"
                            fill="#e2e8f0"
                            stroke="#0f172a"
                            stroke-width="1.5"
                            stroke-linejoin="round"
                          />
                          <line
                            x1="24"
                            y1="33"
                            x2="24"
                            y2="43"
                            stroke="#0f172a"
                            stroke-width="1.5"
                          />
                          <text
                            x="24"
                            y="24"
                            text-anchor="middle"
                            fill="#0f172a"
                            font-size="7.5"
                            font-weight="800"
                          >
                            100
                          </text>
                        }
                      }
                    </svg>
                  </button>
                }
              </div>

              <!-- Divider + Centered Quantity Stepper -->
              <div class="mt-3.5 border-t border-slate-800/80 pt-3">
                <div
                  class="mx-auto flex w-36 items-center justify-between rounded-lg border border-slate-700/80 bg-slate-950/80"
                >
                  <button
                    type="button"
                    (click)="adjustQty(-1)"
                    aria-label="Reducir cantidad"
                    class="flex h-8 w-10 items-center justify-center border-r border-slate-800 text-sm text-slate-300 hover:text-white"
                  >
                    −
                  </button>
                  <span class="font-mono text-xs font-semibold text-slate-100">
                    {{ quantity() }}
                  </span>
                  <button
                    type="button"
                    (click)="adjustQty(1)"
                    aria-label="Aumentar cantidad"
                    class="flex h-8 w-10 items-center justify-center border-l border-slate-800 text-sm text-slate-300 hover:text-white"
                  >
                    +
                  </button>
                </div>

                <!-- Compact Modifier Stepper -->
                <div class="mt-2 flex items-center justify-center gap-2 text-[11px] text-slate-400">
                  <span>Modificador:</span>
                  <button
                    type="button"
                    (click)="modifier.set(modifier() - 1)"
                    aria-label="Reducir modificador"
                    class="rounded border border-slate-800 bg-slate-950 px-1.5 text-slate-300 hover:text-white"
                  >
                    −
                  </button>
                  <span class="font-mono font-semibold text-slate-200">
                    {{ modifier() >= 0 ? '+' + modifier() : modifier() }}
                  </span>
                  <button
                    type="button"
                    (click)="modifier.set(modifier() + 1)"
                    aria-label="Aumentar modificador"
                    class="rounded border border-slate-800 bg-slate-950 px-1.5 text-slate-300 hover:text-white"
                  >
                    +
                  </button>
                </div>
              </div>

              <!-- Roll Mode -->
              <div class="mt-3">
                <div class="mb-1.5 text-[11px] text-slate-400">Roll mode</div>
                <div
                  class="grid grid-cols-3 gap-1 rounded-lg border border-slate-800 bg-slate-950/90 p-0.5"
                >
                  <button
                    type="button"
                    (click)="rollMode.set('disadvantage')"
                    class="rounded-md py-1.5 text-[11px] font-medium transition-colors"
                    [class.bg-slate-700/70]="rollMode() === 'disadvantage'"
                    [class.text-white]="rollMode() === 'disadvantage'"
                    [class.text-slate-400]="rollMode() !== 'disadvantage'"
                  >
                    Desventaja
                  </button>
                  <button
                    type="button"
                    (click)="rollMode.set('normal')"
                    class="rounded-md py-1.5 text-[11px] font-medium transition-colors"
                    [class.bg-slate-700/70]="rollMode() === 'normal'"
                    [class.text-white]="rollMode() === 'normal'"
                    [class.text-slate-400]="rollMode() !== 'normal'"
                  >
                    Normal
                  </button>
                  <button
                    type="button"
                    (click)="rollMode.set('advantage')"
                    class="rounded-md py-1.5 text-[11px] font-medium transition-colors"
                    [class.bg-slate-700/70]="rollMode() === 'advantage'"
                    [class.text-white]="rollMode() === 'advantage'"
                    [class.text-slate-400]="rollMode() !== 'advantage'"
                  >
                    Ventaja
                  </button>
                </div>
              </div>

              <!-- Secret DM Toggle -->
              @if (store.currentUserRole() === 'dm') {
                <div class="mt-3 flex items-center justify-between">
                  <span class="text-xs text-slate-200">Solo para el DM</span>
                  <button
                    type="button"
                    role="switch"
                    [attr.aria-checked]="secretDmOnly()"
                    (click)="secretDmOnly.set(!secretDmOnly())"
                    class="relative h-5 w-9 rounded-full transition-colors"
                    [class.bg-violet-600]="secretDmOnly()"
                    [class.bg-slate-700]="!secretDmOnly()"
                  >
                    <span
                      class="block h-3.5 w-3.5 translate-y-0.5 rounded-full bg-white transition-transform"
                      [class.translate-x-4]="secretDmOnly()"
                      [class.translate-x-1]="!secretDmOnly()"
                    ></span>
                  </button>
                </div>
              }

              <!-- Roll CTA -->
              <button
                type="button"
                (click)="rollNow()"
                class="mt-3 flex w-full items-center justify-center gap-2 rounded-lg bg-[#7c3aed] py-2.5 text-xs font-semibold text-white shadow-lg transition-colors hover:bg-[#6d28d9]"
              >
                <svg
                  viewBox="0 0 24 24"
                  class="h-4 w-4"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="1.7"
                  aria-hidden="true"
                >
                  <polygon points="12,2 21,7 21,17 12,22 3,17 3,7" />
                  <polygon points="12,7 17,16 7,16" />
                </svg>
                <span>{{ rollButtonLabel() }}</span>
              </button>
            }
          </section>

          <!-- Roll History -->
          <section class="mt-4">
            <h3 class="mb-2 text-xs font-semibold text-slate-300">Historial de tiradas</h3>

            <div class="space-y-2">
              @for (entry of store.visibleDiceHistory(); track entry.id) {
                <article class="rounded-xl border border-slate-800/90 bg-slate-900/70 p-2.5">
                  <div class="flex items-center justify-between text-[11px]">
                    <div class="flex items-center gap-1.5 font-medium">
                      <span
                        [class.text-amber-400]="entry.rollerRole === 'dm'"
                        [class.text-emerald-400]="entry.rollerRole === 'player'"
                      >
                        {{ entry.rollerName }}
                      </span>
                      <span class="text-slate-500">•</span>
                      <span class="font-mono text-slate-200">
                        {{ entry.quantity > 1 ? entry.quantity : '' }}{{ entry.dieType }}
                        @if (entry.modifier !== 0) {
                          {{
                            entry.modifier > 0
                              ? ' + ' + entry.modifier
                              : ' - ' + Math.abs(entry.modifier)
                          }}
                        }
                      </span>
                      @if (entry.secretDmOnly) {
                        <span class="rounded bg-amber-500/15 px-1 text-[9px] text-amber-300">
                          DM
                        </span>
                      }
                    </div>
                    <span class="text-[10px] text-slate-500">
                      {{ formatRelativeTime(entry.timestamp) }}
                    </span>
                  </div>

                  <div class="mt-1.5 text-center">
                    <div class="font-mono text-xl font-bold text-slate-100">
                      {{ entry.total }}
                    </div>
                    <div class="text-[10px] text-slate-400">
                      Tirada: {{ entry.rolls.join(', ') }}
                      @if (entry.modifier !== 0) {
                        {{
                          entry.modifier >= 0
                            ? ' + ' + entry.modifier + ' mod'
                            : ' ' + entry.modifier + ' mod'
                        }}
                      }
                    </div>
                  </div>
                </article>
              }
            </div>
          </section>
        </div>
      </aside>
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DiceDrawerComponent {
  readonly store = inject(SessionStoreService);
  protected readonly Math = Math;

  readonly diceTypes: DieType[] = ['d4', 'd6', 'd8', 'd10', 'd12', 'd20', 'd100'];

  readonly collapsed = signal(false);
  readonly diceSectionOpen = signal(true);
  readonly selectedDie = signal<DieType>('d20');
  readonly quantity = signal(1);
  readonly modifier = signal(5);
  readonly rollMode = signal<RollMode>('normal');
  readonly secretDmOnly = signal(false);

  readonly rollButtonLabel = computed(() => {
    const qty = this.quantity();
    const die = this.selectedDie();
    return qty > 1 ? `Lanzar ${qty}${die}` : `Lanzar ${die}`;
  });

  adjustQty(delta: number): void {
    this.quantity.update((q) => Math.max(1, Math.min(20, q + delta)));
  }

  rollNow(): void {
    this.store.rollDice({
      dieType: this.selectedDie(),
      quantity: this.quantity(),
      modifier: this.modifier(),
      mode: this.rollMode(),
      secretDmOnly: this.secretDmOnly(),
    });
  }

  formatRelativeTime(ts: number): string {
    const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
    if (diffSec < 30) return 'Ahora';
    const mins = Math.floor(diffSec / 60);
    return mins <= 1 ? 'Hace 1 min' : `Hace ${mins} min`;
  }
}
