import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { SessionStoreService } from '../../core/services/session-store.service';
import { TokenAvatarComponent } from '../../shared/components/token-avatar/token-avatar.component';
import { VttToken } from '../../types/vtt';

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
            class="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-5"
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
                  placeholder="Tu nombre..."
                  aria-label="Nombre del jugador"
                  class="rounded-md border border-slate-700 bg-slate-900 px-2.5 py-1 text-xs font-medium text-slate-100 placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
                />
              </div>
              <h1 class="mt-2 font-display text-2xl font-semibold text-slate-100">
                Selección de Personaje
              </h1>
              <p class="mt-1 text-xs text-slate-400">
                Elige tu héroe disponible en {{ store.roomConfig().name }} para entrar al tablero.
              </p>
            </div>

            <a
              [routerLink]="['/join', roomId()]"
              class="rounded-lg border border-slate-700 bg-slate-900 px-3.5 py-2 text-xs font-medium text-slate-300 hover:border-slate-600"
            >
              Volver a audio/video
            </a>
          </header>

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
                      {{ char.initiativeMod >= 0 ? '+' + char.initiativeMod : char.initiativeMod }}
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
              [disabled]="!selectedId() || !playerName().trim()"
              (click)="confirmAndEnter()"
              class="rounded-lg bg-emerald-600 px-6 py-3 text-sm font-semibold text-slate-950 transition-colors hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Confirmar Personaje y Entrar
            </button>
          </div>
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
  readonly selectedId = signal<string | null>(this.store.claimedTokenId());
  readonly connecting = signal(false);

  constructor() {
    this.store.setUserRole('player');
    this.route.paramMap.pipe(takeUntilDestroyed()).subscribe((params) => {
      const id = params.get('roomId') ?? '06967b';
      this.roomId.set(id);
      this.store.setRoomId(id);
    });
  }

  onPlayerNameChange(name: string): void {
    this.playerName.set(name);
    if (name.trim()) {
      this.store.setPlayerName(name);
    }
  }

  selectCharacter(char: VttToken): void {
    this.selectedId.set(char.id);
    this.store.claimCharacter(char.id, this.playerName().trim() || 'Jugador');
  }

  confirmAndEnter(): void {
    const id = this.selectedId();
    const name = this.playerName().trim();
    if (!id || !name) return;
    this.store.setPlayerName(name);
    this.store.claimCharacter(id, name);
    this.store.confirmCharacterSelection();
    this.connecting.set(true);
    setTimeout(() => {
      void this.router.navigate(['/table', this.roomId()]);
    }, 650);
  }
}
