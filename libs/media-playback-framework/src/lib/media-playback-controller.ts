export interface PlaybackState {
  currentTime: number;
  duration: number;
  paused: boolean;
  volume: number;
}

export type PlaybackStateListener = (state: PlaybackState) => void;

const MEDIA_EVENTS = [
  'durationchange',
  'pause',
  'play',
  'timeupdate',
  'volumechange',
] as const;

/** A small observable controller around an HTML media element. */
export class MediaPlaybackController {
  private readonly listeners = new Set<PlaybackStateListener>();
  private readonly handleMediaEvent = (): void => this.notify();

  constructor(private readonly media: HTMLMediaElement) {
    for (const event of MEDIA_EVENTS) {
      this.media.addEventListener(event, this.handleMediaEvent);
    }
  }

  get state(): PlaybackState {
    return {
      currentTime: this.media.currentTime,
      duration: Number.isFinite(this.media.duration) ? this.media.duration : 0,
      paused: this.media.paused,
      volume: this.media.volume,
    };
  }

  async play(): Promise<void> {
    await this.media.play();
  }

  pause(): void {
    this.media.pause();
  }

  seek(seconds: number): void {
    const upperBound = Number.isFinite(this.media.duration)
      ? this.media.duration
      : Number.MAX_SAFE_INTEGER;
    this.media.currentTime = Math.min(Math.max(seconds, 0), upperBound);
  }

  setVolume(volume: number): void {
    this.media.volume = Math.min(Math.max(volume, 0), 1);
  }

  subscribe(listener: PlaybackStateListener): () => void {
    this.listeners.add(listener);
    listener(this.state);

    return () => this.listeners.delete(listener);
  }

  destroy(): void {
    for (const event of MEDIA_EVENTS) {
      this.media.removeEventListener(event, this.handleMediaEvent);
    }
    this.listeners.clear();
  }

  private notify(): void {
    const state = this.state;
    for (const listener of this.listeners) {
      listener(state);
    }
  }
}

