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

Library-owned documentation lives beside the source in `docs/`:

- `docs/next/` contains unreleased guides and the generated API reference.
- `docs/v*/` directories are immutable released documentation snapshots.

Run `npm run docs:generate` from the workspace root after changing exported
types or JSDoc comments.
