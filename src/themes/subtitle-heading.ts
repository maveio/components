import type { css as CSS } from 'lit';

export function subtitleHeadingStyles(css: typeof CSS) {
  return css`
    media-captions-menu > [slot='header'],
    media-captions-menu > [slot='title'] {
      font-size: 0.86em;
      font-weight: 600;
      line-height: 1.5;
      opacity: 0.8;
    }

    media-captions-menu > [slot='header'] {
      padding: 0.75em 1rem 0;
      border: 0;
    }
  `;
}
