/**
 * Makes an iPhone or iPad treat the game as media, like a video, so it plays with the ringer switch
 * on silent. Web Audio alone counts as a ringer-style sound there. Safari's `audioSession` setting
 * would do it, but it is ignored when the game is embedded in a page from another site. Playing a
 * silent clip in an audio element works in both cases. Does nothing on other devices.
 */
export class MediaChannel {
  private readonly clip: HTMLAudioElement | null = null;

  constructor() {
    // An iPad asks for desktop pages, so it says it is a Mac. No Mac has a touchscreen.
    const apple = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
    if (!apple) return;
    this.clip = new Audio(silence());
    this.clip.loop = true;
    this.clip.setAttribute('playsinline', '');
    // Let go in the background, so the phone's lock screen doesn't show a silent player.
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) this.close();
    });
  }

  /** Must be called while handling a tap. Safe to call on every one. */
  open(): void {
    if (!this.clip) return;
    try {
      const session = (navigator as { audioSession?: { type: string } }).audioSession;
      if (session && session.type !== 'playback') session.type = 'playback';
    } catch {
      // Not allowed here; the clip does the job.
    }
    if (this.clip.paused) void this.clip.play().catch(() => undefined);
  }

  close(): void {
    this.clip?.pause();
  }
}

/** Half a second of silence as a WAV file: 8-bit mono at 8 kHz. */
function silence(): string {
  const samples = 4000;
  const wav = new Uint8Array(44 + samples).fill(128);
  const view = new DataView(wav.buffer);
  const tag = (at: number, s: string) => [...s].forEach((c, i) => view.setUint8(at + i, c.charCodeAt(0)));
  tag(0, 'RIFF');
  view.setUint32(4, 36 + samples, true);
  tag(8, 'WAVEfmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, 8000, true);
  view.setUint32(28, 8000, true);
  view.setUint16(32, 1, true);
  view.setUint16(34, 8, true);
  tag(36, 'data');
  view.setUint32(40, samples, true);
  return `data:audio/wav;base64,${btoa(String.fromCharCode(...wav))}`;
}
