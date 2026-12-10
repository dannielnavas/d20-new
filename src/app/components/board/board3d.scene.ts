import * as THREE from 'three';

import { RoomSettings, Token } from '../../types/room';
import {
  BOARD3D_ELEVATION_DEG,
  BOARD3D_FOV,
  boardFromWorld,
  cameraDistance,
  conditionEmoji,
  frameColorHex,
  groundCoverUv,
  hpBarColor,
  worldFromBoard,
} from './board3d.utils';

const FACE_SIZE = 256;
const LABEL_WIDTH = 512;
const LABEL_HEIGHT = 160;
const BASE_HEIGHT = 6;
const TABLE_OVERHANG = 400;
const PING_LIFETIME_MS = 1000;
const PING_BASE_RADIUS = 24;

interface FigureRecord {
  group: THREE.Group;
  base: THREE.Mesh;
  face: THREE.Mesh;
  label: THREE.Sprite;
  baseMaterial: THREE.MeshStandardMaterial;
  faceMaterial: THREE.MeshStandardMaterial;
  faceTexture: THREE.CanvasTexture;
  labelTexture: THREE.CanvasTexture;
  faceContext: CanvasRenderingContext2D;
  labelContext: CanvasRenderingContext2D;
  faceImage: HTMLImageElement | null;
  faceImageSrc: string | null;
  faceGrayscale: boolean;
  faceKey: string;
  labelKey: string;
  sizeKey: string;
  colorKey: string;
  opacityKey: string;
  lastToken: Token;
}

interface PingRecord {
  mesh: THREE.Mesh;
  material: THREE.MeshBasicMaterial;
  startedAt: number;
}

function roundedRectPath(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
): void {
  const r = Math.min(radius, width / 2, height / 2);
  context.beginPath();
  context.moveTo(x + r, y);
  context.arcTo(x + width, y, x + width, y + height, r);
  context.arcTo(x + width, y + height, x, y + height, r);
  context.arcTo(x, y + height, x, y, r);
  context.arcTo(x, y, x + width, y, r);
  context.closePath();
}

function fillRoundedRect(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
  fill: string,
  stroke?: string,
): void {
  roundedRectPath(context, x, y, width, height, radius);
  context.fillStyle = fill;
  context.fill();
  if (stroke) {
    context.lineWidth = 2;
    context.strokeStyle = stroke;
    context.stroke();
  }
}

export class Board3dScene {
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene: THREE.Scene;
  private readonly camera: THREE.PerspectiveCamera;
  private readonly raycaster = new THREE.Raycaster();
  private readonly groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  private readonly textureLoader = new THREE.TextureLoader();
  private readonly groundMaterial: THREE.MeshStandardMaterial;
  private readonly groundMesh: THREE.Mesh;
  private readonly tableMesh: THREE.Mesh;
  private readonly directionLight: THREE.DirectionalLight;
  private readonly figures = new Map<string, FigureRecord>();
  private readonly pickables: THREE.Object3D[] = [];
  private readonly pings = new Map<string, PingRecord>();

  private boardWidth = 1600;
  private boardHeight = 900;
  private gridSize = 50;
  private backgroundKey = '';
  private gridKey = '';
  private gridTexture: THREE.CanvasTexture | null = null;
  private backgroundTexture: THREE.Texture | null = null;
  private videoElement: HTMLVideoElement | null = null;
  private disposed = false;

  constructor(canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.Fog(0x020617, 1800, 5200);
    this.camera = new THREE.PerspectiveCamera(BOARD3D_FOV, 1, 1, 9000);

    const hemisphere = new THREE.HemisphereLight(0xdbeafe, 0x334155, 1.1);
    this.scene.add(hemisphere);

    this.directionLight = new THREE.DirectionalLight(0xffffff, 2.4);
    this.directionLight.position.set(420, 1400, 620);
    this.directionLight.castShadow = true;
    this.directionLight.shadow.mapSize.set(2048, 2048);
    this.directionLight.shadow.bias = -0.0005;
    this.directionLight.shadow.normalBias = 1;
    this.scene.add(this.directionLight);
    this.scene.add(this.directionLight.target);

    this.groundMaterial = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.95,
      metalness: 0,
    });
    const groundGeometry = new THREE.PlaneGeometry(1, 1);
    groundGeometry.rotateX(-Math.PI / 2);
    this.groundMesh = new THREE.Mesh(groundGeometry, this.groundMaterial);
    this.groundMesh.receiveShadow = true;
    this.scene.add(this.groundMesh);

    const tableMaterial = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 1,
      metalness: 0,
    });
    const tableGeometry = new THREE.PlaneGeometry(1, 1);
    tableGeometry.rotateX(-Math.PI / 2);
    this.tableMesh = new THREE.Mesh(tableGeometry, tableMaterial);
    this.tableMesh.receiveShadow = true;
    this.tableMesh.position.y = -0.5;
    this.scene.add(this.tableMesh);

    this.updateBoardMeshes();
  }

  setSize(width: number, height: number): void {
    if (this.disposed || !width || !height) {
      return;
    }
    this.renderer.setSize(width, height, false);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
  }

  setView(
    zoom: number,
    targetX: number,
    targetZ: number,
    viewportWidth: number,
    viewportHeight: number,
  ): void {
    if (this.disposed || zoom <= 0 || !viewportWidth || !viewportHeight) {
      return;
    }

    const distance = cameraDistance(zoom, viewportHeight);
    const elevation = THREE.MathUtils.degToRad(BOARD3D_ELEVATION_DEG);
    const target = worldFromBoard(targetX, targetZ, this.boardWidth, this.boardHeight);

    this.camera.position.set(
      target.x,
      distance * Math.sin(elevation),
      target.z + distance * Math.cos(elevation),
    );
    this.camera.lookAt(target.x, 0, target.z);
    this.camera.aspect = viewportWidth / viewportHeight;
    this.camera.updateProjectionMatrix();
  }

  applySettings(settings: RoomSettings | null): void {
    if (this.disposed) {
      return;
    }

    const boardWidth = settings?.boardWidth ?? 1600;
    const boardHeight = settings?.boardHeight ?? 900;
    const gridSize = settings?.gridSize ?? 50;

    if (
      boardWidth !== this.boardWidth ||
      boardHeight !== this.boardHeight ||
      gridSize !== this.gridSize
    ) {
      this.boardWidth = boardWidth;
      this.boardHeight = boardHeight;
      this.gridSize = gridSize;
      this.updateBoardMeshes();
    }

    this.applyBackground(settings);
  }

  syncTokens(tokens: Token[], canControl: (token: Token) => boolean): void {
    if (this.disposed) {
      return;
    }

    const seen = new Set<string>();
    for (const token of tokens) {
      seen.add(token.id);
      const controllable = canControl(token);
      const frameHex = frameColorHex(token.frameColor, controllable);
      const finalSize = this.gridSize * (token.size || 1);
      const record = this.figures.get(token.id) ?? this.createFigure(token);
      this.updateFigure(record, token, frameHex, finalSize);
    }

    for (const [id, record] of [...this.figures]) {
      if (!seen.has(id)) {
        this.removeFigure(id, record);
      }
    }
  }

  syncPings(pings: Array<{ id: string; x: number; y: number }>): void {
    if (this.disposed) {
      return;
    }

    const seen = new Set<string>();
    for (const ping of pings) {
      seen.add(ping.id);
      if (this.pings.has(ping.id)) {
        continue;
      }

      const geometry = new THREE.RingGeometry(0.84, 1, 48);
      geometry.rotateX(-Math.PI / 2);
      const material = new THREE.MeshBasicMaterial({
        color: 0xfbbf24,
        transparent: true,
        opacity: 0.9,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(geometry, material);
      const position = worldFromBoard(ping.x, ping.y, this.boardWidth, this.boardHeight);
      mesh.position.set(position.x, 1.5, position.z);
      mesh.scale.setScalar(PING_BASE_RADIUS);
      this.scene.add(mesh);
      this.pings.set(ping.id, { mesh, material, startedAt: performance.now() });
    }

    for (const [id, record] of [...this.pings]) {
      if (!seen.has(id)) {
        this.scene.remove(record.mesh);
        record.mesh.geometry.dispose();
        record.material.dispose();
        this.pings.delete(id);
      }
    }
  }

  moveFigure(tokenId: string, boardX: number, boardY: number): void {
    const record = this.figures.get(tokenId);
    if (!record) {
      return;
    }
    const position = worldFromBoard(boardX, boardY, this.boardWidth, this.boardHeight);
    record.group.position.set(position.x, 0, position.z);
  }

  pick(ndc: { x: number; y: number }): string | null {
    if (this.disposed) {
      return null;
    }
    this.raycaster.setFromCamera(new THREE.Vector2(ndc.x, ndc.y), this.camera);
    const hits = this.raycaster.intersectObjects(this.pickables, false);
    for (const hit of hits) {
      const tokenId = hit.object.userData['tokenId'];
      if (typeof tokenId === 'string') {
        return tokenId;
      }
    }
    return null;
  }

  groundPoint(ndc: { x: number; y: number }): { x: number; y: number } | null {
    if (this.disposed) {
      return null;
    }
    this.raycaster.setFromCamera(new THREE.Vector2(ndc.x, ndc.y), this.camera);
    const hit = this.raycaster.ray.intersectPlane(this.groundPlane, new THREE.Vector3());
    if (!hit) {
      return null;
    }
    return boardFromWorld(hit.x, hit.z, this.boardWidth, this.boardHeight);
  }

  render(now: number): void {
    if (this.disposed) {
      return;
    }

    for (const record of this.pings.values()) {
      const progress = Math.min(1, (now - record.startedAt) / PING_LIFETIME_MS);
      record.mesh.scale.setScalar(PING_BASE_RADIUS * (1 + 2 * progress));
      record.material.opacity = 0.9 * (1 - progress);
    }

    this.renderer.render(this.scene, this.camera);
  }

  dispose(): void {
    if (this.disposed) {
      return;
    }
    this.disposed = true;

    for (const [id, record] of [...this.figures]) {
      this.removeFigure(id, record);
    }
    for (const record of [...this.pings.values()]) {
      this.scene.remove(record.mesh);
      record.mesh.geometry.dispose();
      record.material.dispose();
    }
    this.pings.clear();

    this.clearBackground();
    this.gridTexture?.dispose();
    this.gridTexture = null;

    this.groundMesh.geometry.dispose();
    this.groundMaterial.dispose();
    this.tableMesh.geometry.dispose();
    (this.tableMesh.material as THREE.Material).dispose();
    this.directionLight.shadow.map?.dispose();

    this.renderer.dispose();
  }

  private updateBoardMeshes(): void {
    this.groundMesh.scale.set(this.boardWidth, 1, this.boardHeight);
    this.tableMesh.scale.set(
      this.boardWidth + TABLE_OVERHANG * 2,
      1,
      this.boardHeight + TABLE_OVERHANG * 2,
    );

    const half = Math.max(this.boardWidth, this.boardHeight) / 2 + TABLE_OVERHANG;
    const shadowCamera = this.directionLight.shadow.camera;
    shadowCamera.left = -half;
    shadowCamera.right = half;
    shadowCamera.top = half;
    shadowCamera.bottom = -half;
    shadowCamera.near = 100;
    shadowCamera.far = 4000;
    shadowCamera.updateProjectionMatrix();
    this.directionLight.target.position.set(0, 0, 0);
  }

  private applyBackground(settings: RoomSettings | null): void {
    const type = settings?.backgroundType ?? 'image';
    const url = settings?.backgroundUrl?.trim() ?? '';
    const key = `${type}|${url}|${this.gridSize}|${this.boardWidth}|${this.boardHeight}`;
    if (key === this.backgroundKey) {
      return;
    }
    this.backgroundKey = key;
    this.clearBackground();

    if (type === 'image' && url) {
      this.textureLoader.load(
        url,
        (texture) => {
          if (this.disposed || key !== this.backgroundKey) {
            texture.dispose();
            return;
          }
          texture.colorSpace = THREE.SRGBColorSpace;
          const image = texture.image as HTMLImageElement;
          const uv = groundCoverUv(
            image.naturalWidth || image.width,
            image.naturalHeight || image.height,
            this.boardWidth,
            this.boardHeight,
          );
          texture.repeat.set(uv.repeatX, uv.repeatY);
          texture.offset.set(uv.offsetX, uv.offsetY);
          this.backgroundTexture = texture;
          this.setGroundMap(texture);
        },
        undefined,
        () => {
          if (this.disposed || key !== this.backgroundKey) {
            return;
          }
          this.setGroundMap(this.ensureGridTexture());
        },
      );
      return;
    }

    if (type === 'video' && url) {
      const video = document.createElement('video');
      video.crossOrigin = 'anonymous';
      video.loop = true;
      video.muted = true;
      video.playsInline = true;
      video.autoplay = true;
      video.src = url;
      this.videoElement = video;

      video.addEventListener(
        'loadedmetadata',
        () => {
          if (this.disposed || key !== this.backgroundKey) {
            return;
          }
          const texture = new THREE.VideoTexture(video);
          texture.colorSpace = THREE.SRGBColorSpace;
          const uv = groundCoverUv(
            video.videoWidth,
            video.videoHeight,
            this.boardWidth,
            this.boardHeight,
          );
          texture.repeat.set(uv.repeatX, uv.repeatY);
          texture.offset.set(uv.offsetX, uv.offsetY);
          this.backgroundTexture = texture;
          this.setGroundMap(texture);
          void video.play().catch(() => {
            // Autoplay puede requerir gesto del usuario; el intento se repite en pointer events.
          });
        },
        { once: true },
      );
      video.addEventListener(
        'error',
        () => {
          if (this.disposed || key !== this.backgroundKey) {
            return;
          }
          this.setGroundMap(this.ensureGridTexture());
        },
        { once: true },
      );
      return;
    }

    this.setGroundMap(this.ensureGridTexture());
  }

  private clearBackground(): void {
    this.backgroundTexture?.dispose();
    this.backgroundTexture = null;

    if (this.videoElement) {
      this.videoElement.pause();
      this.videoElement.removeAttribute('src');
      this.videoElement.load();
      this.videoElement = null;
    }
  }

  private setGroundMap(texture: THREE.Texture | null): void {
    this.groundMaterial.map = texture;
    this.groundMaterial.needsUpdate = true;
  }

  private ensureGridTexture(): THREE.CanvasTexture | null {
    const key = `${this.gridSize}|${this.boardWidth}|${this.boardHeight}`;
    if (this.gridTexture && this.gridKey === key) {
      return this.gridTexture;
    }

    this.gridTexture?.dispose();
    this.gridTexture = null;

    const width = Math.min(2048, Math.round(this.boardWidth));
    const height = Math.max(1, Math.round(width * (this.boardHeight / this.boardWidth)));
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext('2d');
    if (!context) {
      return null;
    }

    context.fillStyle = '#0f172a';
    context.fillRect(0, 0, width, height);

    const cell = Math.max(8, this.gridSize * (width / this.boardWidth));
    for (let x = 0, index = 0; x <= width; x += cell, index += 1) {
      context.lineWidth = index % 5 === 0 ? 2 : 1;
      context.strokeStyle = index % 5 === 0 ? 'rgba(148,163,184,0.28)' : 'rgba(148,163,184,0.12)';
      context.beginPath();
      context.moveTo(Math.min(x, width), 0);
      context.lineTo(Math.min(x, width), height);
      context.stroke();
    }
    for (let y = 0, index = 0; y <= height; y += cell, index += 1) {
      context.lineWidth = index % 5 === 0 ? 2 : 1;
      context.strokeStyle = index % 5 === 0 ? 'rgba(148,163,184,0.28)' : 'rgba(148,163,184,0.12)';
      context.beginPath();
      context.moveTo(0, Math.min(y, height));
      context.lineTo(width, Math.min(y, height));
      context.stroke();
    }

    context.lineWidth = 3;
    context.strokeStyle = 'rgba(148,163,184,0.5)';
    context.strokeRect(1.5, 1.5, width - 3, height - 3);

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    this.gridTexture = texture;
    this.gridKey = key;
    return texture;
  }

  private createFigure(token: Token): FigureRecord {
    const group = new THREE.Group();

    const baseGeometry = new THREE.CylinderGeometry(1, 1, 1, 48);
    const baseMaterial = new THREE.MeshStandardMaterial({
      color: 0x64748b,
      roughness: 0.5,
      metalness: 0.2,
      transparent: true,
    });
    const base = new THREE.Mesh(baseGeometry, baseMaterial);
    base.castShadow = true;

    const faceCanvas = document.createElement('canvas');
    faceCanvas.width = FACE_SIZE;
    faceCanvas.height = FACE_SIZE;
    const faceContext = faceCanvas.getContext('2d');
    const faceTexture = new THREE.CanvasTexture(faceCanvas);
    faceTexture.colorSpace = THREE.SRGBColorSpace;
    const faceMaterial = new THREE.MeshStandardMaterial({
      map: faceTexture,
      transparent: true,
      alphaTest: 0.4,
      side: THREE.DoubleSide,
      roughness: 0.85,
      metalness: 0,
    });
    const face = new THREE.Mesh(new THREE.CircleGeometry(0.5, 56), faceMaterial);
    face.castShadow = true;

    const labelCanvas = document.createElement('canvas');
    labelCanvas.width = LABEL_WIDTH;
    labelCanvas.height = LABEL_HEIGHT;
    const labelContext = labelCanvas.getContext('2d');
    const labelTexture = new THREE.CanvasTexture(labelCanvas);
    labelTexture.colorSpace = THREE.SRGBColorSpace;
    const label = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: labelTexture, transparent: true, depthWrite: false }),
    );
    label.renderOrder = 10;

    if (!faceContext || !labelContext) {
      throw new Error('Canvas2D no disponible');
    }

    base.userData['tokenId'] = token.id;
    face.userData['tokenId'] = token.id;
    label.userData['tokenId'] = token.id;

    group.add(base, face, label);
    this.scene.add(group);
    this.pickables.push(base, face, label);

    const record: FigureRecord = {
      group,
      base,
      face,
      label,
      baseMaterial,
      faceMaterial,
      faceTexture,
      labelTexture,
      faceContext,
      labelContext,
      faceImage: null,
      faceImageSrc: null,
      faceGrayscale: false,
      faceKey: '',
      labelKey: '',
      sizeKey: '',
      colorKey: '',
      opacityKey: '',
      lastToken: token,
    };
    this.figures.set(token.id, record);
    return record;
  }

  private updateFigure(
    record: FigureRecord,
    token: Token,
    frameHex: string,
    finalSize: number,
  ): void {
    record.lastToken = token;

    const position = worldFromBoard(token.x, token.y, this.boardWidth, this.boardHeight);
    record.group.position.set(position.x, 0, position.z);
    record.group.rotation.y = -THREE.MathUtils.degToRad(token.rotation ?? 0);

    const sizeKey = String(finalSize);
    if (record.sizeKey !== sizeKey) {
      record.sizeKey = sizeKey;
      record.base.scale.set(finalSize * 0.46, BASE_HEIGHT, finalSize * 0.46);
      record.base.position.y = BASE_HEIGHT / 2;
      record.face.scale.setScalar(finalSize * 0.92);
      record.face.position.y = BASE_HEIGHT + finalSize * 0.46;
      const labelWidth = Math.max(finalSize * 1.7, 96);
      const labelHeight = (labelWidth * LABEL_HEIGHT) / LABEL_WIDTH;
      record.label.scale.set(labelWidth, labelHeight, 1);
      record.label.position.y = BASE_HEIGHT + finalSize * 0.92 + labelHeight / 2 + 6;
    }

    if (record.colorKey !== frameHex) {
      record.colorKey = frameHex;
      record.baseMaterial.color.set(frameHex);
    }

    const conditions = token.conditions ?? [];
    const grayscale = conditions.includes('Inconsciente');
    const faceKey = `${token.imageUrl ?? ''}|${token.name}|${frameHex}|${grayscale}`;
    if (record.faceKey !== faceKey) {
      record.faceKey = faceKey;
      record.faceGrayscale = grayscale;
      this.drawFace(record, token, frameHex, grayscale);
    }

    const invisible = conditions.includes('Invisible');
    const opacityKey = invisible ? '0.6' : '1';
    if (record.opacityKey !== opacityKey) {
      record.opacityKey = opacityKey;
      const opacity = invisible ? 0.6 : 1;
      record.faceMaterial.opacity = opacity;
      record.baseMaterial.opacity = opacity;
      record.baseMaterial.transparent = invisible;
    }

    const labelKey = `${token.name}|${token.hp ?? ''}|${token.maxHp ?? ''}|${token.ac ?? ''}|${conditions.join(',')}`;
    if (record.labelKey !== labelKey) {
      record.labelKey = labelKey;
      this.drawLabel(record, token, frameHex);
    }
  }

  private drawFace(record: FigureRecord, token: Token, frameHex: string, grayscale: boolean): void {
    const context = record.faceContext;
    const url = token.imageUrl?.trim() ?? '';
    const initials = (token.name || '??').slice(0, 2).toUpperCase();

    context.clearRect(0, 0, FACE_SIZE, FACE_SIZE);
    context.save();
    context.beginPath();
    context.arc(128, 128, 116, 0, Math.PI * 2);
    context.clip();

    const image = record.faceImage && record.faceImageSrc === url ? record.faceImage : null;
    if (image) {
      const naturalWidth = image.naturalWidth || image.width;
      const naturalHeight = image.naturalHeight || image.height;
      if (naturalWidth && naturalHeight) {
        const box = 232;
        const scale = Math.max(box / naturalWidth, box / naturalHeight);
        const drawWidth = naturalWidth * scale;
        const drawHeight = naturalHeight * scale;
        if (grayscale) {
          context.filter = 'grayscale(1)';
        }
        context.drawImage(image, 128 - drawWidth / 2, 128 - drawHeight / 2, drawWidth, drawHeight);
        context.filter = 'none';
      }
    } else {
      context.fillStyle = '#1e293b';
      context.fillRect(0, 0, FACE_SIZE, FACE_SIZE);
      context.fillStyle = '#e2e8f0';
      context.font = 'bold 84px system-ui, sans-serif';
      context.textAlign = 'center';
      context.textBaseline = 'middle';
      context.fillText(initials, 128, 132);
    }
    context.restore();

    context.lineWidth = 14;
    context.strokeStyle = frameHex;
    context.beginPath();
    context.arc(128, 128, 123, 0, Math.PI * 2);
    context.stroke();
    record.faceTexture.needsUpdate = true;

    if (url && record.faceImageSrc !== url) {
      record.faceImageSrc = url;
      record.faceImage = null;
      const pending = new Image();
      pending.crossOrigin = 'anonymous';
      pending.onload = () => {
        if (this.disposed || record.faceImageSrc !== url) {
          return;
        }
        record.faceImage = pending;
        this.drawFace(record, record.lastToken, record.colorKey, record.faceGrayscale);
      };
      pending.src = url;
    }
  }

  private drawLabel(record: FigureRecord, token: Token, frameHex: string): void {
    const context = record.labelContext;
    context.clearRect(0, 0, LABEL_WIDTH, LABEL_HEIGHT);
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    let y = 8;

    const conditions = token.conditions ?? [];
    if (conditions.length > 0) {
      const text = conditions.map((condition) => conditionEmoji(condition)).join(' ');
      context.font = '26px "Apple Color Emoji", "Segoe UI Emoji", system-ui, sans-serif';
      const textWidth = context.measureText(text).width;
      const pillWidth = Math.min(LABEL_WIDTH - 16, textWidth + 24);
      fillRoundedRect(
        context,
        (LABEL_WIDTH - pillWidth) / 2,
        y,
        pillWidth,
        36,
        10,
        'rgba(2,6,23,0.92)',
        'rgba(51,65,85,0.9)',
      );
      context.fillStyle = '#e2e8f0';
      context.fillText(text, LABEL_WIDTH / 2, y + 19);
      y += 44;
    }

    if (token.hp !== undefined && token.maxHp) {
      const percentage = Math.max(0, Math.min(100, (token.hp / token.maxHp) * 100));
      const critical = percentage <= 20;
      const barX = critical ? 74 : 44;
      const barWidth = LABEL_WIDTH - barX * 2;
      const barHeight = 20;

      if (critical) {
        context.font = '24px "Apple Color Emoji", "Segoe UI Emoji", system-ui, sans-serif';
        context.fillStyle = '#f8fafc';
        context.fillText('💀', barX - 30, y + barHeight / 2 + 1);
      }

      fillRoundedRect(context, barX, y, barWidth, barHeight, 10, '#020617', 'rgba(71,85,105,0.9)');
      context.save();
      roundedRectPath(context, barX, y, barWidth, barHeight, 10);
      context.clip();
      context.fillStyle = hpBarColor(percentage);
      context.fillRect(barX, y, (barWidth * percentage) / 100, barHeight);
      context.restore();

      context.font = 'bold 13px ui-monospace, monospace';
      context.fillStyle = '#f8fafc';
      context.fillText(`${token.hp}/${token.maxHp}`, LABEL_WIDTH / 2, y + barHeight / 2 + 1);
      y += 34;
    }

    let name = token.name || 'Sin nombre';
    if (token.ac !== undefined) {
      name = `${name}  🛡${token.ac}`;
    }
    context.font = 'bold 28px system-ui, sans-serif';
    let display = name;
    const maxWidth = LABEL_WIDTH - 48;
    while (display.length > 0 && context.measureText(display).width > maxWidth) {
      display = display.slice(0, -1);
    }
    if (display !== name) {
      display = `${display}…`;
    }

    const textWidth = context.measureText(display).width;
    const pillWidth = textWidth + 28;
    fillRoundedRect(
      context,
      (LABEL_WIDTH - pillWidth) / 2,
      y,
      pillWidth,
      40,
      12,
      'rgba(15,23,42,0.95)',
      frameHex,
    );
    context.fillStyle = '#f1f5f9';
    context.fillText(display, LABEL_WIDTH / 2, y + 21);

    record.labelTexture.needsUpdate = true;
  }

  private removeFigure(id: string, record: FigureRecord): void {
    this.scene.remove(record.group);
    for (const mesh of [record.base, record.face, record.label]) {
      const index = this.pickables.indexOf(mesh);
      if (index >= 0) {
        this.pickables.splice(index, 1);
      }
    }
    record.base.geometry.dispose();
    record.face.geometry.dispose();
    record.baseMaterial.dispose();
    record.faceMaterial.dispose();
    (record.label.material as THREE.Material).dispose();
    record.faceTexture.dispose();
    record.labelTexture.dispose();
    this.figures.delete(id);
  }
}
