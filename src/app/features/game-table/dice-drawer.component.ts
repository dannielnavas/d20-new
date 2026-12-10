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
          <section class="rounded-xl border border-slate-800 bg-slate-900/70 p-3">
            <button
              type="button"
              (click)="diceSectionOpen.set(!diceSectionOpen())"
              class="flex w-full items-center justify-between text-xs font-semibold text-slate-200"
            >
              <span class="flex items-center gap-1.5">
                <span class="material-symbols-outlined text-[15px] text-slate-400">casino</span>
                Dados
              </span>
              <span class="material-symbols-outlined text-[16px] text-slate-400">
                {{ diceSectionOpen() ? 'expand_less' : 'expand_more' }}
              </span>
            </button>

            @if (diceSectionOpen()) {
              <!-- Die Grid -->
              <div class="mt-3 grid grid-cols-4 gap-1.5">
                @for (die of diceTypes; track die) {
                  <button
                    type="button"
                    (click)="selectedDie.set(die)"
                    class="flex flex-col items-center justify-center gap-1 rounded-lg border py-2 text-[11px] font-semibold transition-colors"
                    [class.border-violet-500]="selectedDie() === die"
                    [class.bg-violet-500/15]="selectedDie() === die"
                    [class.text-slate-100]="selectedDie() === die"
                    [class.border-slate-800]="selectedDie() !== die"
                    [class.bg-slate-950/70]="selectedDie() !== die"
                    [class.text-slate-400]="selectedDie() !== die"
                    [class.hover:border-slate-700]="selectedDie() !== die"
                  >
                    <svg
                      viewBox="0 0 24 24"
                      class="h-5 w-5"
                      fill="none"
                      stroke="currentColor"
                      stroke-width="1.6"
                      aria-hidden="true"
                    >
                      <polygon points="12,2 21,7.5 21,16.5 12,22 3,16.5 3,7.5" />
                    </svg>
                    <span>{{ die }}</span>
                  </button>
                }
              </div>

              <!-- Quantity & Modifier -->
              <div class="mt-3 grid grid-cols-2 gap-2">
                <div
                  class="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-950 px-2 py-1"
                >
                  <button
                    type="button"
                    (click)="adjustQty(-1)"
                    aria-label="Reducir cantidad"
                    class="px-1.5 text-sm text-slate-400 hover:text-white"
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
                    class="px-1.5 text-sm text-slate-400 hover:text-white"
                  >
                    +
                  </button>
                </div>

                <div
                  class="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-950 px-2 py-1"
                >
                  <button
                    type="button"
                    (click)="modifier.set(modifier() - 1)"
                    aria-label="Reducir modificador"
                    class="px-1.5 text-sm text-slate-400 hover:text-white"
                  >
                    −
                  </button>
                  <span class="font-mono text-xs font-semibold text-slate-300">
                    {{ modifier() >= 0 ? '+' + modifier() : modifier() }} mod
                  </span>
                  <button
                    type="button"
                    (click)="modifier.set(modifier() + 1)"
                    aria-label="Aumentar modificador"
                    class="px-1.5 text-sm text-slate-400 hover:text-white"
                  >
                    +
                  </button>
                </div>
              </div>

              <!-- Roll Mode -->
              <div class="mt-3">
                <div class="mb-1.5 text-[11px] text-slate-400">Roll mode</div>
                <div
                  class="grid grid-cols-3 gap-1 rounded-lg border border-slate-800 bg-slate-950 p-0.5"
                >
                  <button
                    type="button"
                    (click)="rollMode.set('disadvantage')"
                    class="rounded-md py-1.5 text-[11px] font-medium transition-colors"
                    [class.bg-slate-800]="rollMode() === 'disadvantage'"
                    [class.text-slate-100]="rollMode() === 'disadvantage'"
                    [class.text-slate-400]="rollMode() !== 'disadvantage'"
                  >
                    Desventaja
                  </button>
                  <button
                    type="button"
                    (click)="rollMode.set('normal')"
                    class="rounded-md py-1.5 text-[11px] font-medium transition-colors"
                    [class.bg-slate-800]="rollMode() === 'normal'"
                    [class.text-slate-100]="rollMode() === 'normal'"
                    [class.text-slate-400]="rollMode() !== 'normal'"
                  >
                    Normal
                  </button>
                  <button
                    type="button"
                    (click)="rollMode.set('advantage')"
                    class="rounded-md py-1.5 text-[11px] font-medium transition-colors"
                    [class.bg-slate-800]="rollMode() === 'advantage'"
                    [class.text-slate-100]="rollMode() === 'advantage'"
                    [class.text-slate-400]="rollMode() !== 'advantage'"
                  >
                    Ventaja
                  </button>
                </div>
              </div>

              <!-- Secret DM Toggle -->
              @if (store.currentUserRole() === 'dm') {
                <div class="mt-3 flex items-center justify-between">
                  <span class="text-xs text-slate-300">Solo para el DM</span>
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
                class="mt-3 flex w-full items-center justify-center gap-2 rounded-lg bg-violet-600 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-violet-500"
              >
                <span class="material-symbols-outlined text-[16px]">casino</span>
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
