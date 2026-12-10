import {
  BOARD3D_MAX_ZOOM,
  BOARD3D_MIN_ZOOM,
  boardFromWorld,
  cameraDistance,
  clampZoom,
  conditionEmoji,
  frameColorHex,
  groundCoverUv,
  hpBarColor,
  normalizeTokenPosition,
  resolveMenuPosition,
  targetFromView,
  viewFromTarget,
  worldFromBoard,
} from './board3d.utils';

describe('board3d utils', () => {
  it('maps frame colors with controllable fallback', () => {
    expect(frameColorHex('red')).toBe('#f43f5e');
    expect(frameColorHex('PURPLE')).toBe('#8b5cf6');
    expect(frameColorHex(undefined, true)).toBe('#34d399');
    expect(frameColorHex(undefined, false)).toBe('#64748b');
    expect(frameColorHex('unknown')).toBe('#64748b');
  });

  it('picks hp bar colors by threshold', () => {
    expect(hpBarColor(80)).toBe('#10b981');
    expect(hpBarColor(50)).toBe('#f59e0b');
    expect(hpBarColor(21)).toBe('#f59e0b');
    expect(hpBarColor(20)).toBe('#f43f5e');
  });

  it('clamps and snaps token positions like the 2D board', () => {
    expect(normalizeTokenPosition(-20, 9999, 1600, 900, 50, true)).toEqual({ x: 0, y: 900 });
    expect(normalizeTokenPosition(63, 120, 1600, 900, 50, true)).toEqual({ x: 50, y: 100 });
    expect(normalizeTokenPosition(63, 120, 1600, 900, 50, false)).toEqual({ x: 63, y: 120 });
  });

  it('round-trips board and world coordinates', () => {
    const world = worldFromBoard(1600, 900, 1600, 900);
    expect(world).toEqual({ x: 800, z: 450 });
    expect(boardFromWorld(world.x, world.z, 1600, 900)).toEqual({ x: 1600, y: 900 });
  });

  it('round-trips zoom/pan view against its target', () => {
    const target = targetFromView(120, -40, 1.5, 1000, 700);
    const view = viewFromTarget(target.x, target.z, 1.5, 1000, 700);
    expect(view.panX).toBeCloseTo(120);
    expect(view.panY).toBeCloseTo(-40);
  });

  it('keeps camera distance positive and inversely proportional to zoom', () => {
    const far = cameraDistance(1, 900);
    const near = cameraDistance(2, 900);
    expect(far).toBeGreaterThan(0);
    expect(near).toBeCloseTo(far / 2);
  });

  it('clamps zoom to the board limits', () => {
    expect(clampZoom(0.01)).toBe(BOARD3D_MIN_ZOOM);
    expect(clampZoom(99)).toBe(BOARD3D_MAX_ZOOM);
    expect(clampZoom(1)).toBe(1);
  });

  it('flips the quick menu away from the edges', () => {
    expect(resolveMenuPosition(10, 10, 800, 600)).toEqual({ x: 25, y: 10 });
    expect(resolveMenuPosition(780, 590, 800, 600)).toEqual({
      x: 780 - 288 - 15,
      y: 600 - 350 - 15,
    });
  });

  it('covers the ground plane without stretching the image', () => {
    // Imagen más ancha que el tablero: se recorta a los lados.
    const wide = groundCoverUv(2000, 1000, 1600, 900);
    expect(wide.repeatX).toBeCloseTo(1600 / 1800);
    expect(wide.repeatY).toBe(1);
    expect(wide.offsetX).toBeCloseTo((1 - wide.repeatX) / 2);

    const empty = groundCoverUv(0, 0, 1600, 900);
    expect(empty).toEqual({ repeatX: 1, repeatY: 1, offsetX: 0, offsetY: 0 });
  });

  it('resolves condition emoji with a fallback', () => {
    expect(conditionEmoji('Paralizado')).toBe('⚡');
    expect(conditionEmoji('Inexistente')).toBe('❓');
  });
});
