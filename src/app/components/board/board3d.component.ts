import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  OnDestroy,
  effect,
  input,
  output,
  viewChild,
} from '@angular/core';

import { Role, RoomSettings, Token } from '../../types/room';
import { Board3dScene } from './board3d.scene';
import {
  BOARD3D_ZOOM_STEP,
  clampZoom,
  normalizeTokenPosition,
  resolveMenuPosition,
  targetFromView,
  viewFromTarget,
} from './board3d.utils';

interface TokenDragState {
  tokenId: string;
  pointerId: number;
  offsetX: number;
  offsetY: number;
  lastX: number;
  lastY: number;
}

interface GroundPanState {
  pointerId: number;
  lastX: number;
  lastY: number;
}

interface NdcPoint {
  x: number;
  y: number;
}

@Component({
  selector: 'app-board3d',
  templateUrl: './board3d.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Board3dComponent implements AfterViewInit, OnDestroy {
  readonly tokens = input<Token[]>([]);
  readonly settings = input<RoomSettings | null>(null);
  readonly role = input<Role | null>(null);
  readonly claimedTokenId = input<string | undefined>(undefined);
  readonly zoom = input<number>(1);
  readonly panX = input<number>(0);
  readonly panY = input<number>(0);
  readonly pings = input<Array<{ id: string; x: number; y: number }>>([]);

  readonly viewChange = output<{ zoom: number; panX: number; panY: number }>();
  readonly tokenMove = output<{ tokenId: string; x: number; y: number }>();
  readonly tokenMoveEnd = output<{ tokenId: string; x: number; y: number }>();
  readonly mapPing = output<{ x: number; y: number }>();
  readonly openMenu = output<{ tokenId: string; x: number; y: number }>();
  readonly closeMenu = output<void>();
  readonly unavailable = output<void>();

  private readonly canvasRef = viewChild.required<ElementRef<HTMLCanvasElement>>('canvasEl');

  private canvasElement: HTMLCanvasElement | null = null;
  private scene: Board3dScene | null = null;
  private resizeObserver: ResizeObserver | null = null;
  private animationFrame = 0;
  private viewportWidth = 0;
  private viewportHeight = 0;
  private currentZoom = 1;
  private targetX = 0;
  private targetZ = 0;
  private tokenDrag: TokenDragState | null = null;
  private groundPan: GroundPanState | null = null;

  constructor() {
    effect(() => {
      this.adoptView(this.zoom(), this.panX(), this.panY());
    });

    effect(() => {
      const settings = this.settings();
      const tokens = this.tokens();
      if (!this.scene) {
        return;
      }
      try {
        this.scene.applySettings(settings);
        this.scene.syncTokens(tokens, (token) => this.canControlToken(token));
      } catch (error) {
        console.warn('No se pudo sincronizar la escena3D.', error);
        queueMicrotask(() => this.unavailable.emit());
      }
    });

    effect(() => {
      this.scene?.syncPings(this.pings());
    });
  }

  ngAfterViewInit(): void {
    const canvas = this.canvasRef().nativeElement;
    this.canvasElement = canvas;

    try {
      this.scene = new Board3dScene(canvas);
    } catch (error) {
      console.warn('No se pudo inicializar la vista3D (WebGL).', error);
      queueMicrotask(() => this.unavailable.emit());
      return;
    }

    this.viewportWidth = canvas.clientWidth;
    this.viewportHeight = canvas.clientHeight;
    this.scene.setSize(this.viewportWidth, this.viewportHeight);
    this.scene.applySettings(this.settings());
    this.scene.syncTokens(this.tokens(), (token) => this.canControlToken(token));
    this.scene.syncPings(this.pings());
    this.adoptView(this.zoom(), this.panX(), this.panY());

    this.resizeObserver = new ResizeObserver((entries) => {
      const rect = entries[0]?.contentRect;
      if (!rect || !this.scene) {
        return;
      }
      this.viewportWidth = Math.round(rect.width);
      this.viewportHeight = Math.round(rect.height);
      this.scene.setSize(this.viewportWidth, this.viewportHeight);
      this.applyCurrentView();
    });
    this.resizeObserver.observe(canvas);

    canvas.addEventListener('wheel', this.onWheel, { passive: false });
    this.animationFrame = requestAnimationFrame(this.tick);
  }

  ngOnDestroy(): void {
    cancelAnimationFrame(this.animationFrame);
    this.resizeObserver?.disconnect();
    this.resizeObserver = null;

    if (this.canvasElement) {
      this.canvasElement.removeEventListener('wheel', this.onWheel);
    }

    this.scene?.dispose();
    this.scene = null;
    this.canvasElement = null;
  }

  onPointerDown(event: PointerEvent): void {
    const canvas = this.canvasElement;
    if (!canvas || !this.scene) {
      return;
    }
    if (event.button !== 0 && event.button !== 1 && event.button !== 2) {
      return;
    }

    const ndc = this.toNdc(event);
    if (!ndc) {
      return;
    }

    if (event.button === 0) {
      const tokenId = this.scene.pick(ndc);
      if (tokenId) {
        const token = this.tokens().find((item) => item.id === tokenId);
        if (token && this.canControlToken(token)) {
          const ground = this.scene.groundPoint(ndc);
          if (ground) {
            this.tokenDrag = {
              tokenId: token.id,
              pointerId: event.pointerId,
              offsetX: ground.x - token.x,
              offsetY: ground.y - token.y,
              lastX: token.x,
              lastY: token.y,
            };
            canvas.setPointerCapture(event.pointerId);
          }
          event.stopPropagation();
          return;
        }
      }

      if (event.shiftKey) {
        const ground = this.scene.groundPoint(ndc);
        if (ground) {
          this.mapPing.emit({ x: Math.round(ground.x), y: Math.round(ground.y) });
        }
        event.stopPropagation();
        return;
      }

      this.closeMenu.emit();
      event.stopPropagation();
      return;
    }

    const ground = this.scene.groundPoint(ndc);
    if (ground) {
      this.groundPan = { pointerId: event.pointerId, lastX: ground.x, lastY: ground.y };
      canvas.setPointerCapture(event.pointerId);
    }
    event.stopPropagation();
  }

  onPointerMove(event: PointerEvent): void {
    if (!this.scene) {
      return;
    }

    if (this.tokenDrag && event.pointerId === this.tokenDrag.pointerId) {
      const ndc = this.toNdc(event);
      const ground = ndc ? this.scene.groundPoint(ndc) : null;
      if (!ground) {
        return;
      }
      const position = this.normalizePosition(
        ground.x - this.tokenDrag.offsetX,
        ground.y - this.tokenDrag.offsetY,
      );
      this.tokenDrag.lastX = position.x;
      this.tokenDrag.lastY = position.y;
      this.tokenMove.emit({
        tokenId: this.tokenDrag.tokenId,
        x: position.x,
        y: position.y,
      });
      this.scene.moveFigure(this.tokenDrag.tokenId, position.x, position.y);
      event.stopPropagation();
      return;
    }

    if (this.groundPan && event.pointerId === this.groundPan.pointerId) {
      const ndc = this.toNdc(event);
      const ground = ndc ? this.scene.groundPoint(ndc) : null;
      if (!ground) {
        return;
      }
      this.targetX += this.groundPan.lastX - ground.x;
      this.targetZ += this.groundPan.lastY - ground.y;
      this.groundPan.lastX = ground.x;
      this.groundPan.lastY = ground.y;
      this.applyCurrentView();
      this.emitViewChange();
      event.stopPropagation();
    }
  }

  onPointerUp(event: PointerEvent): void {
    if (this.tokenDrag && event.pointerId === this.tokenDrag.pointerId) {
      let x = this.tokenDrag.lastX;
      let y = this.tokenDrag.lastY;
      const ndc = this.toNdc(event);
      const ground = ndc && this.scene ? this.scene.groundPoint(ndc) : null;
      if (ground) {
        const position = this.normalizePosition(
          ground.x - this.tokenDrag.offsetX,
          ground.y - this.tokenDrag.offsetY,
        );
        x = position.x;
        y = position.y;
      }

      this.tokenMoveEnd.emit({ tokenId: this.tokenDrag.tokenId, x, y });
      this.releaseCapture(event.pointerId);
      this.tokenDrag = null;
      event.stopPropagation();
      return;
    }

    if (this.groundPan && event.pointerId === this.groundPan.pointerId) {
      this.releaseCapture(event.pointerId);
      this.groundPan = null;
      event.stopPropagation();
    }
  }

  onPointerCancel(event: PointerEvent): void {
    if (this.tokenDrag && event.pointerId === this.tokenDrag.pointerId) {
      this.tokenDrag = null;
    }
    if (this.groundPan && event.pointerId === this.groundPan.pointerId) {
      this.groundPan = null;
    }
    this.releaseCapture(event.pointerId);
  }

  onDblClick(event: MouseEvent): void {
    if (!this.scene) {
      return;
    }
    const ndc = this.toNdc(event);
    if (!ndc) {
      return;
    }

    const tokenId = this.scene.pick(ndc);
    if (!tokenId) {
      return;
    }
    const token = this.tokens().find((item) => item.id === tokenId);
    if (!token || !this.canControlToken(token)) {
      return;
    }

    const canvas = this.canvasElement;
    if (!canvas) {
      return;
    }
    const rect = canvas.getBoundingClientRect();
    const position = resolveMenuPosition(
      event.clientX - rect.left,
      event.clientY - rect.top,
      rect.width,
      rect.height,
    );
    this.openMenu.emit({ tokenId, x: position.x, y: position.y });
  }

  private readonly onWheel = (event: WheelEvent): void => {
    event.preventDefault();
    if (!this.scene || !this.viewportWidth || !this.viewportHeight) {
      return;
    }

    const ndc = this.toNdc(event);
    if (!ndc) {
      return;
    }
    const before = this.scene.groundPoint(ndc);
    if (!before) {
      return;
    }

    const nextZoom = clampZoom(
      this.currentZoom + (event.deltaY < 0 ? BOARD3D_ZOOM_STEP : -BOARD3D_ZOOM_STEP),
    );
    if (nextZoom === this.currentZoom) {
      return;
    }

    this.currentZoom = nextZoom;
    this.applyCurrentView();

    const after = this.scene.groundPoint(ndc);
    if (!after) {
      return;
    }
    this.targetX += before.x - after.x;
    this.targetZ += before.y - after.y;
    this.applyCurrentView();
    this.emitViewChange();
  };

  private readonly tick = (): void => {
    if (this.scene) {
      this.scene.render(performance.now());
    }
    this.animationFrame = requestAnimationFrame(this.tick);
  };

  private canControlToken(token: Token): boolean {
    if (this.role() === 'dm') {
      return true;
    }
    return this.role() === 'player' && this.claimedTokenId() === token.id;
  }

  private normalizePosition(x: number, y: number): { x: number; y: number } {
    return normalizeTokenPosition(
      x,
      y,
      this.settings()?.boardWidth ?? 1600,
      this.settings()?.boardHeight ?? 900,
      this.settings()?.gridSize ?? 50,
      this.settings()?.snapToGrid ?? false,
    );
  }

  private toNdc(event: { clientX: number; clientY: number }): NdcPoint | null {
    const canvas = this.canvasElement;
    if (!canvas) {
      return null;
    }
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) {
      return null;
    }
    return {
      x: ((event.clientX - rect.left) / rect.width) * 2 - 1,
      y: -(((event.clientY - rect.top) / rect.height) * 2 - 1),
    };
  }

  private adoptView(zoom: number, panX: number, panY: number): void {
    if (!this.scene || !this.viewportWidth || !this.viewportHeight || zoom <= 0) {
      this.currentZoom = zoom;
      return;
    }
    this.currentZoom = zoom;
    const target = targetFromView(panX, panY, zoom, this.viewportWidth, this.viewportHeight);
    this.targetX = target.x;
    this.targetZ = target.z;
    this.applyCurrentView();
  }

  private applyCurrentView(): void {
    if (!this.scene || !this.viewportWidth || !this.viewportHeight) {
      return;
    }
    this.scene.setView(
      this.currentZoom,
      this.targetX,
      this.targetZ,
      this.viewportWidth,
      this.viewportHeight,
    );
  }

  private emitViewChange(): void {
    const view = viewFromTarget(
      this.targetX,
      this.targetZ,
      this.currentZoom,
      this.viewportWidth,
      this.viewportHeight,
    );
    this.viewChange.emit({ zoom: this.currentZoom, panX: view.panX, panY: view.panY });
  }

  private releaseCapture(pointerId: number): void {
    try {
      this.canvasElement?.releasePointerCapture(pointerId);
    } catch {
      // El navegador puede haber liberado la captura automáticamente.
    }
  }
}
