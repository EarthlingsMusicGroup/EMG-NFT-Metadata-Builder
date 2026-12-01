import type { Playback } from "./audio-source";
import { expectedOffsetSeconds } from "./radio-clock";

/**
 * One streamed element, shared by the room. Positional audio uses a panner on
 * that same graph. If the host blocks the graph, volume falls off with distance
 * on the element instead. Nothing is downloaded ahead of playback.
 */
export class RoomSpeakers {
  readonly element: HTMLAudioElement;
  private context: AudioContext | null = null;
  private panner: PannerNode | null = null;
  private analyser: AnalyserNode | null = null;
  private samples: Uint8Array<ArrayBuffer> | null = null;
  private positional = false;
  private armed = false;
  private sourceKey = "";
  private usingFallback = false;

  constructor() {
    const audio = new Audio();
    audio.crossOrigin = "anonymous";
    audio.preload = "none";
    audio.loop = false;
    this.element = audio;
  }

  get playing(): boolean {
    return this.armed && !this.element.paused;
  }

  press(playback: Playback): void {
    this.armed = true;
    this.openGraph();
    this.attach(playback, true);
  }

  pause(): void {
    this.armed = false;
    this.element.pause();
  }

  follow(playback: Playback): void {
    if (!this.armed) return;
    this.attach(playback, false);
  }

  setListener(x: number, y: number, z: number, distance: number): void {
    if (this.positional && this.context) {
      const listener = this.context.listener;
      if (listener.positionX) {
        listener.positionX.value = x;
        listener.positionY.value = y;
        listener.positionZ.value = z;
      }
      this.element.volume = 1;
      return;
    }
    const faded = Math.min(1, Math.max(0, 1 - Math.max(0, distance - 1.6) / 11));
    this.element.volume = faded;
  }

  /** 0 when the graph has no analyser. The ring stays flat in that case. */
  level(): number {
    if (!this.analyser || !this.samples || !this.playing) return 0;
    this.analyser.getByteFrequencyData(this.samples);
    let sum = 0;
    for (let i = 0; i < this.samples.length; i += 1) sum += this.samples[i];
    return sum / (this.samples.length * 255);
  }

  dispose(): void {
    this.element.pause();
    this.element.removeAttribute("src");
    this.element.load();
    void this.context?.close();
    this.context = null;
  }

  private openGraph(): void {
    const Ctx = window.AudioContext || (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return;
    if (!this.context || this.context.state === "closed") {
      this.context = new Ctx();
    }
    void this.context.resume();
    if (this.panner || this.usingFallback) return;
    try {
      const source = this.context.createMediaElementSource(this.element);
      const panner = this.context.createPanner();
      panner.panningModel = "HRTF";
      panner.distanceModel = "inverse";
      panner.refDistance = 2;
      panner.maxDistance = 16;
      panner.rolloffFactor = 1.25;
      panner.positionX.value = -5.05;
      panner.positionY.value = 0.9;
      panner.positionZ.value = -3.35;
      const analyser = this.context.createAnalyser();
      analyser.fftSize = 32;
      analyser.smoothingTimeConstant = 0.82;
      source.connect(analyser);
      analyser.connect(panner);
      panner.connect(this.context.destination);
      this.panner = panner;
      this.analyser = analyser;
      this.samples = new Uint8Array(analyser.frequencyBinCount);
      this.positional = true;
    } catch {
      this.usingFallback = true;
      this.positional = false;
    }
  }

  private attach(playback: Playback, fromGesture: boolean): void {
    if (!playback.url) return;
    const key = `${playback.mode}:${playback.generation}:${playback.trackKey ?? playback.url}`;
    if (key !== this.sourceKey) {
      this.sourceKey = key;
      this.element.src = playback.url;
      this.element.load();
    }
    const start = () => {
      if (playback.mode === "playlist") {
        const offset = expectedOffsetSeconds(playback.startedAtMs, playback.durationSeconds);
        if (offset > 0.4 && Math.abs(this.element.currentTime - offset) > 1.25) {
          try {
            this.element.currentTime = offset;
          } catch {
            // Some hosts reject a range request. Playback still starts at zero.
          }
        }
      }
      if (this.armed) {
        void this.element.play().catch(() => {
          // The gesture can expire if the file is slow. The button stays available.
        });
      }
    };
    if (this.element.readyState >= HTMLMediaElement.HAVE_METADATA) {
      start();
      return;
    }
    if (fromGesture) void this.element.play().catch(() => undefined);
    this.element.addEventListener("loadedmetadata", start, { once: true });
  }
}
