import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

import { MiniatureModel } from '../../../types/vtt';

@Component({
  selector: 'app-token-avatar',
  template: `
    <div
      class="relative flex items-center justify-center overflow-hidden rounded-full border-2 shadow-inner select-none"
      [style.width.px]="size()"
      [style.height.px]="size()"
      [style.background-color]="bgColor()"
      [style.border-color]="accentColor()"
      [attr.aria-label]="name()"
    >
      <svg viewBox="0 0 64 64" class="h-[82%] w-[82%]" aria-hidden="true">
        @switch (model()) {
          @case ('rogue-elf') {
            <!-- Hooded rogue / bow silhouette -->
            <circle cx="32" cy="22" r="10" fill="#e2e8f0" />
            <path d="M18 52 C18 37, 46 37, 46 52 Z" fill="#10b981" />
            <path d="M20 22 C20 10, 44 10, 44 22 L38 16 L26 16 Z" fill="#065f46" />
            <path d="M48 14 Q56 32 48 50" stroke="#d97706" stroke-width="3" fill="none" />
          }
          @case ('paladin-dwarf') {
            <!-- Armored paladin / hammer & shield -->
            <circle cx="32" cy="22" r="10" fill="#fde68a" />
            <path d="M16 54 C16 36, 48 36, 48 54 Z" fill="#3b82f6" />
            <path d="M24 27 L32 36 L40 27 Z" fill="#b45309" />
            <rect x="44" y="16" width="8" height="16" rx="2" fill="#94a3b8" />
            <rect x="47" y="32" width="3" height="18" fill="#78350f" />
          }
          @case ('sorcerer-human') {
            <!-- Arcane sorcerer -->
            <circle cx="32" cy="22" r="10" fill="#f3e8ff" />
            <path d="M18 54 C18 36, 46 36, 46 54 Z" fill="#7e22ce" />
            <circle cx="48" cy="20" r="5" fill="#c084fc" />
            <line x1="48" y1="25" x2="48" y2="52" stroke="#9333ea" stroke-width="3" />
          }
          @case ('cleric-human') {
            <!-- Cleric with radiant crest -->
            <circle cx="32" cy="22" r="10" fill="#fef3c7" />
            <path d="M17 54 C17 36, 47 36, 47 54 Z" fill="#d97706" />
            <path d="M32 10 L35 16 L29 16 Z" fill="#fbbf24" />
            <rect x="29" y="36" width="6" height="12" rx="1" fill="#fef08a" />
          }
          @case ('goblin-scout') {
            <!-- Goblin with pointed ears & blade -->
            <path d="M16 20 L24 22 L20 26 Z" fill="#65a30d" />
            <path d="M48 20 L40 22 L44 26 Z" fill="#65a30d" />
            <circle cx="32" cy="24" r="9.5" fill="#84cc16" />
            <circle cx="28.5" cy="23" r="1.8" fill="#dc2626" />
            <circle cx="35.5" cy="23" r="1.8" fill="#dc2626" />
            <path d="M19 54 C19 38, 45 38, 45 54 Z" fill="#7f1d1d" />
          }
          @default {
            <!-- Generic warrior / dragon -->
            <circle cx="32" cy="22" r="10" fill="#cbd5e1" />
            <path d="M17 54 C17 36, 47 36, 47 54 Z" fill="#dc2626" />
          }
        }
      </svg>
      @if (showInitialsFallback()) {
        <span
          class="pointer-events-none absolute bottom-0.5 right-0.5 rounded bg-slate-950/85 px-1 text-[9px] font-bold text-slate-200"
        >
          {{ initials() }}
        </span>
      }
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TokenAvatarComponent {
  readonly name = input.required<string>();
  readonly model = input<MiniatureModel>('rogue-elf');
  readonly accentColor = input<string>('#10b981');
  readonly bgColor = input<string>('#16342b');
  readonly size = input<number>(40);
  readonly showInitialsFallback = input<boolean>(false);

  readonly initials = computed(() =>
    this.name()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? '')
      .join(''),
  );
}
