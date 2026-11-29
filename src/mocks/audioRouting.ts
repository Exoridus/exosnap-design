export interface AudioSourceFixture {
  id: string;
  name: string;
  kind: 'system' | 'microphone' | 'application';
  device: string;
  channelMode: string;
  gain: number;
  muted: boolean;
  missing?: boolean;
  highPass: boolean;
  cutoff: number;
  noiseGate: boolean;
  threshold: number;
  automaticGain: boolean;
  target: number;
  suppression: boolean;
}
export interface AudioRouteFixture {
  id: string;
  sourceId: string;
  gain: number;
  muted: boolean;
}
export interface AudioTrackFixture {
  id: string;
  name: string;
  enabled: boolean;
  routes: AudioRouteFixture[];
}
export interface AudioRoutingState {
  sources: AudioSourceFixture[];
  tracks: AudioTrackFixture[];
  monitorTrackIds: string[] | null;
}

export function createAudioSource(
  kind: AudioSourceFixture['kind'],
  id: string,
): AudioSourceFixture {
  return {
    id,
    kind,
    name: kind === 'system' ? 'System' : kind === 'microphone' ? 'Microphone' : 'Application audio',
    device: kind === 'microphone' ? 'Default microphone' : 'Default device',
    channelMode: 'Auto',
    gain: 0,
    muted: false,
    highPass: false,
    cutoff: 80,
    noiseGate: false,
    threshold: -45,
    automaticGain: false,
    target: -18,
    suppression: false,
  };
}
export function createAudioRoutingState(): AudioRoutingState {
  return {
    sources: [createAudioSource('system', 'system')],
    tracks: [
      {
        id: 'audio-1',
        name: 'Audio 1',
        enabled: true,
        routes: [{ id: 'route-1', sourceId: 'system', gain: 0, muted: false }],
      },
    ],
    monitorTrackIds: null,
  };
}
export function nextAudioId(prefix: string, ids: readonly string[]): string {
  let index = 1;
  while (ids.includes(`${prefix}-${index}`)) index++;
  return `${prefix}-${index}`;
}
export function changeAudioSource(
  state: AudioRoutingState,
  id: string,
  patch: Partial<Omit<AudioSourceFixture, 'id' | 'kind'>>,
): AudioRoutingState {
  return {
    ...state,
    sources: state.sources.map((source) => (source.id === id ? { ...source, ...patch } : source)),
  };
}
export function changeAudioRoute(
  state: AudioRoutingState,
  trackId: string,
  routeId: string,
  patch: Partial<Pick<AudioRouteFixture, 'gain' | 'muted'>>,
): AudioRoutingState {
  return {
    ...state,
    tracks: state.tracks.map((track) =>
      track.id === trackId
        ? {
            ...track,
            routes: track.routes.map((route) =>
              route.id === routeId ? { ...route, ...patch } : route,
            ),
          }
        : track,
    ),
  };
}
