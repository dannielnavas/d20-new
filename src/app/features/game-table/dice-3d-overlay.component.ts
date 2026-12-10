import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  effect,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import * as THREE from 'three';

import { SessionStoreService } from '../../core/services/session-store.service';
import { DiceRollRecord, DieType } from '../../types/vtt';

@Component({
  selector: 'app-dice-3d-overlay',
  template: `
    @if (store.activeRollOverlay(); as roll) {
      <div
        role="dialog"
        aria-label="Resultado de tirada 3D"
        (click)="store.dismissRollOverlay()"
        class="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-[2px]"
      >
        <div
          (click)="$event.stopPropagation()"
          class="relative flex w-full max-w-sm flex-col items-center rounded-2xl border border-amber-500/35 bg-slate-950/95 px-6 py-6 text-center shadow-[0_0_60px_rgba(124,58,237,0.3)]"
        >
          <!-- Top Header -->
          <div
            class="flex items-center gap-2 text-xs font-semibold tracking-wider text-slate-400 uppercase"
          >
            <span
              [class.text-amber-400]="roll.rollerRole === 'dm'"
              [class.text-emerald-400]="roll.rollerRole === 'player'"
            >
              {{ roll.rollerName }}
            </span>
            <span>•</span>
            <span class="font-mono text-slate-200">
              {{ roll.quantity > 1 ? roll.quantity : '' }}{{ roll.dieType }}
            </span>
            @if (roll.mode !== 'normal') {
              <span class="rounded bg-violet-500/20 px-1.5 py-0.5 text-[10px] text-violet-300">
                {{ roll.mode === 'advantage' ? 'Ventaja' : 'Desventaja' }}
              </span>
            }
          </div>

          <!-- 3D Three.js Canvas + Face Result -->
          <div class="relative my-3 flex h-48 w-48 items-center justify-center">
            <canvas #diceCanvas width="220" height="220" class="h-full w-full"></canvas>

            @if (settled()) {
              <div
                class="pointer-events-none absolute inset-0 flex flex-col items-center justify-center"
              >
                <span
                  class="font-fantasy text-4xl font-bold drop-shadow-[0_2px_10px_rgba(0,0,0,0.95)]"
                  [class.text-amber-300]="isNat20(roll)"
                  [class.text-rose-400]="isNat1(roll)"
                  [class.text-white]="!isNat20(roll) && !isNat1(roll)"
                >
                  {{ roll.keptRoll }}
                </span>
              </div>
            }
          </div>

          <!-- Critical / Result Breakdown -->
          @if (settled()) {
            @if (isNat20(roll)) {
              <div
                class="mb-2 rounded-full border border-amber-400/50 bg-amber-500/15 px-3 py-0.5 text-[11px] font-bold tracking-wider text-amber-300 uppercase"
              >
                ¡Éxito Crítico! (Nat 20)
              </div>
            } @else if (isNat1(roll)) {
              <div
                class="mb-2 rounded-full border border-rose-500/50 bg-rose-500/15 px-3 py-0.5 text-[11px] font-bold tracking-wider text-rose-300 uppercase"
              >
                ¡Pifia Crítica! (Nat 1)
              </div>
            }

            <div class="font-mono text-3xl font-bold text-slate-100">
              {{ roll.total }}
            </div>
            <p class="mt-1 text-xs text-slate-400">
              Tirada: {{ roll.rolls.join(', ') }}
              @if (roll.modifier !== 0) {
                {{
                  roll.modifier >= 0 ? ' + ' + roll.modifier + ' mod' : ' ' + roll.modifier + ' mod'
                }}
              }
            </p>
          } @else {
            <div class="text-xs font-medium tracking-wider text-violet-300 uppercase">
              Lanzando {{ roll.dieType }}...
            </div>
          }

          <button
            type="button"
            (click)="store.dismissRollOverlay()"
            class="mt-4 rounded-lg border border-slate-800 bg-slate-900 px-4 py-1.5 text-xs font-medium text-slate-300 hover:border-slate-700 hover:text-white"
          >
            Continuar
          </button>
        </div>
      </div>
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Dice3dOverlayComponent {
  readonly store = inject(SessionStoreService);
  private readonly destroyRef = inject(DestroyRef);

  private readonly canvasRef = viewChild<ElementRef<HTMLCanvasElement>>('diceCanvas');
  readonly settled = signal(false);

  private renderer: THREE.WebGLRenderer | null = null;
  private rafId: number | null = null;
  private autoCloseTimer: ReturnType<typeof setTimeout> | null = null;

  constructor() {
    effect(() => {
      const roll = this.store.activeRollOverlay();
      const canvas = this.canvasRef()?.nativeElement;

      this.cleanupThree();
      if (this.autoCloseTimer) {
        clearTimeout(this.autoCloseTimer);
        this.autoCloseTimer = null;
      }

      if (roll && canvas) {
        this.settled.set(false);
        this.startRollAnimation(canvas, roll);
        this.autoCloseTimer = setTimeout(() => {
          this.store.dismissRollOverlay();
        }, 4200);
      }
    });

    this.destroyRef.onDestroy(() => {
      this.cleanupThree();
      if (this.autoCloseTimer) {
        clearTimeout(this.autoCloseTimer);
      }
    });
  }

  isNat20(roll: DiceRollRecord): boolean {
    return roll.dieType === 'd20' && roll.keptRoll === 20;
  }

  isNat1(roll: DiceRollRecord): boolean {
    return roll.dieType === 'd20' && roll.keptRoll === 1;
  }

  private startRollAnimation(canvas: HTMLCanvasElement, roll: DiceRollRecord): void {
    try {
      const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
      renderer.setSize(220, 220, false);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      this.renderer = renderer;

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
      camera.position.z = 4.2;

      const ambient = new THREE.AmbientLight(0xc4b5fd, 1.1);
      const keyLight = new THREE.DirectionalLight(0xfef3c7, 2.2);
      keyLight.position.set(3, 4, 5);
      const rimLight = new THREE.PointLight(0x8b5cf6, 3.0, 12);
      rimLight.position.set(-3, -2, 3);
      scene.add(ambient, keyLight, rimLight);

      const geometry = this.createDieGeometry(roll.dieType);
      const isCrit = this.isNat20(roll);
      const isFail = this.isNat1(roll);

      const material = new THREE.MeshStandardMaterial({
        color: isCrit ? 0x451a03 : isFail ? 0x450a0a : 0x1e1b4b,
        metalness: 0.65,
        roughness: 0.28,
        flatShading: true,
      });

      const mesh = new THREE.Mesh(geometry, material);
      const edges = new THREE.EdgesGeometry(geometry);
      const lineMat = new THREE.LineBasicMaterial({
        color: isCrit ? 0xfbbf24 : isFail ? 0xf87171 : 0xa78bfa,
      });
      const wireframe = new THREE.LineSegments(edges, lineMat);
      mesh.add(wireframe);
      scene.add(mesh);

      const startTime = performance.now();
      const durationMs = 1050;

      const tick = (now: number) => {
        const elapsed = now - startTime;
        const progress = Math.min(1, elapsed / durationMs);
        const easeOut = 1 - Math.pow(1 - progress, 3);

        if (progress < 1) {
          const speed = (1 - easeOut) * 0.28;
          mesh.rotation.x += speed * 1.3;
          mesh.rotation.y += speed * 1.7;
          mesh.rotation.z += speed * 0.9;
          const bounce = Math.sin(progress * Math.PI * 3) * (1 - progress) * 0.35;
          mesh.position.y = Math.abs(bounce);
          mesh.scale.setScalar(0.85 + 0.15 * easeOut);
        } else {
          if (!this.settled()) {
            this.settled.set(true);
          }
          mesh.position.y = 0;
          mesh.rotation.y += 0.006;
        }

        renderer.render(scene, camera);
        this.rafId = requestAnimationFrame(tick);
      };

      this.rafId = requestAnimationFrame(tick);
    } catch {
      // Fallback gracefully if WebGL is unavailable
      this.settled.set(true);
    }
  }

  private createDieGeometry(dieType: DieType): THREE.BufferGeometry {
    switch (dieType) {
      case 'd4':
        return new THREE.TetrahedronGeometry(1.25);
      case 'd6':
        return new THREE.BoxGeometry(1.45, 1.45, 1.45);
      case 'd8':
      case 'd10':
      case 'd100':
        return new THREE.OctahedronGeometry(1.25);
      case 'd12':
        return new THREE.DodecahedronGeometry(1.2);
      case 'd20':
      default:
        return new THREE.IcosahedronGeometry(1.25, 0);
    }
  }

  private cleanupThree(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    if (this.renderer) {
      this.renderer.dispose();
      this.renderer = null;
    }
  }
}
