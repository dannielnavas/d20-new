import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';

import { DmAuthError, DmAuthService } from '../../services/dm-auth.service';

@Component({
  selector: 'app-dm-login',
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <div class="flex min-h-screen items-center justify-center bg-slate-950 p-6 text-slate-100">
      <div
        class="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900/90 p-6 shadow-2xl"
      >
        <div class="mb-6 flex items-center justify-between border-b border-slate-800 pb-4">
          <div class="flex items-center gap-3">
            <div
              class="flex h-9 w-9 items-center justify-center rounded-lg border border-amber-500/40 bg-amber-500/10 font-fantasy text-sm font-bold text-amber-400"
            >
              D20
            </div>
            <div>
              <h1 class="font-display text-lg font-semibold text-slate-100">
                Acceso Dungeon Master
              </h1>
              <p class="text-xs text-slate-400">Autentícate para gestionar tus campañas</p>
            </div>
          </div>
          <a routerLink="/table/06967b" class="text-xs text-slate-400 hover:text-slate-200">
            Mesa demo
          </a>
        </div>

        <form [formGroup]="form" (ngSubmit)="submit()" class="space-y-4">
          <div>
            <label for="dm-key" class="mb-1.5 block text-xs font-medium text-slate-300">
              Clave de DM
            </label>
            <input
              id="dm-key"
              type="password"
              formControlName="dmKey"
              placeholder="Ingresa tu clave secreta de DM"
              class="w-full rounded-lg border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-slate-100 placeholder-slate-500 focus:border-amber-500 focus:outline-none"
            />
          </div>

          @if (errorMessage()) {
            <div
              class="rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-300"
            >
              {{ errorMessage() }}
            </div>
          }

          <button
            type="submit"
            [disabled]="form.invalid || loading()"
            class="w-full rounded-lg bg-amber-600 py-2.5 text-sm font-semibold text-slate-950 transition-colors hover:bg-amber-500 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {{ loading() ? 'Verificando...' : 'Entrar como DM' }}
          </button>
        </form>

        <div class="mt-5 border-t border-slate-800 pt-4 text-center">
          <a
            routerLink="/dm/setup/06967b"
            class="text-xs font-medium text-slate-400 hover:text-amber-300"
          >
            Continuar sin servidor (modo local) →
          </a>
        </div>
      </div>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DmLoginComponent {
  private readonly fb = inject(FormBuilder);
  private readonly dmAuth = inject(DmAuthService);
  private readonly router = inject(Router);

  readonly loading = signal(false);
  readonly errorMessage = signal<string | null>(null);

  readonly form = this.fb.nonNullable.group({
    dmKey: ['', [Validators.required, Validators.minLength(2)]],
  });

  async submit(): Promise<void> {
    if (this.form.invalid) return;
    this.loading.set(true);
    this.errorMessage.set(null);
    try {
      await this.dmAuth.authenticate(this.form.controls.dmKey.value);
      void this.router.navigate(['/sessions']);
    } catch (err: unknown) {
      if (err instanceof DmAuthError) {
        this.errorMessage.set(err.message);
      } else {
        this.errorMessage.set('Error inesperado al autenticar.');
      }
    } finally {
      this.loading.set(false);
    }
  }
}
