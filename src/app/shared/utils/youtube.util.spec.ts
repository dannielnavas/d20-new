import { describe, expect, it } from 'vitest';

import { extractYoutubeVideoId } from './youtube.util';

describe('extractYoutubeVideoId', () => {
  it('extracts video ID from standard watch URL', () => {
    expect(extractYoutubeVideoId('https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=12s')).toBe(
      'dQw4w9WgXcQ',
    );
  });

  it('extracts video ID from youtu.be short URL', () => {
    expect(extractYoutubeVideoId('https://youtu.be/dQw4w9WgXcQ')).toBe('dQw4w9WgXcQ');
  });

  it('extracts video ID from embed URL', () => {
    expect(extractYoutubeVideoId('https://www.youtube.com/embed/dQw4w9WgXcQ')).toBe('dQw4w9WgXcQ');
  });

  it('returns null for invalid URLs', () => {
    expect(extractYoutubeVideoId('https://example.com/video')).toBeNull();
    expect(extractYoutubeVideoId('')).toBeNull();
  });
});
