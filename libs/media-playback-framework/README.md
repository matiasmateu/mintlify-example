# `@mintlify-example/media-playback-framework`

A small observable controller for browser audio and video elements.

```ts
import { MediaPlaybackController } from '@mintlify-example/media-playback-framework';

const video = document.querySelector('video');
const player = new MediaPlaybackController(video);

const unsubscribe = player.subscribe((state) => {
  console.log(state.currentTime, state.paused);
});

await player.play();
unsubscribe();
player.destroy();
```

Run `npx nx build media-playback-framework` from the workspace root to build
the package.

## Documentation

All authored documentation and committed MDX live in the private
[`matiasmateu/documentation`](https://github.com/matiasmateu/documentation)
repository. Use `npm run docs:export-release -- --version <semver>` to create a
checksummed generated-API bundle. The documentation repository's verified
importer overlays that API reference on its latest approved content snapshot.

Run `npm run docs:generate` from the workspace root after changing exported
types or JSDoc comments. The local result is written under ignored `.tmp/` and
is not committed to this repository.
