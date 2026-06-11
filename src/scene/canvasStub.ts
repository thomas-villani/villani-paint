/**
 * Test-only: give jsdom canvases a no-op 2D context so Paper.js can initialize headlessly
 * without the native `canvas` package. Enough for vector math (importSVG, contains, bounds,
 * fillColor); nothing is actually rasterized. Import this BEFORE `paper` so the stub is in
 * place when Paper grabs its scratch canvas at module-load time.
 *
 * The stub is self-referential (its `.canvas.getContext()` returns itself) because Paper's
 * CanvasProvider sometimes treats a context as a canvas and re-asks for its context.
 */
const canvasLike = { width: 1, height: 1, style: {} as Record<string, unknown> } as Record<string, unknown>;

const ctxStub: Record<string, unknown> = new Proxy(
  {},
  {
    get(_t, prop) {
      switch (prop) {
        case 'canvas':
          return canvasLike;
        case 'getContext':
          return () => ctxStub;
        case 'measureText':
          return () => ({ width: 0 });
        case 'getImageData':
        case 'createImageData':
          return () => ({ data: new Uint8ClampedArray(4) });
        default:
          return () => {};
      }
    },
    set() {
      return true;
    },
  },
);
canvasLike.getContext = () => ctxStub;

const proto = (globalThis as { HTMLCanvasElement?: { prototype: HTMLCanvasElement } }).HTMLCanvasElement?.prototype;
if (proto) {
  proto.getContext = (() => ctxStub) as unknown as HTMLCanvasElement['getContext'];
}

export {};
