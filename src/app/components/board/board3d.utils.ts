export const BOARD3D_FOV = 50;
export const BOARD3D_ELEVATION_DEG = 55;
export const BOARD3D_MIN_ZOOM = 0.2;
export const BOARD3D_MAX_ZOOM = 3;
export const BOARD3D_ZOOM_STEP = 0.08;
export const QUICK_MENU_WIDTH = 288;
export const QUICK_MENU_HEIGHT = 350;

const FRAME_HEX: Record<string, string> = {
  red: '#f43f5e',
  green: '#10b981',
  blue: '#0ea5e9',
  yellow: '#f59e0b',
  purple: '#8b5cf6',
  orange: '#f97316',
};

export const FRAME_DEFAULT_CONTROLLABLE = '#34d399';
export const FRAME_DEFAULT_NEUTRAL = '#64748b';

export interface BoardPoint {
  x: number;
  y: number;
}

export interface ViewTarget {
  x: number;
  z: number;
}

export interface CoverUv {
  repeatX: number;
  repeatY: number;
  offsetX: number;
  offsetY: number;
}

export function frameColorHex(frameColor?: string | null, controllable = false): string {
  if (!frameColor) {
    return controllable ? FRAME_DEFAULT_CONTROLLABLE : FRAME_DEFAULT_NEUTRAL;
  }

  return FRAME_HEX[frameColor.toLowerCase()] ?? FRAME_DEFAULT_NEUTRAL;
}

export function hpBarColor(percentage: number): string {
  if (percentage > 50) {
    return '#10b981';
  }
  if (percentage > 20) {
    return '#f59e0b';
  }
  return '#f43f5e';
}

export function clampZoom(zoom: number): number {
  return Math.max(BOARD3D_MIN_ZOOM, Math.min(BOARD3D_MAX_ZOOM, zoom));
}

export function normalizeTokenPosition(
  x: number,
  y: number,
  boardWidth: number,
  boardHeight: number,
  gridSize: number,
  snapToGrid: boolean,
): BoardPoint {
  let nextX = Math.max(0, Math.min(boardWidth, x));
  let nextY = Math.max(0, Math.min(boardHeight, y));

  if (snapToGrid && gridSize > 0) {
    nextX = Math.round(nextX / gridSize) * gridSize;
    nextY = Math.round(nextY / gridSize) * gridSize;
  }

  return { x: Math.round(nextX), y: Math.round(nextY) };
}

export function worldFromBoard(
  boardX: number,
  boardY: number,
  boardWidth: number,
  boardHeight: number,
): ViewTarget {
  return { x: boardX - boardWidth / 2, z: boardY - boardHeight / 2 };
}

export function boardFromWorld(
  worldX: number,
  worldZ: number,
  boardWidth: number,
  boardHeight: number,
): BoardPoint {
  return { x: worldX + boardWidth / 2, y: worldZ + boardHeight / 2 };
}

export function cameraDistance(zoom: number, viewportHeight: number): number {
  const halfFovRadians = ((BOARD3D_FOV / 2) * Math.PI) / 180;
  return viewportHeight / (2 * Math.max(zoom, 0.0001) * Math.tan(halfFovRadians));
}

export function targetFromView(
  panX: number,
  panY: number,
  zoom: number,
  viewportWidth: number,
  viewportHeight: number,
): ViewTarget {
  return {
    x: (viewportWidth / 2 - panX) / zoom,
    z: (viewportHeight / 2 - panY) / zoom,
  };
}

export function viewFromTarget(
  targetX: number,
  targetZ: number,
  zoom: number,
  viewportWidth: number,
  viewportHeight: number,
): { panX: number; panY: number } {
  return {
    panX: viewportWidth / 2 - targetX * zoom,
    panY: viewportHeight / 2 - targetZ * zoom,
  };
}

export function resolveMenuPosition(
  clickX: number,
  clickY: number,
  areaWidth: number,
  areaHeight: number,
): BoardPoint {
  let posX = clickX + 15;
  let posY = clickY - 50;

  if (posX + QUICK_MENU_WIDTH > areaWidth) {
    posX = clickX - QUICK_MENU_WIDTH - 15;
  }
  if (posY + QUICK_MENU_HEIGHT > areaHeight) {
    posY = areaHeight - QUICK_MENU_HEIGHT - 15;
  }
  if (posY < 10) {
    posY = 10;
  }

  return { x: posX, y: posY };
}

export function groundCoverUv(
  imageWidth: number,
  imageHeight: number,
  planeWidth: number,
  planeHeight: number,
): CoverUv {
  if (!imageWidth || !imageHeight || !planeWidth || !planeHeight) {
    return { repeatX: 1, repeatY: 1, offsetX: 0, offsetY: 0 };
  }

  const scale = Math.max(planeWidth / imageWidth, planeHeight / imageHeight);
  const repeatX = planeWidth / (imageWidth * scale);
  const repeatY = planeHeight / (imageHeight * scale);

  return {
    repeatX,
    repeatY,
    offsetX: (1 - repeatX) / 2,
    offsetY: (1 - repeatY) / 2,
  };
}

export const CONDITION_EMOJI: Record<string, string> = {
  Envenenado: '🤢',
  Derribado: '🛌',
  Cegado: '🙈',
  Ensordecido: '🙉',
  Asustado: '😨',
  Paralizado: '⚡',
  Inconsciente: '💤',
  Incapacitado: '✖️',
  Invisible: '👻',
  Hechizado: '💖',
};

export function conditionEmoji(condition: string): string {
  return CONDITION_EMOJI[condition] ?? '❓';
}
