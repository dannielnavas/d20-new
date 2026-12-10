import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';

import { SessionStoreService } from '../../core/services/session-store.service';
import { TokenAvatarComponent } from '../../shared/components/token-avatar/token-avatar.component';
import { MiniatureModel, TokenBaseSize } from '../../types/vtt';

@Component({
  selector: 'app-dm-tokens-prep',
  imports: [FormsModule, TokenAvatarComponent],
  template: `
    <div class="grid gap-6 lg:grid-cols-12">
      <!-- Token List -->
      <div class="space-y-4 rounded-xl border border-slate-800 bg-slate-900/80 p-6 lg:col-span-8">
        <div
          class="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4"
        >
          <div>
            <h2 class="font-display text-lg font-semibold text-slate-100">Tokens 3D & Encuentro</h2>
            <p class="mt-0.5 text-xs text-slate-400">
              Ajusta HP, iniciativa, condiciones, tamaño de base y miniatura 3D de héroes y
              enemigos.
            </p>
          </div>
          <span
            class="rounded-full border border-slate-700 bg-slate-950 px-3 py-1 font-mono text-xs text-slate-300"
          >
            {{ store.tokens().length }} tokens
          </span>
        </div>

        <div class="space-y-2.5">
          @for (token of store.tokens(); track token.id) {
            <div
              class="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-800 bg-slate-950/80 p-3"
            >
              <div class="flex items-center gap-3">
                <app-token-avatar
                  [name]="token.name"
                  [model]="token.model3d"
                  [accentColor]="token.accentColor"
                  [bgColor]="token.avatarBg"
                  [size]="42"
                />
                <div>
                  <div class="flex items-center gap-2">
                    <span class="text-sm font-semibold text-slate-100">{{ token.name }}</span>
                    <span
                      class="rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase"
                      [class.bg-emerald-500/15]="token.type === 'pc'"
                      [class.text-emerald-300]="token.type === 'pc'"
                      [class.bg-rose-500/15]="token.type === 'npc'"
                      [class.text-rose-300]="token.type === 'npc'"
                    >
                      {{ token.type === 'pc' ? 'Jugador' : 'NPC' }}
                    </span>
                  </div>
                  <div class="text-xs text-slate-400">
                    {{ token.roleClass }} Nvl {{ token.level }} · Init
                    {{ token.initiativeMod >= 0 ? '+' + token.initiativeMod : token.initiativeMod }}
                  </div>
                </div>
              </div>

              <div class="flex flex-wrap items-center gap-2">
                <label class="flex items-center gap-1 text-xs text-slate-400">
                  HP
                  <input
                    type="number"
                    [ngModel]="token.hp"
                    (ngModelChange)="store.updateToken(token.id, { hp: +$event })"
                    class="w-14 rounded border border-slate-700 bg-slate-900 px-2 py-1 text-center font-mono text-xs text-slate-100"
                  />
                  <span class="text-slate-500">/{{ token.maxHp }}</span>
                </label>

                <select
                  [ngModel]="token.baseSize"
                  (ngModelChange)="store.updateToken(token.id, { baseSize: $event })"
                  aria-label="Tamaño de base"
                  class="rounded border border-slate-700 bg-slate-900 px-2 py-1 text-xs text-slate-200"
                >
                  <option value="1x1">1x1</option>
                  <option value="2x2">2x2</option>
                  <option value="3x3">3x3</option>
                </select>

                <select
                  [ngModel]="token.model3d"
                  (ngModelChange)="store.updateToken(token.id, { model3d: $event })"
                  aria-label="Modelo 3D"
                  class="rounded border border-slate-700 bg-slate-900 px-2 py-1 text-xs text-slate-200"
                >
                  <option value="rogue-elf">Elfo Pícaro 3D</option>
                  <option value="paladin-dwarf">Enano Paladín 3D</option>
                  <option value="sorcerer-human">Humana Hechicera 3D</option>
                  <option value="cleric-human">Humano Clérigo 3D</option>
                  <option value="goblin-scout">Goblin 3D</option>
                  <option value="warrior-orc">Orco Guerrero 3D</option>
                  <option value="tiefling-warlock">Tiefling Brujo 3D</option>
                  <option value="dragonborn-paladin">Dracónido Paladín 3D</option>
                  <option value="dragon-wyrmling">Dragón 3D</option>
                </select>

                <button
                  type="button"
                  (click)="store.removeToken(token.id)"
                  class="rounded border border-slate-800 px-2.5 py-1 text-xs text-slate-400 hover:border-rose-500/40 hover:text-rose-300"
                >
                  Quitar
                </button>
              </div>
            </div>
          }
        </div>
      </div>

      <!-- Add Token Form -->
      <aside class="space-y-4 rounded-xl border border-slate-800 bg-slate-900/80 p-6 lg:col-span-4">
        <h3 class="font-display text-base font-semibold text-slate-100">Añadir Personaje / NPC</h3>

        <div class="space-y-3">
          <div>
            <label class="mb-1 block text-xs text-slate-300">Nombre</label>
            <input
              type="text"
              [(ngModel)]="newName"
              placeholder="Ej. Trasgo Jefe"
              class="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-slate-100"
            />
          </div>

          <div class="grid grid-cols-2 gap-2">
            <div>
              <label class="mb-1 block text-xs text-slate-300">Tipo</label>
              <select
                [(ngModel)]="newType"
                class="w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-2 text-xs text-slate-100"
              >
                <option value="npc">NPC / Enemigo</option>
                <option value="pc">Jugador (PC)</option>
              </select>
            </div>
            <div>
              <label class="mb-1 block text-xs text-slate-300">Rol / Clase</label>
              <input
                type="text"
                [(ngModel)]="newRoleClass"
                class="w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-2 text-xs text-slate-100"
              />
            </div>
          </div>

          <div class="grid grid-cols-3 gap-2">
            <div>
              <label class="mb-1 block text-xs text-slate-300">HP Máx</label>
              <input
                type="number"
                min="1"
                [(ngModel)]="newHp"
                class="w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-2 text-xs text-slate-100"
              />
            </div>
            <div>
              <label class="mb-1 block text-xs text-slate-300">Iniciativa</label>
              <input
                type="number"
                [(ngModel)]="newInit"
                class="w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-2 text-xs text-slate-100"
              />
            </div>
            <div>
              <label class="mb-1 block text-xs text-slate-300">Base</label>
              <select
                [(ngModel)]="newBaseSize"
                class="w-full rounded-lg border border-slate-700 bg-slate-950 px-2 py-2 text-xs text-slate-100"
              >
                <option value="1x1">1x1</option>
                <option value="2x2">2x2</option>
                <option value="3x3">3x3</option>
              </select>
            </div>
          </div>

          <div>
            <label class="mb-1 block text-xs text-slate-300">Modelo 3D</label>
            <select
              [(ngModel)]="newModel"
              class="w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-2 text-xs text-slate-100"
            >
              <option value="goblin-scout">Goblin 3D</option>
              <option value="warrior-orc">Orco Guerrero 3D</option>
              <option value="tiefling-warlock">Tiefling Brujo 3D</option>
              <option value="dragonborn-paladin">Dracónido Paladín 3D</option>
              <option value="dragon-wyrmling">Dragón 3D</option>
              <option value="rogue-elf">Elfo Pícaro 3D</option>
              <option value="paladin-dwarf">Enano Paladín 3D</option>
              <option value="sorcerer-human">Humana Hechicera 3D</option>
              <option value="cleric-human">Humano Clérigo 3D</option>
            </select>
          </div>

          <div>
            <label class="mb-1 block text-xs text-slate-300">
              Condiciones <span class="text-slate-500">(separadas por coma)</span>
            </label>
            <input
              type="text"
              [(ngModel)]="newConditions"
              placeholder="Sigilo, Bendición"
              class="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-slate-100"
            />
          </div>

          <button
            type="button"
            (click)="createToken()"
            class="w-full rounded-lg border border-amber-500/40 bg-amber-500/15 py-2.5 text-xs font-semibold text-amber-300 transition-colors hover:bg-amber-500/25"
          >
            + Añadir al encuentro
          </button>
        </div>
      </aside>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DmTokensPrepComponent {
  readonly store = inject(SessionStoreService);

  readonly newName = signal('');
  readonly newType = signal<'pc' | 'npc'>('npc');
  readonly newRoleClass = signal('Guerrero');
  readonly newHp = signal(18);
  readonly newInit = signal(2);
  readonly newBaseSize = signal<TokenBaseSize>('1x1');
  readonly newModel = signal<MiniatureModel>('goblin-scout');
  readonly newConditions = signal('');

  createToken(): void {
    const name = this.newName().trim();
    if (!name) return;

    const isNpc = this.newType() === 'npc';
    const conditions = this.newConditions()
      .split(',')
      .map((c) => c.trim())
      .filter(Boolean);

    this.store.addToken({
      type: this.newType(),
      name,
      roleClass: this.newRoleClass().trim() || 'Aventurero',
      level: 3,
      hp: this.newHp(),
      maxHp: this.newHp(),
      ac: 14,
      initiativeMod: this.newInit(),
      conditions,
      baseSize: this.newBaseSize(),
      model3d: this.newModel(),
      accentColor: isNpc ? '#ef4444' : '#10b981',
      avatarBg: isNpc ? '#3c1818' : '#16342b',
      gridX: 8,
      gridY: 4,
      availability: isNpc ? 'in_use' : 'available',
    });

    this.newName.set('');
    this.newConditions.set('');
  }
}
