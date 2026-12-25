import { expect, test } from 'vitest';
import { easedStops } from '../../src/lib/fade';

test('starts and ends flat, with no jump', () => {
  const a = [...easedStops(6, 66, 0, 1).matchAll(/\/ ([\d.]+)\) ([\d.]+)%/g)].map((m) => [+m[1], +m[2]]);
  expect(a).toHaveLength(15);
  expect(a[0]).toEqual([0, 6]);
  expect(a[7]).toEqual([0.5, 36]);
  expect(a[14]).toEqual([1, 66]);
  expect(a[1][0]).toBeLessThan(0.01);
});
