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
