export function snapValue(value: number, targets: number[], grid = 8, threshold = 5) {
  const nearest = targets.reduce<number | undefined>(
    (best, target) =>
      Math.abs(target - value) <= threshold &&
      (best === undefined || Math.abs(target - value) < Math.abs(best - value))
        ? target
        : best,
    undefined,
  );
  return nearest === undefined
    ? { value: Math.round(value / grid) * grid, guide: undefined }
    : { value: nearest, guide: nearest };
}
export function resizeBox(
  box: { width: number; height: number },
  delta: { x: number; y: number },
  scale: number,
  handle: string,
  snap = true,
) {
  const zoom = Number.isFinite(scale) && scale > 0 ? scale : 1;
  const quantize = (value: number) =>
    Math.max(8, snap ? Math.round(value / 8) * 8 : Math.round(value));
  return {
    width: /[we]/.test(handle)
      ? quantize(
          box.width + (delta.x / zoom) * (handle.includes('w') ? -1 : handle.includes('e') ? 1 : 0),
        )
      : box.width,
    height: /[ns]/.test(handle)
      ? quantize(
          box.height +
            (delta.y / zoom) * (handle.includes('n') ? -1 : handle.includes('s') ? 1 : 0),
        )
      : box.height,
  };
}
