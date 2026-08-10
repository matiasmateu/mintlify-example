# `@mintlify-example/media-sdk`

Internal SDK for connecting application media elements to the Media Playback
Framework.

This package is private and intentionally excluded from Nx Release. Its
documentation is non-versioned and lives in `docs/`.

```ts
import { MediaSdk } from '@mintlify-example/media-sdk';

const sdk = new MediaSdk();
const player = sdk.createPlayer(document.querySelector('video'), {
  volume: 0.8,
});
```
