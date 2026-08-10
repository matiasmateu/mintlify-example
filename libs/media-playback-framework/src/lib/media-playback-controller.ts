export interface PlaybackState {
  /** Current playback position in seconds. */
  currentTime: number;
  /** Media duration in seconds, or zero when the duration is not finite. */
  duration: number;
  /** Whether playback is currently paused. */
  paused: boolean;
  /** Current volume in the inclusive range from zero to one. */
  volume: number;
}

/** Receives an immutable snapshot of the current playback state. */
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

  /**
   * Creates a controller and begins observing the supplied media element.
   *
   * @param media Browser audio or video element to control.
   */
  constructor(private readonly media: HTMLMediaElement) {
    for (const event of MEDIA_EVENTS) {
      this.media.addEventListener(event, this.handleMediaEvent);
    }
  }

  /** Returns a normalized snapshot of the media element's current state. */
  get state(): PlaybackState {
    return {
      currentTime: this.media.currentTime,
      duration: Number.isFinite(this.media.duration) ? this.media.duration : 0,
      paused: this.media.paused,
      volume: this.media.volume,
    };
  }

  /** Starts playback. Rejects when the browser refuses the playback request. */
  async play(): Promise<void> {
    await this.media.play();
  }

  /** Pauses playback. */
  pause(): void {
    this.media.pause();
  }

  /**
   * Moves playback to a time clamped between zero and the known duration.
   *
   * @param seconds Requested playback position in seconds.
   */
  seek(seconds: number): void {
    const upperBound = Number.isFinite(this.media.duration)
      ? this.media.duration
      : Number.MAX_SAFE_INTEGER;
    this.media.currentTime = Math.min(Math.max(seconds, 0), upperBound);
  }

  /**
   * Sets the media volume, clamped to the inclusive range from zero to one.
   *
   * @param volume Requested volume.
   */
  setVolume(volume: number): void {
    this.media.volume = Math.min(Math.max(volume, 0), 1);
  }

  /**
   * Observes playback state and immediately receives the current snapshot.
   *
   * @param listener Function called whenever observable playback state changes.
   * @returns A function that removes this subscription.
   */
  subscribe(listener: PlaybackStateListener): () => void {
    this.listeners.add(listener);
    listener(this.state);

    return () => this.listeners.delete(listener);
  }

  /** Detaches DOM event listeners and removes every subscription. */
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
