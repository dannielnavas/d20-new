import { ChangeDetectionStrategy, Component, inject, input, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { SessionStoreService } from '../../core/services/session-store.service';
import { RoomVisibility } from '../../types/vtt';

@Component({
  selector: 'app-dm-room-form',
  imports: [ReactiveFormsModule],
  template: `
    <div class="grid gap-6 lg:grid-cols-12">
      <form
        [formGroup]="form"
        class="space-y-5 rounded-xl border border-slate-800 bg-slate-900/80 p-6 lg:col-span-7"
      >
        <div class="border-b border-slate-800 pb-4">
          <h2 class="font-display text-lg font-semibold text-slate-100">
            Configuración de la Sala
          </h2>
          <p class="mt-1 text-xs text-slate-400">
            Define el nombre visible de la campaña, privacidad y capacidad máxima de jugadores.
          </p>
        </div>

        <div>
          <label for="room-name" class="mb-1.5 block text-xs font-medium text-slate-300">
            Nombre de la sala
          </label>
          <input
            id="room-name"
            type="text"
            formControlName="name"
            placeholder="Ej. El Resurgir de Phandalin"
            class="w-full rounded-lg border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-slate-100 placeholder-slate-500 focus:border-amber-500 focus:outline-none"
          />
          @if (form.controls.name.invalid && form.controls.name.touched) {
            <p class="mt-1 text-xs text-rose-400">
              Ingresa un nombre válido (mínimo 3 caracteres).
            </p>
          }
        </div>

        <div class="grid gap-4 sm:grid-cols-2">
          <div>
            <span class="mb-1.5 block text-xs font-medium text-slate-300">Visibilidad</span>
            <div class="grid grid-cols-2 gap-2 rounded-lg border border-slate-800 bg-slate-950 p-1">
              <button
                type="button"
                (click)="setVisibility('private')"
                class="rounded-md px-3 py-2 text-xs font-medium transition-colors"
                [class.bg-slate-800]="form.controls.visibility.value === 'private'"
                [class.text-amber-400]="form.controls.visibility.value === 'private'"
                [class.text-slate-400]="form.controls.visibility.value !== 'private'"
              >
                Privada (Enlace)
              </button>
              <button
                type="button"
                (click)="setVisibility('public')"
                class="rounded-md px-3 py-2 text-xs font-medium transition-colors"
                [class.bg-slate-800]="form.controls.visibility.value === 'public'"
                [class.text-emerald-400]="form.controls.visibility.value === 'public'"
                [class.text-slate-400]="form.controls.visibility.value !== 'public'"
              >
                Pública
              </button>
            </div>
          </div>

          <div>
            <label for="max-players" class="mb-1.5 block text-xs font-medium text-slate-300">
              Límite de jugadores
            </label>
            <input
              id="max-players"
              type="number"
              min="1"
              max="12"
              formControlName="maxPlayers"
              class="w-full rounded-lg border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-slate-100 focus:border-amber-500 focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label for="room-password" class="mb-1.5 block text-xs font-medium text-slate-300">
            Contraseña de acceso <span class="text-slate-500">(opcional)</span>
          </label>
          <input
            id="room-password"
            type="password"
            formControlName="password"
            placeholder="Dejar vacío para acceso directo con enlace"
            class="w-full rounded-lg border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-slate-100 placeholder-slate-500 focus:border-amber-500 focus:outline-none"
          />
        </div>
      </form>

      <aside
        class="flex flex-col justify-between gap-5 rounded-xl border border-slate-800 bg-slate-900/80 p-6 lg:col-span-5"
      >
        <div class="space-y-4">
          <div class="flex items-center justify-between">
            <span
              class="rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-1 text-[11px] font-semibold tracking-wider text-amber-400 uppercase"
            >
              Dungeon Master
            </span>
            <span class="font-mono text-xs text-slate-400">ID: {{ roomId() }}</span>
          </div>

          <div>
            <h3 class="font-display text-base font-semibold text-slate-100">
              Invitación para Jugadores
            </h3>
            <p class="mt-1 text-xs text-slate-400">
              Comparte este enlace para que los jugadores configuren su audio/cámara y elijan
              personaje antes de entrar a la mesa.
            </p>
          </div>

          <div class="rounded-lg border border-slate-800 bg-slate-950 p-3">
            <div class="flex items-center gap-2">
              <input
                type="text"
                readonly
                [value]="store.inviteUrl()"
                aria-label="Enlace de invitación"
                class="w-full bg-transparent font-mono text-xs text-slate-300 focus:outline-none"
              />
              <button
                type="button"
                (click)="copyInvite()"
                class="shrink-0 rounded-md border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:border-amber-500/50 hover:text-amber-300"
              >
                {{ copied() ? 'Copiado' : 'Copiar' }}
              </button>
            </div>
          </div>
        </div>

        <div
          class="rounded-lg border border-slate-800/80 bg-slate-950/60 p-4 text-xs text-slate-400"
        >
          <div class="mb-1.5 font-medium text-slate-200">Resumen de mesa</div>
          <ul class="space-y-1">
            <li>
              • Sala: <span class="text-slate-200">{{ store.roomConfig().name }}</span>
            </li>
            <li>
              • Máximo jugadores:
              <span class="text-slate-200">{{ store.roomConfig().maxPlayers }}</span>
            </li>
            <li>
              • Privacidad:
              <span class="text-slate-200">
                {{ store.roomConfig().visibility === 'private' ? 'Privada por enlace' : 'Pública' }}
              </span>
            </li>
          </ul>
        </div>
      </aside>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DmRoomFormComponent {
  readonly store = inject(SessionStoreService);
  private readonly fb = inject(FormBuilder);

  readonly roomId = input.required<string>();
  readonly copied = signal(false);

  readonly form = this.fb.nonNullable.group({
    name: [this.store.roomConfig().name, [Validators.required, Validators.minLength(3)]],
    visibility: [this.store.roomConfig().visibility],
    password: [this.store.roomConfig().password],
    maxPlayers: [
      this.store.roomConfig().maxPlayers,
      [Validators.required, Validators.min(1), Validators.max(12)],
    ],
  });

  constructor() {
    this.form.valueChanges.pipe(takeUntilDestroyed()).subscribe((val) => {
      this.store.updateRoomConfig({
        name: val.name ?? 'Sala 06967b',
        visibility: val.visibility ?? 'private',
        password: val.password ?? '',
        maxPlayers: Number(val.maxPlayers ?? 6),
      });
    });
  }

  setVisibility(visibility: RoomVisibility): void {
    this.form.controls.visibility.setValue(visibility);
  }

  async copyInvite(): Promise<void> {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      await navigator.clipboard.writeText(this.store.inviteUrl()).catch(() => undefined);
    }
    this.copied.set(true);
    setTimeout(() => this.copied.set(false), 1800);
  }
}
