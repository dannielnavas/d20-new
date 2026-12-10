import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  inject,
  signal,
} from '@angular/core';

import { SessionStoreService } from '../../core/services/session-store.service';
import { TokenAvatarComponent } from '../../shared/components/token-avatar/token-avatar.component';

@Component({
  selector: 'app-combat-tracker',
  imports: [TokenAvatarComponent],
  template: `
    @if (!store.combatTrackerVisible()) {
      <div class="pointer-events-auto flex justify-center">
        <button
          type="button"
          (click)="store.toggleCombatTracker()"
          class="flex items-center gap-2 rounded-full border border-emerald-500/40 bg-slate-900/95 px-4 py-1.5 text-xs font-medium text-slate-100 shadow-lg backdrop-blur hover:border-emerald-400"
        >
          <span class="material-symbols-outlined text-[15px] text-emerald-400">swords</span>
          Iniciar / Abrir Orden de Combate
        </button>
      </div>
    } @else {
      <section
        aria-label="Orden de Combate"
        class="pointer-events-auto relative mx-auto w-full max-w-3xl rounded-xl border border-slate-800/90 bg-slate-950/92 p-2.5 shadow-2xl backdrop-blur-md"
      >
        <!-- DM Roster Popover -->
        @if (rosterOpen() && store.currentUserRole() === 'dm') {
          <div
            class="absolute right-2 bottom-full mb-2 w-72 rounded-xl border border-slate-700 bg-slate-900/95 p-3 shadow-2xl backdrop-blur"
          >
            <div class="mb-2 flex items-center justify-between border-b border-slate-800 pb-1.5">
              <span class="text-xs font-semibold text-slate-100">Participantes en combate</span>
              <button
                type="button"
                (click)="rosterOpen.set(false)"
                class="text-slate-400 hover:text-white"
              >
                <span class="material-symbols-outlined text-[15px]">close</span>
              </button>
            </div>
            <div class="max-h-48 space-y-1.5 overflow-y-auto">
              @for (tok of store.tokens(); track tok.id) {
                <div
                  class="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-950/70 px-2.5 py-1.5 text-xs"
                >
                  <div class="min-w-0">
                    <span class="truncate font-medium text-slate-100">{{ tok.name }}</span>
                    @if (tok.inCombat && tok.initiativeRoll !== undefined) {
                      <span class="ml-1.5 font-mono text-[10px] text-amber-300">
                        ({{ tok.initiativeRoll }})
                      </span>
                    }
                  </div>
                  @if (tok.inCombat) {
                    <button
                      type="button"
                      (click)="store.setTokenInCombat(tok.id, false)"
                      class="rounded bg-rose-500/15 px-2 py-0.5 text-[10px] font-medium text-rose-300 hover:bg-rose-500/25"
                    >
                      Quitar
                    </button>
                  } @else {
                    <button
                      type="button"
                      (click)="store.setTokenInCombat(tok.id, true)"
                      class="rounded bg-emerald-500/15 px-2 py-0.5 text-[10px] font-medium text-emerald-300 hover:bg-emerald-500/25"
                    >
                      Iniciar iniciativa
                    </button>
                  }
                </div>
              }
            </div>
          </div>
        }

        <div class="mb-2 flex flex-wrap items-center justify-between gap-2 px-1">
          <div class="flex items-center gap-2 text-xs">
            <span class="font-display font-semibold text-slate-100">Orden de Combate</span>
            <span class="text-slate-500">•</span>
            <span class="font-medium text-slate-300">Ronda {{ store.combatRound() }}</span>
          </div>

          <div class="flex items-center gap-1.5">
            @if (store.currentUserRole() === 'dm') {
              <button
                type="button"
                (click)="store.startCombatWithInitiative()"
                title="Tirar iniciativa automática y ordenar"
                class="flex items-center gap-1 rounded-md border border-amber-500/35 bg-amber-500/10 px-2 py-1 text-[11px] font-medium text-amber-300 hover:bg-amber-500/20"
              >
                <span class="material-symbols-outlined text-[13px]">casino</span>
                Iniciativa
              </button>
              <button
                type="button"
                (click)="rosterOpen.set(!rosterOpen())"
                title="Elegir quién entra en combate"
                class="flex items-center gap-1 rounded-md border border-slate-700 bg-slate-900 px-2 py-1 text-[11px] font-medium text-slate-200 hover:border-slate-600"
              >
                <span class="material-symbols-outlined text-[13px]">group</span>
                Pelea
              </button>
            }
            <button
              type="button"
              (click)="store.nextTurn()"
              class="rounded-md border border-slate-700 bg-slate-800/90 px-2.5 py-1 text-[11px] font-medium text-slate-100 transition-colors hover:border-emerald-500/50 hover:bg-slate-800"
            >
              Finalizar Turno
            </button>
            <button
              type="button"
              (click)="store.toggleCombatTracker()"
              class="flex items-center gap-1 rounded-md border border-slate-800 bg-slate-900 px-2 py-1 text-[11px] text-slate-400 hover:text-slate-200"
            >
              <span class="material-symbols-outlined text-[13px]">visibility_off</span>
              Ocultar
            </button>
          </div>
        </div>

        <div class="flex items-center gap-2 overflow-x-auto pb-0.5">
          @for (tok of store.combatTurnTokens(); track tok.id; let idx = $index) {
            @let isActive = idx === store.activeTurnIndex() % store.combatTurnTokens().length;
            <button
              type="button"
              (click)="store.centerOnToken(tok.id)"
              class="flex shrink-0 items-center gap-2 rounded-lg border px-2.5 py-1.5 text-left transition-all"
              [class.border-emerald-500]="isActive"
              [class.bg-emerald-950/40]="isActive"
              [class.ring-1]="isActive"
              [class.ring-emerald-500/30]="isActive"
              [class.border-slate-800]="!isActive"
              [class.bg-slate-900/80]="!isActive"
            >
              <app-token-avatar
                [name]="tok.name"
                [model]="tok.model3d"
                [accentColor]="tok.accentColor"
                [bgColor]="tok.avatarBg"
                [size]="28"
              />
              <div>
                <div class="flex items-center gap-1.5">
                  <span class="text-xs font-semibold text-slate-100">{{ tok.name }}</span>
                  @if (tok.initiativeRoll !== undefined) {
                    <span class="rounded bg-slate-800 px-1 font-mono text-[10px] text-amber-300">
                      {{ tok.initiativeRoll }}
                    </span>
                  }
                </div>
                @if (isActive) {
                  <div class="font-mono text-[10px] text-emerald-400">
                    Turno actual · {{ formattedTimer() }}
                  </div>
                }
              </div>
            </button>
          } @empty {
            <div class="w-full py-2 text-center text-xs text-slate-400">
              No hay participantes en combate. Usa "Pelea" para añadir personajes.
            </div>
          }
        </div>
      </section>
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CombatTrackerComponent {
  readonly store = inject(SessionStoreService);
  private readonly destroyRef = inject(DestroyRef);
  readonly rosterOpen = signal(false);

  readonly formattedTimer = computed(() => {
    const total = this.store.turnElapsedSeconds();
    const mins = Math.floor(total / 60);
    const secs = total % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}s`;
  });

  constructor() {
    const timer = setInterval(() => {
      this.store.incrementTurnTimer();
    }, 1000);
    this.destroyRef.onDestroy(() => clearInterval(timer));
  }
}
