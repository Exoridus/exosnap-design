import { describe, expect, it } from 'vitest';
import {
  createGamepadOverlayState,
  gamepadDeviceIds,
  gamepadDeviceMenuEntries,
  gamepadDeviceValue,
  gamepadLayoutChoices,
  gamepadOverlayReducer,
  gamepadStatus,
  gamepadTarget,
  gamepadViewChoices,
} from '../src/mocks/gamepadOverlay';

describe('released controller source settings', () => {
  it('accepts the 20 artwork identifiers plus automatic without making layout imply 3D support', () => {
    expect(gamepadLayoutChoices).toHaveLength(21);
    let state = createGamepadOverlayState();
    state = gamepadOverlayReducer(state, {
      type: 'select',
      target: gamepadTarget(state),
      action: 'select-device',
      value: gamepadDeviceIds.generic,
    });
    state = gamepadOverlayReducer(state, {
      type: 'select',
      target: gamepadTarget(state),
      action: 'select-layout',
      value: 'dualsense',
    });
    expect(state.settings.layout).toBe('dualsense');
    expect(gamepadViewChoices(state).map((choice) => [choice.value, choice.selectable])).toEqual([
      ['2d', true],
      ['3d-normal', false],
      ['3d-ghost', false],
    ]);
    expect(
      gamepadOverlayReducer(state, {
        type: 'select',
        target: gamepadTarget(state),
        action: 'select-view',
        value: '3d-normal',
      }),
    ).toBe(state);
    expect(
      gamepadOverlayReducer(state, {
        type: 'select',
        target: gamepadTarget(state),
        action: 'select-layout',
        value: 'glass',
      }),
    ).toBe(state);
  });

  it('keeps session-only device selection out of persisted settings and clears it only after a valid saved choice', () => {
    const original = createGamepadOverlayState();
    const session = gamepadOverlayReducer(original, {
      type: 'select',
      target: gamepadTarget(original),
      action: 'select-device',
      value: gamepadDeviceIds.session,
    });
    expect(gamepadDeviceValue(session)).toBe(gamepadDeviceIds.session);
    expect(session.settings.device).toBe('');
    expect(session.editRevision).toBe(original.editRevision);
    expect(gamepadStatus(session)).toBe('Controller connected (session-only identity)');
    const rejected = gamepadOverlayReducer(session, {
      type: 'select',
      target: gamepadTarget(session),
      action: 'select-device',
      value: 'unknown',
    });
    expect(rejected).toBe(session);
    const saved = gamepadOverlayReducer(session, {
      type: 'select',
      target: gamepadTarget(session),
      action: 'select-device',
      value: gamepadDeviceIds.generic,
    });
    expect(saved.sessionDevice).toBeNull();
    expect(saved.settings.device).toBe(gamepadDeviceIds.generic);
  });

  it('rejects stale identities, wrong recording scope, locked edits, and invalid opacity', () => {
    const active = createGamepadOverlayState('connected', true);
    const target = gamepadTarget(active);
    const next = gamepadOverlayReducer(active, { type: 'opacity', target, value: 0.4 });
    expect(next.opacity).toBe(0.4);
    expect(next.editRevision).not.toBe(active.editRevision);
    expect(gamepadOverlayReducer(next, { type: 'enabled', target, value: false })).toBe(next);
    for (const changed of [
      { recordScope: false },
      { sourceId: 'another-source' },
      { itemId: 'another-item' },
      { runtime: '90' },
    ]) {
      expect(
        gamepadOverlayReducer(active, {
          type: 'enabled',
          target: { ...target, ...changed },
          value: false,
        }),
      ).toBe(active);
    }
    for (const value of [NaN, -0.1, 1.1, Infinity]) {
      expect(gamepadOverlayReducer(active, { type: 'opacity', target, value })).toBe(active);
    }
    const locked = createGamepadOverlayState('locked');
    expect(
      gamepadOverlayReducer(locked, {
        type: 'enabled',
        target: gamepadTarget(locked),
        value: false,
      }),
    ).toBe(locked);
  });

  it('retains a disconnected selected controller and its unsupported 3D value for diagnosis', () => {
    const state = createGamepadOverlayState('disconnected');
    expect(state.devices.find((device) => device.value === gamepadDeviceValue(state))?.label).toBe(
      'Selected controller (disconnected)',
    );
    expect(gamepadStatus(state)).toBe('Controller disconnected');
    const unsupported = createGamepadOverlayState('unsupported-3d');
    expect(unsupported.settings.view).toBe('3d-normal');
    expect(gamepadStatus(unsupported)).toBe(
      '3D view requires a connected controller with a 3D model',
    );
    const recovered = gamepadOverlayReducer(unsupported, {
      type: 'select',
      target: gamepadTarget(unsupported),
      action: 'select-view',
      value: '2d',
    });
    expect(gamepadStatus(recovered)).toBe('Controller connected');
  });

  it('dispatches runtime Retry without inventing a hardware success', () => {
    const failed = createGamepadOverlayState('unavailable-3d');
    const retried = gamepadOverlayReducer(failed, { type: 'retry', target: gamepadTarget(failed) });
    expect(retried.retryCount).toBe(1);
    expect(gamepadStatus(retried)).toBe('Preparing 3D view');
    const noRuntime = createGamepadOverlayState('no-runtime');
    expect(
      gamepadOverlayReducer(noRuntime, { type: 'retry', target: gamepadTarget(noRuntime) }),
    ).toBe(noRuntime);
  });

  it('offers only Input device as a source-owned scene menu entry and keeps the selected choice within the native 16-choice bound', () => {
    const state = createGamepadOverlayState();
    state.devices = Array.from({ length: 22 }, (_, index) => ({
      value: String(index).padStart(64, '0'),
      label: `Fixture controller ${index}`,
      connected: true,
      native3D: false,
    }));
    state.settings.device = state.devices[21].value;
    const entries = gamepadDeviceMenuEntries(state);
    expect(entries).toHaveLength(1);
    expect(entries[0]).toMatchObject({
      label: 'Input device',
      action: 'select-device',
      sourceId: state.sourceId,
      itemId: state.itemId,
      runtime: state.runtime,
      value: state.settings.device,
    });
    expect(entries[0].choices).toHaveLength(16);
    expect(entries[0].choices.at(-1)?.value).toBe(state.settings.device);
  });
});
