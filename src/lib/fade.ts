// Flat at both ends, so a fade has no point where the eye can find an edge.
const ease = (t: number) => t * t * t * (t * (6 * t - 15) + 10);

/**
 * CSS gradient stops from `from`% to `to`%, taking opacity from `a0` to `a1` along an eased curve.
 */
export function easedStops(from: number, to: number, a0: number, a1: number, n = 14): string {
  return Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n;
    const opacity = a0 + (a1 - a0) * ease(t);
    return `rgb(0 0 0 / ${opacity.toFixed(3)}) ${(from + (to - from) * t).toFixed(1)}%`;
  }).join(', ');
}
