/**
 * Local sample videos, served from public/videos/. Cameras without a stream rotate
 * through these; sample-1.mp4 is the fallback if a numbered file is missing.
 */
const SAMPLE_VIDEO_COUNT = 3;
const sampleUrl = (n: number) => `${import.meta.env.BASE_URL}videos/sample-${n}.mp4`;
export const FALLBACK_SAMPLE = sampleUrl(1);

export function sampleVideoFor(cameraId: string): string {
  const num = Number.parseInt(cameraId.replace(/\D/g, ''), 10);
  const index = Number.isFinite(num) ? num : cameraId.length;
  return sampleUrl((index % SAMPLE_VIDEO_COUNT) + 1);
}

/** Only http(s) or same-site paths are ever handed to the video element. */
export function isAllowedStreamUrl(value: string): boolean {
  if (value.startsWith('/')) return !value.startsWith('//');
  try {
    const url = new URL(value);
    return url.protocol === 'https:' || url.protocol === 'http:';
  } catch {
    return false;
  }
}

export const isHlsUrl = (url: string) => /\.m3u8($|\?)/i.test(url);
