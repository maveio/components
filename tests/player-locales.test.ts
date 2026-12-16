import { afterEach, expect, it, vi } from 'vitest';
import { css, html, LitElement } from 'lit';
import 'media-chrome/dist/media-controller.js';
import { t } from 'media-chrome/dist/utils/i18n.js';
import '../src/utils/media-locales';
import {
  LanguageController,
  localization,
  playerLanguage,
} from '../src/utils/localization';
import { build as buildDefault } from '../src/themes/default';
import { build as buildDolphin } from '../src/themes/dolphin';
import { build as buildSynthwave } from '../src/themes/synthwave';

afterEach(async () => {
  document.body.replaceChildren();
  await localization.setLocale('default');
});

it.each([
  ['default', buildDefault],
  ['dolphin', buildDolphin],
  ['synthwave', buildSynthwave],
] as const)(
  'switches %s controls while keeping the selected track',
  async (name, build) => {
    build('locale-' + name, LitElement, html, css);
    const theme = document.createElement('theme-locale-' + name) as LitElement;
    const language = new LanguageController(theme);
    const media = document.createElement('video');
    vi.spyOn(media.remote, 'cancelWatchAvailability').mockResolvedValue();
    media.slot = 'media';
    const track = media.addTextTrack('subtitles', 'Custom (SDH)', 'nl');
    theme.append(media);
    document.body.append(theme);
    await theme.updateComplete;
    const root = theme.shadowRoot!;
    const controller = root.querySelector('media-controller');
    track.mode = 'showing';

    for (const [locale, speed, off, region] of [
      ['de-AT', 'Wiedergabegeschwindigkeit', 'Aus', 'Videoplayer'],
      ['fr', 'Vitesse de lecture', 'Désactivé', 'lecteur vidéo'],
      ['nl', 'Afspeelsnelheid', 'Uit', 'videospeler'],
      ['en', 'Playback speed', 'Off', 'video player'],
      ['xx', 'Playback speed', 'Off', 'video player'],
    ]) {
      language.locale = locale;
      await vi.waitFor(() =>
        expect(localization.getLocale()).toBe(
          locale === 'xx' ? 'default' : locale.split('-')[0],
        ),
      );
      theme.lang = playerLanguage();
      await theme.updateComplete;
      expect(root.querySelector('media-settings-menu')?.textContent).toContain(speed);
      expect(t('Off')).toBe(off);
      expect(root.querySelector('media-controller')).toBe(controller);
      expect(controller?.getAttribute('aria-label')).toBe(region);
      expect(track.label).toBe('Custom (SDH)');
      expect(track.mode).toBe('showing');
    }
  },
);
