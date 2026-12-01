import {
  builtinSettingsPresetNames,
  createSettingsState,
  normalizeSettingsValues,
  type SettingsState,
} from '../../mocks/settings';
import { createAudioRoutingState, type AudioRoutingState } from '../../mocks/audioRouting';

export const builtinPresetNames = builtinSettingsPresetNames;

export function validatePresetName(raw: string, takenNames: readonly string[]) {
  const name = raw.normalize('NFC').trim();
  const error = !name
    ? 'empty'
    : name.length > 80
      ? 'length'
      : ['__proto__', 'prototype', 'constructor'].includes(name.toLowerCase()) ||
          [...name].some(
            (character) => character.charCodeAt(0) < 32 || character.charCodeAt(0) === 127,
          )
        ? 'reserved'
        : takenNames.some(
              (taken) => taken.normalize('NFC').trim().toLowerCase() === name.toLowerCase(),
            )
          ? 'duplicate'
          : null;
  return { name, error };
}

function object(value: unknown, keys: readonly string[]): Record<string, unknown> {
  if (
    !value ||
    typeof value !== 'object' ||
    Array.isArray(value) ||
    ![Object.prototype, null].includes(Object.getPrototypeOf(value)) ||
    Object.keys(value).some((key) => !keys.includes(key))
  )
    throw new Error('Invalid audio routing properties.');
  return value as Record<string, unknown>;
}
function text(value: unknown, max = 512): string {
  if (typeof value !== 'string' || !value.trim() || value.length > max)
    throw new Error('Invalid audio routing text.');
  return value;
}
function number(value: unknown, min: number, max: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < min || value > max)
    throw new Error('Invalid audio routing number.');
  return value;
}
function bool(value: unknown): boolean {
  if (typeof value !== 'boolean') throw new Error('Invalid audio routing flag.');
  return value;
}
function list(value: unknown): unknown[] {
  if (!Array.isArray(value) || value.length > 128) throw new Error('Invalid audio routing list.');
  return value;
}
function unique(values: readonly string[]) {
  if (new Set(values).size !== values.length) throw new Error('Duplicate audio routing identity.');
}

/** Rebuild a bounded, typed graph; imported objects never become live state directly. */
function parseAudioRouting(input: unknown): AudioRoutingState {
  const graph = object(input, ['sources', 'tracks', 'monitorTrackIds']);
  const sources = list(graph.sources).map((input) => {
    const source = object(input, [
      'id',
      'name',
      'kind',
      'device',
      'channelMode',
      'gain',
      'muted',
      'missing',
      'highPass',
      'cutoff',
      'noiseGate',
      'threshold',
      'automaticGain',
      'target',
      'suppression',
    ]);
    if (!['system', 'microphone', 'application'].includes(String(source.kind)))
      throw new Error('Invalid audio source kind.');
    if (
      !['Auto', 'Preserve stereo', 'Mono mix', 'Left channel', 'Right channel'].includes(
        String(source.channelMode),
      )
    )
      throw new Error('Invalid audio channel mode.');
    return {
      id: text(source.id, 128),
      name: text(source.name),
      kind: source.kind as AudioRoutingState['sources'][number]['kind'],
      device: text(source.device),
      channelMode: text(source.channelMode),
      gain: number(source.gain, -60, 24),
      muted: bool(source.muted),
      ...(source.missing === undefined ? {} : { missing: bool(source.missing) }),
      highPass: bool(source.highPass),
      cutoff: number(source.cutoff, 20, 1000),
      noiseGate: bool(source.noiseGate),
      threshold: number(source.threshold, -80, 0),
      automaticGain: bool(source.automaticGain),
      target: number(source.target, -40, 0),
      suppression: bool(source.suppression),
    };
  });
  const sourceIds = sources.map((source) => source.id);
  unique(sourceIds);
  const tracks = list(graph.tracks).map((input) => {
    const track = object(input, ['id', 'name', 'enabled', 'routes']);
    const routes = list(track.routes).map((input) => {
      const route = object(input, ['id', 'sourceId', 'gain', 'muted']);
      const sourceId = text(route.sourceId, 128);
      if (!sourceIds.includes(sourceId)) throw new Error('Unknown audio route source.');
      return {
        id: text(route.id, 128),
        sourceId,
        gain: number(route.gain, -60, 24),
        muted: bool(route.muted),
      };
    });
    unique(routes.map((route) => route.sourceId));
    return {
      id: text(track.id, 128),
      name: text(track.name),
      enabled: bool(track.enabled),
      routes,
    };
  });
  const trackIds = tracks.map((track) => track.id);
  unique(trackIds);
  unique(tracks.flatMap((track) => track.routes.map((route) => route.id)));
  const monitorTrackIds =
    graph.monitorTrackIds === null
      ? null
      : list(graph.monitorTrackIds).map((value) => text(value, 128));
  if (monitorTrackIds) {
    unique(monitorTrackIds);
    if (monitorTrackIds.some((id) => !trackIds.includes(id)))
      throw new Error('Unknown audio playback track.');
  }
  return { sources, tracks, monitorTrackIds };
}

export function serializeFixturePreset(state: SettingsState): string {
  return JSON.stringify(
    {
      format: 'exosnap.settings-fixture',
      version: 1,
      name: state.values.preset,
      values: state.values,
      audioRouting: state.audioRouting,
    },
    null,
    2,
  );
}

export function parseFixturePreset(raw: string, takenNames: readonly string[]) {
  if (raw.length > 100000) throw new Error('Preset is too large.');
  const input: unknown = JSON.parse(raw);
  if (!input || typeof input !== 'object' || Array.isArray(input))
    throw new Error('Invalid fixture preset.');
  const data = input as Record<string, unknown>;
  if (
    Object.keys(data).some(
      (key) => !['format', 'version', 'name', 'values', 'audioRouting'].includes(key),
    ) ||
    data.format !== 'exosnap.settings-fixture' ||
    data.version !== 1 ||
    typeof data.name !== 'string'
  )
    throw new Error('Invalid fixture preset.');
  const { name, error } = validatePresetName(data.name, takenNames);
  if (error)
    throw new Error(
      error === 'duplicate'
        ? 'This preset name is already in use.'
        : 'Invalid preset name (1–80 characters).',
    );
  const defaults = createSettingsState().values;
  if (!data.values || typeof data.values !== 'object' || Array.isArray(data.values))
    throw new Error('Invalid preset properties.');
  const values = data.values as Record<string, unknown>;
  if (
    Object.entries(values).some(
      ([key, value]) =>
        !Object.hasOwn(defaults, key) ||
        typeof value !== typeof defaults[key] ||
        (typeof value === 'number' && !Number.isFinite(value)) ||
        (typeof value === 'string' && value.length > 4000),
    )
  )
    throw new Error('Invalid preset properties.');
  return {
    name,
    values: normalizeSettingsValues({
      ...defaults,
      ...values,
      preset: name,
    } as SettingsState['values']),
    audioRouting:
      data.audioRouting === undefined
        ? createAudioRoutingState()
        : parseAudioRouting(data.audioRouting),
  };
}

export function applyPresetValues(
  state: SettingsState,
  values: SettingsState['values'],
  audioRouting: AudioRoutingState,
): SettingsState {
  const routing = structuredClone(audioRouting);
  return {
    ...state,
    values: {
      ...values,
      // A recording preset cannot change installation ownership or an observed check result.
      updateManaged: state.values.updateManaged,
      updateState: state.values.updateState,
    },
    audioRouting: routing,
    tracks: routing.tracks.map((track) => track.name),
    trackSources: Object.fromEntries(
      routing.tracks.map((track) => [
        track.name,
        routing.sources.find((source) => source.id === track.routes[0]?.sourceId)?.name ?? '',
      ]),
    ),
  };
}
