<div>
<br />
<p style="padding: 4px 0;">
  <a href="https://mave.io">
    <picture>
      <source srcset="https://mave.io/images/logo_white.svg" media="(prefers-color-scheme: dark)">
      <img src="https://mave.io/images/logo.svg"  alt="mave.io logo black" style="width: 183px;">
    </picture>
  </a>
</p>

# components

[![npm version](https://img.shields.io/npm/v/%40maveio%2Fcomponents?color=5850ec)](https://www.npmjs.com/package/@maveio/components)
[![CodeQL](https://img.shields.io/github/actions/workflow/status/maveio/components/github-code-scanning%2Fcodeql?label=CodeQL&color=5850ec)](https://github.com/maveio/components/actions/workflows/github-code-scanning/codeql)
[![Discord server](https://img.shields.io/badge/Discord-mave.io-5850ec)](https://discord.gg/SBCKwnwHkC)

Components are pre-built rich UI components that help you build your own video experiences across desktop and mobile (web). There is no need to run external iframes these days. This library leverages the power of [webcomponents](https://developer.mozilla.org/en-US/docs/Web/API/Web_components), which makes it fast and has a small footprint. You can create a (free) account on [mave.io](https://mave.io).

[Install](#install) •
[Usage](#usage) •
[Contributing](#contributing) •
[Docs](https://mave.io/docs/)

## Get started

Include the following in your site (and [create an account](https://app.mave.io/signup)):

```html
<script
  type="module"
  src="https://cdn.video-dns.com/npm/@maveio/components/+esm"
></script>
```

and start using our [components](#usage)!

## Individual components

Load a single component and its dependencies instead of the full library:

```html
<script
  type="module"
  src="https://cdn.video-dns.com/npm/@maveio/components/clip/+esm"
></script>

<mave-clip embed="{embed id}"></mave-clip>
```

The available component paths are `player`, `audio`, `clip`, `files`, `img`,
`list`, `pop`, `text`, and `upload`. Use `img` for `<mave-img>` (the `Image` export).
For a fixed release, use `@maveio/components@<version>/clip/+esm`.
These paths are available from the release that introduces individual components.
The existing full-library URL continues to work.

For npm projects, import the same component path:

```js
import '@maveio/components/clip';
// Or, when you need the class:
import { Clip } from '@maveio/components/clip';
```

Dependencies are included automatically: for example, Audio and Pop use Player,
and List uses Pop. Components referenced in your own markup still need their own
imports, such as `img` inside a list template. Shared code is reused when you load
multiple components from the same release. Themes and locales load as needed.

## Install

If you want to use our component library locally within your project:

```
npm install @maveio/components
```

And either use the regular version

```js
// include in your script.js
import { Player } from '@maveio/components';

// and use the component in your html
<mave-player embed="{embed id}"></mave-player>;
```

or use our React specific version:

```js
import { Player } from '@maveio/components/react';

function App() {
  return (
    <>
      <Player embed="{embed id}"></Player>
    </>
  );
}

export default App;
```

or Vue:

```js
<template>
  <Player embed="{embed id}"></Player>
</template>

<script setup lang="ts">
  import { Player } from '@maveio/components/vue';
</script>
```

## Usage

### Player

Once you have uploaded your first video you can show your videos in different formats. The most common used component is `<mave-player>`:

```html
<mave-player embed="{embed id}"></mave-player>
```

![player](https://github.com/maveio/components/assets/238946/bbf3a4d2-7172-4bfb-8b24-0f863492a5e5)

You can either change the settings through our interface or provide it as attributes. To learn which attributes you can use to change the appearance of your player, go to [our docs](https://docs.mave.io).

### Player language

Set `locale` on a player to translate the built-in controls and status messages.
Supported languages are English (`en`, default), Dutch (`nl`), German (`de`) and
French (`fr`). Regional tags such as `de-AT` use the base language.

```html
<mave-player embed="{embed id}" locale="de"></mave-player>
```

The components share one language per page. Changing the attribute updates
existing players, including audio players. Subtitle and audio track names
stay as supplied, and the language setting does not select a different track.

### Private playback

Pass a playback JWT with the `token` attribute:

```html
<mave-player embed="{embed id}" token="{playback token}"></mave-player>
```

Create tokens on your server using a read-only API key. Never expose the API key
in browser code. See [secure video playback](https://www.mave.io/docs/secure-video-playback/).

### Audio

Use `<mave-audio>` to play audio uploads or the audio tracks of a video:

```html
<mave-audio embed="{embed id}"></mave-audio>
```

You can customize the appearance with themes and use `type="wave"` to show a waveform. The `<mave-player>` component also automatically shows an audio player for audio-only uploads.

On supported browsers, the audio menu offers **Reduce Loud Sounds** whenever
track selection is visible. The `audioadjustments` attribute controls visibility.

| Value | Behavior |
| --- | --- |
| `auto` (default) | Show the option in an existing audio menu or when the controls include `audioadjustments`. |
| `on` | Also show the option for a single track with `full` or `audiotracks` controls. |
| `off` | Hide the option while keeping track selection available. |

Use `audiotracks="off"` to hide the whole menu.

```html
<mave-player embed="{embed id}" audioadjustments="off"></mave-player>
<mave-player embed="{embed id}" controls="full audioadjustments"></mave-player>
```

The option starts off and applies to the current player, including when switching
languages or audio description tracks. It uses Web Audio for local playback with
hls.js or direct media files. Native HLS playback is excluded.

### Clip

```html
<mave-clip embed="{embed id}"></mave-clip>
```

![clip](https://github.com/maveio/components/assets/238946/a3fd8d44-eb67-401a-b3f9-ecccbc0c15f3)

We often find ourselves using simple `.mp4` files, because we just want to show a simple video as interface element (just like an image). We provide just that, but using the power of mave (multiple renditions, codecs and analytics) without any UI on top to control the video. Useful as header, or on an e-commerce site to show products for instance.

### List

```html
<mave-list token="<token>">
  <template>
    <div slot="item-title"></div>
    <mave-img></mave-img>
  </template>
</mave-list>
```

<img width="894" alt="Screenshot 2023-05-22 at 15 37 55" src="https://github.com/maveio/components/assets/238946/aa7b04e0-01f1-4ac2-976d-3dfe4157a809">

A more complex example is `<mave-list>`, which can be useful to show a collection of videos. Combined with our `x-mave-pop` attribute, it can become pretty powerful.

On a paginated API, the list shows the first 25 videos. To offer more pages,
place your own control inside `mave-list`, after the video template.

```html
<div name="mave-list-more">
  <button type="button" slot="more-link" class="my-button">Load more videos</button>
</div>
```

The block appears while another page is available. Use your own markup, text,
and CSS classes, just as with the video and folder templates. The block also
accepts `<template name="mave-list-more">`. Its wrapper exposes `data-state`
as `idle`, `loading`, or `error` for styling and status messages. After a
failed request, clicking the control retries the same page. Changing the folder
or the `order` attribute returns to the first page.

The list's `token` only authorizes the collection request and is not forwarded to
nested media components. `mave-img` displays `thumbnail.jpg` by default.
Use the list with publicly accessible media; listing a
private video does not grant access to its poster or playback. The list does not
provide secure playback. Use the individual media components with explicit
playback tokens for that integration instead.

This replaces the automatic token forwarding from earlier versions. The
[local example](examples/index.html#list) loads the public documentation demo
collection with the local component build and shows public posters and playback.

[**More can be found on our docs**](https://mave.io/docs/)

## Contributing

### Local development

Build tooling requires Node.js `^22.18.0 || ^24.11.0 || >=26.0.0`.

`npm run start`

Build and typecheck with TypeScript 7 using `npm run build:prod` and `npm run typecheck`.
The `typescript-native` alias selects that compiler. The `typescript` alias uses
the official `@typescript/typescript6` compatibility package for ESLint's compiler
API; it does not control the build or typecheck compiler. Run `npm run lint` to check code or
`npm run lint:fix` to apply fixes.

### Localization

When defining `msg()` run the following command: `./node_modules/.bin/lit-localize extract && ./node_modules/.bin/lit-localize build`
