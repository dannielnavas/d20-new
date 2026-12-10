import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { SessionStoreService } from '../../core/services/session-store.service';
import { DmMapConfigComponent } from './dm-map-config.component';
import { DmRoomFormComponent } from './dm-room-form.component';
import { DmTokensPrepComponent } from './dm-tokens-prep.component';

type SetupStep = 1 | 2 | 3;

@Component({
  selector: 'app-dm-setup',
  imports: [RouterLink, DmRoomFormComponent, DmMapConfigComponent, DmTokensPrepComponent],
  template: `
    <div class="min-h-screen bg-slate-950 text-slate-100">
      <!-- Top Header -->
      <header class="border-b border-slate-800 bg-slate-900/90 backdrop-blur">
        <div class="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-6 py-4">
          <div class="flex items-center gap-3">
            <div
              class="flex h-9 w-9 items-center justify-center rounded-lg border border-amber-500/40 bg-amber-500/10 font-fantasy text-sm font-bold text-amber-400"
            >
              D20
            </div>
            <div>
              <div class="flex items-center gap-2">
                <h1 class="font-display text-base font-semibold text-slate-100">
                  {{ store.roomConfig().name }}
                </h1>
                <span
                  class="rounded border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-[10px] font-semibold tracking-wider text-amber-300 uppercase"
                >
                  Configuración DM
                </span>
              </div>
              <p class="text-xs text-slate-400">
                Prepara la sala, el mapa táctico y los tokens 3D antes de abrir la mesa.
              </p>
            </div>
          </div>

          <div class="flex items-center gap-3">
            <a
              [routerLink]="['/join', roomId()]"
              class="rounded-lg border border-slate-700 bg-slate-800/80 px-3.5 py-2 text-xs font-medium text-slate-200 transition-colors hover:border-slate-600"
            >
              Probar flujo Jugador
            </a>
            <button
              type="button"
              (click)="launchTable()"
              class="rounded-lg bg-amber-600 px-4 py-2 text-xs font-semibold text-slate-950 transition-colors hover:bg-amber-500"
            >
              Iniciar partida / Abrir sala
            </button>
          </div>
        </div>
      </header>

      <!-- Stepper Tabs -->
      <div class="mx-auto max-w-7xl px-6 pt-6">
        <nav aria-label="Pasos de configuración" class="mb-6 grid gap-3 sm:grid-cols-3">
          <button
            type="button"
            (click)="activeStep.set(1)"
            class="flex items-center gap-3 rounded-xl border p-3.5 text-left transition-colors"
            [class.border-amber-500/50]="activeStep() === 1"
            [class.bg-slate-900]="activeStep() === 1"
            [class.border-slate-800]="activeStep() !== 1"
            [class.bg-slate-900/40]="activeStep() !== 1"
          >
            <span
              class="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-amber-500/40 bg-amber-500/10 text-xs font-bold text-amber-400"
            >
              1
            </span>
            <div>
              <div class="text-xs font-semibold text-slate-100">Crear / Configurar Sala</div>
              <div class="text-[11px] text-slate-400">Nombre, privacidad e invitación</div>
            </div>
          </button>

          <button
            type="button"
            (click)="activeStep.set(2)"
            class="flex items-center gap-3 rounded-xl border p-3.5 text-left transition-colors"
            [class.border-amber-500/50]="activeStep() === 2"
            [class.bg-slate-900]="activeStep() === 2"
            [class.border-slate-800]="activeStep() !== 2"
            [class.bg-slate-900/40]="activeStep() !== 2"
          >
            <span
              class="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-amber-500/40 bg-amber-500/10 text-xs font-bold text-amber-400"
            >
              2
            </span>
            <div>
              <div class="text-xs font-semibold text-slate-100">Configuración del Mapa</div>
              <div class="text-[11px] text-slate-400">Imagen, YouTube y cuadrícula</div>
            </div>
          </button>

          <button
            type="button"
            (click)="activeStep.set(3)"
            class="flex items-center gap-3 rounded-xl border p-3.5 text-left transition-colors"
            [class.border-amber-500/50]="activeStep() === 3"
            [class.bg-slate-900]="activeStep() === 3"
            [class.border-slate-800]="activeStep() !== 3"
            [class.bg-slate-900/40]="activeStep() !== 3"
          >
            <span
              class="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-amber-500/40 bg-amber-500/10 text-xs font-bold text-amber-400"
            >
              3
            </span>
            <div>
              <div class="text-xs font-semibold text-slate-100">Tokens 3D y Encuentro</div>
              <div class="text-[11px] text-slate-400">Héroes, NPCs e iniciativa</div>
            </div>
          </button>
        </nav>

        <main class="pb-12">
          @switch (activeStep()) {
            @case (1) {
              <app-dm-room-form [roomId]="roomId()" />
            }
            @case (2) {
              <app-dm-map-config />
            }
            @case (3) {
              <app-dm-tokens-prep />
            }
          }
        </main>
      </div>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DmSetupComponent {
  readonly store = inject(SessionStoreService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  readonly roomId = signal('06967b');
  readonly activeStep = signal<SetupStep>(1);

  constructor() {
    this.store.setUserRole('dm');
    this.route.paramMap.pipe(takeUntilDestroyed()).subscribe((params) => {
      const id = params.get('roomId') ?? '06967b';
      this.roomId.set(id);
      this.store.setRoomId(id);
    });
  }

  launchTable(): void {
    this.store.setUserRole('dm');
    this.store.updateRoomConfig({ isStarted: true });
    void this.router.navigate(['/table', this.roomId()]);
  }
}
