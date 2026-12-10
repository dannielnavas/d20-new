import { ChangeDetectionStrategy, Component, computed, input, signal } from '@angular/core';

import { MiniatureModel } from '../../../types/vtt';
import { getTokenSpriteUrl } from '../../data/token-catalog';

@Component({
  selector: 'app-token-avatar',
  host: {
    class: 'block',
    '[style.transform-style]': 'is3d() ? "preserve-3d" : "flat"',
  },
  template: `
    @if (variant() === 'standee') {
      <div
        class="relative flex flex-col items-center justify-end select-none"
        [style.transform-style]="is3d() ? 'preserve-3d' : 'flat'"
        [style.width.px]="size() * 1.45"
        [style.height.px]="size() * 1.65"
        [attr.aria-label]="name()"
      >
        <!-- 3D Stone Circular Pedestal + Glowing Segmented Ring + Directional Arrow -->
        <div
          class="absolute bottom-0 left-1/2 -translate-x-1/2"
          [style.width.px]="size() * 1.28"
          [style.height.px]="size() * 0.56"
        >
          <!-- Glowing Outer Segmented Ring -->
          <div
            class="absolute -inset-1.5 rounded-[50%] border-2 border-dashed opacity-90"
            [style.border-color]="accentColor()"
            [style.box-shadow]="'0 0 14px ' + accentColor() + '88'"
          ></div>

          <!-- Directional Facing Arrow -->
          <div
            class="pointer-events-none absolute inset-0"
            [style.transform]="'rotate(' + facingDeg() + 'deg)'"
          >
            <div
              class="absolute top-1/2 -right-3 -translate-y-1/2"
              [style.width.px]="0"
              [style.height.px]="0"
              [style.border-top]="'7px solid transparent'"
              [style.border-bottom]="'7px solid transparent'"
              [style.border-left]="'11px solid ' + accentColor()"
              [style.filter]="'drop-shadow(0 0 6px ' + accentColor() + ')'"
            ></div>
          </div>

          <!-- Beveled Stone Base -->
          <div
            class="relative h-full w-full rounded-[50%] border-2 border-slate-500/80 shadow-[0_8px_18px_rgba(0,0,0,0.85)]"
            style="background: radial-gradient(ellipse at 45% 35%, #64748b 0%, #334155 60%, #1e293b 100%);"
          >
            <div class="absolute inset-1 rounded-[50%] border border-slate-400/25 opacity-70"></div>
          </div>
        </div>

        <!-- Full-body Miniature Illustration Standing Above Base -->
        @if (!imgError()) {
          <img
            [src]="resolvedImageUrl()"
            [alt]="name()"
            draggable="false"
            (error)="imgError.set(true)"
            class="pointer-events-none relative z-10 origin-bottom object-contain drop-shadow-[0_8px_10px_rgba(0,0,0,0.85)] transition-transform duration-200"
            [style.height.px]="size() * 1.48"
            [style.width.px]="size() * 1.38"
            [style.margin-bottom.px]="size() * 0.14"
            [style.transform]="is3d() ? 'rotateX(-44deg) translateZ(10px) scale(1.15)' : 'none'"
            [style.transform]="
              is3d() ? 'rotateX(-52deg) translateY(-4px) translateZ(20px) scale(1.25)' : 'none'
            "
          />
        } @else {
          <div
            class="relative z-10 flex items-center justify-center rounded-full border-2 shadow-lg"
            [style.width.px]="size()"
            [style.height.px]="size()"
            [style.margin-bottom.px]="size() * 0.16"
            [style.background-color]="bgColor()"
            [style.border-color]="accentColor()"
          >
            <span class="font-display text-sm font-bold text-slate-100">{{ initials() }}</span>
          </div>
        }
      </div>
    } @else {
      <div
        class="relative flex items-center justify-center overflow-hidden rounded-full border-2 shadow-inner select-none"
        [style.width.px]="size()"
        [style.height.px]="size()"
        [style.background-color]="bgColor()"
        [style.border-color]="accentColor()"
        [attr.aria-label]="name()"
      >
        @if (!imgError()) {
          <img
            [src]="resolvedImageUrl()"
            [alt]="name()"
            draggable="false"
            (error)="imgError.set(true)"
            class="h-[92%] w-[92%] object-contain object-top"
          />
        } @else {
          <span class="font-display text-xs font-bold text-slate-100">{{ initials() }}</span>
        }
      </div>
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TokenAvatarComponent {
  readonly name = input.required<string>();
  readonly model = input<MiniatureModel>('rogue-elf');
  readonly imageUrl = input<string | undefined>(undefined);
  readonly accentColor = input<string>('#10b981');
  readonly bgColor = input<string>('#16342b');
  readonly size = input<number>(40);
  readonly variant = input<'avatar' | 'standee'>('avatar');
  readonly facingDeg = input<number>(0);
  readonly is3d = input<boolean>(false);

  readonly imgError = signal(false);

  readonly resolvedImageUrl = computed(() => this.imageUrl() || getTokenSpriteUrl(this.model()));

  readonly initials = computed(() =>
    this.name()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? '')
      .join(''),
  );
}
