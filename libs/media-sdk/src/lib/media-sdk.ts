import { MediaPlaybackController } from '@mintlify-example/media-playback-framework';

export interface MediaSdkPlayerOptions {
  /** Initial volume in the inclusive range from zero to one. */
  volume?: number;
}

/** Internal entry point for connecting application media elements. */
export class MediaSdk {
  /**
   * Creates a playback controller with the SDK's application defaults.
   *
   * @param media Browser audio or video element to connect.
   * @param options Optional initial player settings.
   */
  createPlayer(
    media: HTMLMediaElement,
    options: MediaSdkPlayerOptions = {},
  ): MediaPlaybackController {
    const controller = new MediaPlaybackController(media);

    if (options.volume !== undefined) {
      controller.setVolume(options.volume);
    }

    return controller;
  }
}
