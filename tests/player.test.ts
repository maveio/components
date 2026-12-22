import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import Hls from 'hls.js';
import { Metrics } from '@maveio/data';
import { MediaUIEvents } from 'media-chrome/dist/constants.js';
import '../src/components/player';
import { Config } from '../src/config';

let intersect: (entries: { target: Element; isIntersecting: boolean }[]) => void;
vi.mock('../src/themes/loader', () => ({
  ThemeLoader: { get: vi.fn(async () => ({ name: 'player-test' })) },
}));
vi.mock('@lit-labs/observers/intersection-controller.js', () => ({
  IntersectionController: class {
    constructor(_host: unknown, options: { callback: typeof intersect }) {
      intersect = options.callback;
    }
    observe() {}
    unobserve() {}
  },
}));

const originalCdn = { ...Config.cdn };
const originalApi = { ...Config.api };
const originalMetrics = { ...Config.metrics };
let filetype = 'mp4';
let settings: Record<string, unknown>;
let subtitleTracks: { language: string; label: string; path: string }[] = [];

beforeEach(() => {
  filetype = 'mp4';
  settings = { controls: 'full', poster: null, loop: false };
  subtitleTracks = [];
  Config.cdn.endpoint = 'https://cdn.example.test';
  Config.api.endpoint = 'https://api.example.test/api/v1';
  Config.cdn.playback_endpoint = '';
  Config.metrics.enabled = false;
  vi.spyOn(Hls, 'isSupported').mockReturnValue(false);
  vi.spyOn(HTMLMediaElement.prototype, 'canPlayType').mockReturnValue('');
  vi.stubGlobal(
    'fetch',
    vi.fn(
      async () =>
        new Response(
          JSON.stringify({
            name: 'Playback',
            settings,
            poster:
              settings.poster === 'custom'
                ? { renditions: [{ type: 'custom_thumbnail', container: 'jpg' }] }
                : undefined,
            video: {
              filetype,
              audio: true,
              duration: 120,
              version: 1,
              status: 'ready',
              renditions:
                filetype === 'mp4'
                  ? [
                      { container: 'hls', codec: 'h264', size: 'hd' },
                      { container: 'mp4', codec: 'h264', size: 'hd' },
                    ]
                  : [],
            },
            audio_tracks: [
              {
                filename: 'audio.mp3',
                path: '/audio.mp3',
                default: true,
                label: 'Audio',
              },
            ],
            subtitles: subtitleTracks,
          }),
        ),
    ),
  );
});

afterEach(() => {
  document.body.replaceChildren();
  vi.unstubAllGlobals();
  Object.assign(Config.cdn, originalCdn);
  Object.assign(Config.api, originalApi);
  Object.assign(Config.metrics, originalMetrics);
});

async function mount() {
  const player = document.createElement('mave-player');
  player.embed = 'aaaaabbbbbccccc';
  document.body.append(player);
  await vi.waitFor(() =>
    expect(player.shadowRoot?.querySelector('video')).not.toBeNull(),
  );
  return player;
}

it('keeps explicit player attributes when saved settings arrive', async () => {
  settings = {
    controls: 'big',
    loop: true,
    poster: 'custom',
  };
  document.body.innerHTML = `
    <mave-player embed="aaaaabbbbbccccc" loop="false" poster="12.5"
      controls="play time"></mave-player>`;
  const player = document.querySelector('mave-player')!;
  await vi.waitFor(() => expect(player.shadowRoot?.querySelector('video')).toBeTruthy());
  const theme = player.shadowRoot!.querySelector<HTMLElement>('theme-player-test')!;
  expect(player.shadowRoot!.querySelector('video')!.loop).toBe(false);
  expect(player.poster).toContain('?time=12.5');
  expect(theme.style.getPropertyValue('--big-button-display')).toBe('none');
  expect(theme.style.getPropertyValue('--media-control-bar-display')).toBe('flex');
});

it('disables a saved loop for audio-only playback', async () => {
  settings.loop = true;
  filetype = 'mp3';
  document.body.innerHTML =
    '<mave-player embed="aaaaabbbbbccccc" loop="false"></mave-player>';
  const player = document.querySelector('mave-player')!;
  await vi.waitFor(() =>
    expect(player.shadowRoot?.querySelector('audio')?.loop).toBe(false),
  );
});

it('keeps saved settings when player attributes are absent', async () => {
  settings = { controls: 'big', loop: true, poster: 6 };
  const player = await mount();
  const theme = player.shadowRoot!.querySelector<HTMLElement>('theme-player-test')!;
  expect(player.shadowRoot!.querySelector('video')!.loop).toBe(true);
  expect(player.poster).toContain('?time=6');
  expect(theme.style.getPropertyValue('--big-button-display')).toBe('flex');
});

it.each([true, false])(
  'respects autoplay overrides on visibility changes (disabled: %s)',
  async (disabled) => {
    settings.autoplay = 'on_show';
    const player = document.createElement('mave-player');
    player.embed = 'aaaaabbbbbccccc';
    if (disabled) player.setAttribute('autoplay', 'false');
    document.body.append(player);
    await vi.waitFor(() =>
      expect(player.shadowRoot?.querySelector('video')).toBeTruthy(),
    );
    const video = player.shadowRoot!.querySelector('video')!;
    const play = vi.spyOn(video, 'play').mockResolvedValue();
    intersect([{ target: player, isIntersecting: true }]);
    if (disabled) {
      expect(video.muted).toBe(false);
      expect(play).not.toHaveBeenCalled();
    } else {
      await vi.waitFor(() => expect(play).toHaveBeenCalled());
    }
  },
);

it('plays private media with an HTML token attribute and accepts a refreshed token', async () => {
  document.body.innerHTML =
    '<mave-player embed="aaaaabbbbbccccc" token="viewer-jwt"></mave-player>';
  const player = document.querySelector('mave-player')!;
  await vi.waitFor(() => {
    expect(player.shadowRoot?.querySelector('video')?.src).toContain(
      `${Config.api.endpoint}/playback/media/aaaaabbbbbccccc/`,
    );
  });
  expect(player.token).toBe('viewer-jwt');
  expect(fetch).toHaveBeenCalledWith(
    expect.stringContaining('token=viewer-jwt'),
  );
  expect(
    vi
      .mocked(fetch)
      .mock.calls.some(([url]) => String(url).includes('/playback/sessions')),
  ).toBe(false);

  player.setAttribute('token', 'refreshed-jwt');
  await vi.waitFor(() => {
    expect(fetch).toHaveBeenCalledWith(
      expect.stringContaining('token=refreshed-jwt'),
    );
  });
});

it('falls back to MP4 without HLS support and forwards play/pause to the media', async () => {
  const player = await mount();
  const media = player.shadowRoot!.querySelector('video')!;
  expect(media.src).toContain('h264_hd.mp4');
  const play = vi.spyOn(media, 'play').mockResolvedValue();
  const pause = vi.spyOn(media, 'pause').mockImplementation(() => {});
  await player.play();
  player.pause();
  expect(play).toHaveBeenCalledOnce();
  expect(pause).toHaveBeenCalledOnce();
});

it('uses the configured space media host for private playback', async () => {
  Config.cdn.playback_endpoint =
    'https://space-${this.spaceId}.signed.example.test/${this.embedId}';
  const player = document.createElement('mave-player');
  player.embed = 'aaaaabbbbbccccc';
  player.token = 'viewer-jwt';
  document.body.append(player);
  await vi.waitFor(() => {
    expect(player.shadowRoot?.querySelector('video')?.src).toContain(
      'https://space-aaaaa.signed.example.test/bbbbbccccc/',
    );
  });
  expect(fetch).toHaveBeenCalledWith(
    expect.stringContaining(
      'https://space-aaaaa.signed.example.test/bbbbbccccc/manifest.json?token=viewer-jwt',
    ),
  );
});

it('uses adaptive HLS.js on Safari and provides a native AirPlay source', async () => {
  vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue('Version/18.0 Safari/605.1');
  vi.mocked(Hls.isSupported).mockReturnValue(true);
  vi.mocked(HTMLMediaElement.prototype.canPlayType).mockReturnValue('probably');
  const load = vi.spyOn(Hls.prototype, 'loadSource').mockImplementation(() => {});
  vi.spyOn(Hls.prototype, 'attachMedia').mockImplementation((media) => {
    (media as HTMLMediaElement).src = 'blob:test-media-source';
  });
  const player = await mount();
  const media = player.shadowRoot!.querySelector('video')!;
  expect(load).toHaveBeenCalledWith(expect.stringContaining('playlist.m3u8'));
  expect(media.hasAttribute('src')).toBe(false);
  expect([...media.querySelectorAll('source')].map((source) => source.src)).toEqual([
    'blob:test-media-source',
    expect.stringContaining('playlist.m3u8'),
  ]);
  expect(media.disableRemotePlayback).not.toBe(true);
});

it('retains native HLS when MediaSource playback is unavailable', async () => {
  vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue('Version/18.0 Safari/605.1');
  vi.mocked(HTMLMediaElement.prototype.canPlayType).mockReturnValue('probably');
  const load = vi.spyOn(Hls.prototype, 'loadSource').mockImplementation(() => {});
  const player = await mount();
  expect(player.shadowRoot!.querySelector('video')!.src).toContain('playlist.m3u8');
  expect(load).not.toHaveBeenCalled();
});

it('retains the ManagedMediaSource child and re-enables AirPlay with its alternate source', async () => {
  vi.mocked(Hls.isSupported).mockReturnValue(true);
  vi.mocked(HTMLMediaElement.prototype.canPlayType).mockReturnValue('probably');
  vi.spyOn(Hls.prototype, 'loadSource').mockImplementation(() => {});
  vi.spyOn(Hls.prototype, 'attachMedia').mockImplementation((element) => {
    const media = element as HTMLMediaElement;
    const source = document.createElement('source');
    source.src = 'blob:test-managed-media-source';
    media.append(source);
    media.disableRemotePlayback = true;
  });
  const player = await mount();
  const media = player.shadowRoot!.querySelector('video')!;
  expect([...media.querySelectorAll('source')].map((source) => source.src)).toEqual([
    'blob:test-managed-media-source',
    expect.stringContaining('playlist.m3u8'),
  ]);
  expect(media.disableRemotePlayback).not.toBe(true);
});

it('removes the previous AirPlay URL when switching embeds', async () => {
  vi.mocked(Hls.isSupported).mockReturnValue(true);
  vi.mocked(HTMLMediaElement.prototype.canPlayType).mockReturnValue('probably');
  vi.spyOn(Hls.prototype, 'loadSource').mockImplementation(() => {});
  vi.spyOn(Hls.prototype, 'attachMedia').mockImplementation((element) => {
    (element as HTMLMediaElement).src = 'blob:test-media-source';
  });
  const player = await mount();
  player.embed = 'aaaaadddddeeeee';
  await vi.waitFor(() => {
    const sources = player.shadowRoot!.querySelectorAll('video source');
    expect(sources).toHaveLength(2);
    expect((sources[1] as HTMLSourceElement).src).toContain('dddddeeeee');
  });
  expect(player.shadowRoot!.innerHTML).not.toContain('bbbbbccccc/v1/playlist');
});

it('attaches HLS.js when needed and destroys it when the embed changes', async () => {
  vi.mocked(Hls.isSupported).mockReturnValue(true);
  const load = vi.spyOn(Hls.prototype, 'loadSource').mockImplementation(() => {});
  const attach = vi.spyOn(Hls.prototype, 'attachMedia').mockImplementation(() => {});
  const destroy = vi.spyOn(Hls.prototype, 'destroy');
  const player = await mount();
  expect(load).toHaveBeenCalledWith(expect.stringContaining('playlist.m3u8'));
  expect(attach).toHaveBeenCalledWith(player.shadowRoot!.querySelector('video'));
  const oldInstance = load.mock.instances[0];
  player.embed = 'aaaaadddddeeeee';
  await vi.waitFor(() => expect(load).toHaveBeenCalledTimes(2));
  expect(destroy.mock.instances).toContain(oldInstance);
  expect(load.mock.calls[1][0]).toContain('dddddeeeee');
});

it('switches a video embed to audio and detaches the old analytics session', async () => {
  Config.metrics.enabled = true;
  const monitor = vi.spyOn(Metrics.prototype, 'monitor').mockReturnThis();
  const demonitor = vi.spyOn(Metrics.prototype, 'demonitor');
  const player = await mount();
  const oldMedia = player.shadowRoot!.querySelector('video')!;
  vi.spyOn(oldMedia, 'play').mockResolvedValue();
  await player.play();
  const oldSession = monitor.mock.instances[0];
  filetype = 'mp3';
  player.embed = 'aaaaadddddeeeee';
  await vi.waitFor(() =>
    expect(player.shadowRoot?.querySelector('audio')?.src).toBe(
      'https://cdn.example.test/audio.mp3',
    ),
  );
  expect(player.shadowRoot!.querySelector('video')).toBeNull();
  expect(demonitor.mock.instances).toContain(oldSession);
  const audio = player.shadowRoot!.querySelector('audio')!;
  vi.spyOn(audio, 'play').mockResolvedValue();
  await player.play();
  expect(monitor.mock.instances[monitor.mock.instances.length - 1]).not.toBe(oldSession);
});

// Model a browser enabling an external track after attaching an HLS MediaSource.
// Happy DOM does not implement HTMLTrackElement.track or track-list events.
async function mountWithSubtitle(activeSubtitle?: string) {
  subtitleTracks = [{ language: 'nl', label: 'Dutch', path: '/dutch.vtt' }];
  vi.mocked(Hls.isSupported).mockReturnValue(true);
  vi.spyOn(Hls.prototype, 'loadSource').mockImplementation(() => {});
  const trackEvents = new EventTarget();
  const tracks = new WeakMap<HTMLTrackElement, TextTrack>();
  const originalTrack = Object.getOwnPropertyDescriptor(
    HTMLTrackElement.prototype,
    'track',
  );
  Object.defineProperty(HTMLTrackElement.prototype, 'track', {
    configurable: true,
    get(this: HTMLTrackElement) {
      if (!tracks.has(this))
        tracks.set(this, {
          kind: this.kind,
          language: this.srclang,
          label: this.label,
          mode: 'disabled',
        } as TextTrack);
      return tracks.get(this);
    },
  });
  vi.spyOn(Hls.prototype, 'attachMedia').mockImplementation((element) => {
    const media = element as HTMLMediaElement;
    Object.defineProperty(media, 'textTracks', {
      get: () =>
        Object.assign(
          Array.from(media.querySelectorAll('track'), (el) => el.track),
          {
            addEventListener: trackEvents.addEventListener.bind(trackEvents),
            removeEventListener: trackEvents.removeEventListener.bind(trackEvents),
          },
        ),
    });
  });
  const player = document.createElement('mave-player');
  if (activeSubtitle) player.active_subtitle = activeSubtitle;
  player.embed = 'aaaaabbbbbccccc';
  document.body.append(player);
  await vi.waitFor(() =>
    expect(player.shadowRoot?.querySelector('track[kind="subtitles"]')).not.toBeNull(),
  );
  const media = player.shadowRoot!.querySelector('video')!;
  const track = media.querySelector('track[kind="subtitles"]')!.track;
  media.dispatchEvent(new Event('loadedmetadata'));
  return {
    player,
    track,
    trackEvents,
    restore: () => {
      player.remove();
      if (originalTrack)
        Object.defineProperty(HTMLTrackElement.prototype, 'track', originalTrack);
      else Reflect.deleteProperty(HTMLTrackElement.prototype, 'track');
    },
  };
}

it('keeps HLS subtitles off when the browser automatically enables a track', async () => {
  const { track, trackEvents, restore } = await mountWithSubtitle();
  track.mode = 'showing';
  trackEvents.dispatchEvent(new Event('change'));
  try {
    expect(track.mode).toBe('disabled');
  } finally {
    restore();
  }
});

it('preserves explicit and user-selected HLS subtitles', async () => {
  const { player, track, trackEvents, restore } = await mountWithSubtitle('nl');
  try {
    expect(track.mode).toBe('showing');
    player.dispatchEvent(new CustomEvent(MediaUIEvents.MEDIA_DISABLE_SUBTITLES_REQUEST));
    track.mode = 'disabled';
    trackEvents.dispatchEvent(new Event('change'));
    expect(track.mode).toBe('disabled');
    player.dispatchEvent(new CustomEvent(MediaUIEvents.MEDIA_SHOW_SUBTITLES_REQUEST));
    track.mode = 'showing';
    trackEvents.dispatchEvent(new Event('change'));
    expect(track.mode).toBe('showing');
  } finally {
    restore();
  }
});

it('renders parsed subtitle nodes without interpreting cue text as HTML', async () => {
  const { player, track, restore } = await mountWithSubtitle('nl');
  try {
    const theme = player.shadowRoot!.querySelector('theme-player-test')!;
    const root = theme.attachShadow({ mode: 'open' });
    const target = document.createElement('div');
    target.id = 'subtitles_text';
    root.append(target);
    const text = '<img src=x onerror=alert(1)>\nnext line';
    const getCueAsHTML = vi.fn(() => {
      const parsed = document.createDocumentFragment();
      parsed.append(document.createTextNode(text));
      return parsed;
    });
    Object.defineProperty(track, 'activeCues', {
      value: [{ text, getCueAsHTML }],
    });

    player.shadowRoot!
      .querySelector('track[kind="subtitles"]')!
      .dispatchEvent(new Event('cuechange'));

    expect(getCueAsHTML).toHaveBeenCalledOnce();
    expect(target.querySelector('img')).toBeNull();
    expect(target.querySelectorAll('br')).toHaveLength(1);
    expect(target.textContent).toBe(text.replace('\n', ''));
  } finally {
    restore();
  }
});
