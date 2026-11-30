// @vitest-environment jsdom
import { beforeEach, expect, test, vi } from 'vitest';

const plugin = vi.hoisted(() => ({ native: true, vibrate: vi.fn(), impact: vi.fn() }));
vi.mock('@capacitor/core', () => ({ Capacitor: { isNativePlatform: () => plugin.native } }));
vi.mock('@capacitor/haptics', () => ({ Haptics: { vibrate: plugin.vibrate, impact: plugin.impact }, ImpactStyle: { Light: 'LIGHT' } }));

import { signalTimerDone, tickSetLogged, vibrate } from './alert';

beforeEach(() => {
  plugin.native = true;
  plugin.vibrate.mockReset().mockResolvedValue(undefined);
  plugin.impact.mockReset().mockResolvedValue(undefined);
});

test('vibrate through the Haptics plugin on the phone', async () => {
  await vibrate();
  expect(plugin.vibrate).toHaveBeenCalledWith({ duration: 600 });
});

test('vibrate through the browser outside the phone', async () => {
  plugin.native = false;
  const browserVibrate = vi.fn();
  Object.defineProperty(navigator, 'vibrate', { value: browserVibrate, configurable: true });

  await vibrate();

  expect(browserVibrate).toHaveBeenCalledWith(600);
  expect(plugin.vibrate).not.toHaveBeenCalled();
});

test('never throw when the signal fails', async () => {
  plugin.vibrate.mockRejectedValue(new Error('No vibrator'));
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
  await expect(signalTimerDone()).resolves.toBeUndefined();
});

test('tick lightly when a set is logged, on the phone and in the browser', async () => {
  await tickSetLogged();
  expect(plugin.impact).toHaveBeenCalledWith({ style: 'LIGHT' });

  plugin.native = false;
  const browserVibrate = vi.fn();
  Object.defineProperty(navigator, 'vibrate', { value: browserVibrate, configurable: true });
  await tickSetLogged();
  expect(browserVibrate).toHaveBeenCalledWith(10);
});

test('never break logging when the tick fails', async () => {
  plugin.impact.mockRejectedValue(new Error('no haptics'));
  const error = vi.spyOn(console, 'error').mockImplementation(() => {});
  await expect(tickSetLogged()).resolves.toBeUndefined();
  error.mockRestore();
});
