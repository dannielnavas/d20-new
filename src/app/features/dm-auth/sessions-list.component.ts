import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { DmAuthService } from '../../services/dm-auth.service';
import { SessionListItem, SessionsService } from '../../services/sessions.service';

@Component({
  selector: 'app-sessions-list',
  imports: [FormsModule, RouterLink],
  template: `
    <div class="min-h-screen bg-slate-950 px-6 py-8 text-slate-100">
      <div class="mx-auto max-w-4xl space-y-6">
        <header
          class="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4"
        >
          <div>
            <h1 class="font-display text-xl font-semibold text-slate-100">Mis Salas y Campañas</h1>
            <p class="text-xs text-slate-400">Crea una nueva mesa o retoma una sesión activa.</p>
          </div>
          <div class="flex items-center gap-2">
            <a
              routerLink="/dm/setup/06967b"
              class="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-medium text-slate-200 hover:border-slate-600"
            >
              Sala rápida (06967b)
            </a>
            <button
              type="button"
              (click)="logout()"
              class="rounded-lg border border-slate-800 px-3 py-2 text-xs text-slate-400 hover:text-slate-200"
            >
              Cerrar sesión
            </button>
          </div>
        </header>

        <!-- Create Session -->
        <div
          class="flex flex-wrap items-center gap-3 rounded-xl border border-slate-800 bg-slate-900/70 p-4"
        >
          <input
            type="text"
            [(ngModel)]="newSessionName"
            placeholder="Nombre de la nueva sala (ej. La Mina Perdida)"
            class="min-w-[220px] flex-1 rounded-lg border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-slate-100 placeholder-slate-500 focus:border-amber-500 focus:outline-none"
          />
          <button
            type="button"
            [disabled]="!newSessionName().trim() || creating()"
            (click)="createSession()"
            class="rounded-lg bg-amber-600 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-amber-500 disabled:opacity-50"
          >
            {{ creating() ? 'Creando...' : '+ Crear Sala' }}
          </button>
        </div>

        @if (error()) {
          <div
            class="rounded-lg border border-amber-500/30 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-300"
          >
            {{ error() }}
          </div>
        }

        <!-- List -->
        <div class="grid gap-3 sm:grid-cols-2">
          @for (s of sessions(); track s.sessionId) {
            <article
              class="flex flex-col justify-between rounded-xl border border-slate-800 bg-slate-900/80 p-4"
            >
              <div>
                <div class="flex items-center justify-between">
                  <h2 class="font-display text-base font-semibold text-slate-100">{{ s.name }}</h2>
                  <span class="font-mono text-[11px] text-slate-400">{{ s.sessionId }}</span>
                </div>
                <p class="mt-1 text-xs text-slate-400">{{ s.playerCount }} jugadores conectados</p>
              </div>

              <div
                class="mt-4 flex items-center justify-between gap-2 border-t border-slate-800 pt-3"
              >
                <div class="flex items-center gap-2">
                  <a
                    [routerLink]="['/dm/setup', s.sessionId]"
                    class="rounded-md border border-slate-700 bg-slate-800 px-2.5 py-1 text-xs font-medium text-slate-200 hover:border-amber-500/50"
                  >
                    Configurar
                  </a>
                  <a
                    [routerLink]="['/table', s.sessionId]"
                    class="rounded-md bg-emerald-600 px-2.5 py-1 text-xs font-semibold text-slate-950 hover:bg-emerald-500"
                  >
                    Abrir Mesa
                  </a>
                </div>
                <button
                  type="button"
                  (click)="deleteSession(s.sessionId)"
                  class="text-xs text-slate-500 hover:text-rose-400"
                >
                  Eliminar
                </button>
              </div>
            </article>
          } @empty {
            <div
              class="col-span-full rounded-xl border border-dashed border-slate-800 p-8 text-center text-xs text-slate-400"
            >
              No hay sesiones activas en el backend o estás trabajando en modo local.
            </div>
          }
        </div>
      </div>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SessionsListComponent {
  private readonly sessionsService = inject(SessionsService);
  private readonly dmAuth = inject(DmAuthService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  readonly sessions = signal<SessionListItem[]>([]);
  readonly newSessionName = signal('');
  readonly creating = signal(false);
  readonly error = signal<string | null>(null);

  constructor() {
    this.loadSessions();
  }

  loadSessions(): void {
    this.sessionsService
      .list()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => {
          this.sessions.set(res.sessions ?? []);
          this.error.set(null);
        },
        error: () => {
          this.error.set(
            'No se pudo conectar con el servidor de sesiones. Puedes usar Sala rápida.',
          );
        },
      });
  }

  createSession(): void {
    const name = this.newSessionName().trim();
    if (!name) return;
    this.creating.set(true);
    this.sessionsService
      .create(name)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (created) => {
          this.creating.set(false);
          this.newSessionName.set('');
          void this.router.navigate(['/dm/setup', created.sessionId]);
        },
        error: () => {
          this.creating.set(false);
          this.error.set('No se pudo crear la sala en el backend.');
        },
      });
  }

  deleteSession(id: string): void {
    this.sessionsService
      .delete(id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.sessions.update((list) => list.filter((s) => s.sessionId !== id));
        },
      });
  }

  logout(): void {
    this.dmAuth.clearToken();
    void this.router.navigate(['/login']);
  }
}
