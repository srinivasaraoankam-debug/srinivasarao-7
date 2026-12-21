import test from 'node:test';
import assert from 'node:assert/strict';
import {
  extractGooglePhotosUrlsFromHtml,
  isGooglePhotosShareUrl,
  normalizeGoogleUserContentUrl,
} from './googlePhotosParser';

test('isGooglePhotosShareUrl detects valid Google Photos share domains and rejects arbitrary URLs', () => {
  assert.equal(isGooglePhotosShareUrl('https://photos.app.goo.gl/AbCdEfGh123456'), true);
  assert.equal(isGooglePhotosShareUrl('https://photos.google.com/share/AF1QipN12345'), true);
  assert.equal(isGooglePhotosShareUrl('https://lh3.googleusercontent.com/pw/AP1GczM1234567890123456'), true);
  assert.equal(isGooglePhotosShareUrl('https://example.com/photo.jpg'), false);
  assert.equal(isGooglePhotosShareUrl('not-a-url'), false);
});

test('extractGooglePhotosUrlsFromHtml extracts og:image and album photos while ignoring small avatars', () => {
  const sampleHtml = `
    <html>
      <head>
        <meta property="og:image" content="https://lh3.googleusercontent.com/pw/AP1GczM_PRIMARY_PHOTO_1234567890=w600-h315-p-k" />
      </head>
      <body>
        <script>
          var data = [
            "https://lh3.googleusercontent.com/a/ACg8ocL_AVATAR_123456789012345=s64",
            "https://lh3.googleusercontent.com/pw/AP1GczM_SECOND_TRAVEL_PHOTO_1234567890=w1200-no"
          ];
        </script>
      </body>
    </html>
  `;

  const urls = extractGooglePhotosUrlsFromHtml(sampleHtml);
  assert.equal(urls.length, 2);
  assert.equal(
    urls[0],
    'https://lh3.googleusercontent.com/pw/AP1GczM_PRIMARY_PHOTO_1234567890=w1600',
  );
  assert.equal(
    urls[1],
    'https://lh3.googleusercontent.com/pw/AP1GczM_SECOND_TRAVEL_PHOTO_1234567890=w1600',
  );
});

test('normalizeGoogleUserContentUrl replaces small size suffixes with high-res width', () => {
  assert.equal(
    normalizeGoogleUserContentUrl('https://lh3.googleusercontent.com/pw/ABC12345678901234567890=w400-h300', 1600),
    'https://lh3.googleusercontent.com/pw/ABC12345678901234567890=w1600',
  );
});
