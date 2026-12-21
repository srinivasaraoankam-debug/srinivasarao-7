import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyDrivePhotosAcrossPortfolio,
  extractGoogleDriveFileId,
  normalizePhotoUrl,
  parseBulkDrivePhotoInput,
} from './googleDriveLinks';
import type { PortfolioProfile } from '../types/portfolio';

test('extractGoogleDriveFileId parses standard Drive share links and raw IDs', () => {
  assert.equal(
    extractGoogleDriveFileId('https://drive.google.com/file/d/1AbCdEfGhIjKlMnOpQrStUvWxYz12345/view?usp=sharing'),
    '1AbCdEfGhIjKlMnOpQrStUvWxYz12345',
  );
  assert.equal(
    extractGoogleDriveFileId('https://drive.google.com/open?id=1AbCdEfGhIjKlMnOpQrStUvWxYz12345'),
    '1AbCdEfGhIjKlMnOpQrStUvWxYz12345',
  );
  assert.equal(
    extractGoogleDriveFileId('https://drive.google.com/uc?export=view&id=1AbCdEfGhIjKlMnOpQrStUvWxYz12345'),
    '1AbCdEfGhIjKlMnOpQrStUvWxYz12345',
  );
  assert.equal(
    extractGoogleDriveFileId('https://lh3.googleusercontent.com/d/1AbCdEfGhIjKlMnOpQrStUvWxYz12345=w1600'),
    '1AbCdEfGhIjKlMnOpQrStUvWxYz12345',
  );
  assert.equal(
    extractGoogleDriveFileId('1AbCdEfGhIjKlMnOpQrStUvWxYz12345'),
    '1AbCdEfGhIjKlMnOpQrStUvWxYz12345',
  );
  assert.equal(extractGoogleDriveFileId('not a url'), null);
});

test('normalizePhotoUrl converts Drive share links to local proxy endpoints', () => {
  const result = normalizePhotoUrl('https://drive.google.com/file/d/1AbCdEfGhIjKlMnOpQrStUvWxYz12345/view');
  assert.ok(result);
  assert.equal(result.driveId, '1AbCdEfGhIjKlMnOpQrStUvWxYz12345');
  assert.equal(result.src, '/api/drive-image?id=1AbCdEfGhIjKlMnOpQrStUvWxYz12345');
});

test('parseBulkDrivePhotoInput parses multi-line links with optional captions and deduplicates', () => {
  const raw = [
    'https://drive.google.com/file/d/1AbCdEfGhIjKlMnOpQrStUvWxYz12345/view | Dawn Kingfisher | Small Animals',
    'https://drive.google.com/open?id=1AbCdEfGhIjKlMnOpQrStUvWxYz12345',
    'https://drive.google.com/uc?id=9ZyXwVuTsRqPoNmLkJiHgFeDcBa67890 | Community Workshop',
  ].join('\n');

  const parsed = parseBulkDrivePhotoInput(raw);
  assert.equal(parsed.length, 2);
  assert.equal(parsed[0]?.caption, 'Dawn Kingfisher');
  assert.equal(parsed[0]?.category, 'Small Animals');
  assert.equal(parsed[1]?.caption, 'Community Workshop');
  assert.equal(parsed[1]?.category, 'Google Drive');
});

test('applyDrivePhotosAcrossPortfolio routes all slots and backgrounds in all mode', () => {
  const mockProfile: PortfolioProfile = {
    name: 'Test User',
    headline: 'Photographer',
    tagline: 'Storyteller',
    location: 'Hyderabad',
    email: 'test@example.com',
    linkedinUrl: 'https://linkedin.com',
    about: ['About paragraph'],
    summaryMetrics: [{ label: 'Focus', value: 'Photography' }],
    experience: [],
    projects: [
      {
        id: 'p1',
        title: 'Project 1',
        category: 'Documentary',
        period: '2025',
        description: 'Desc',
        achievements: [],
        stack: [],
      },
    ],
    testimonials: [],
    education: [],
    certifications: [],
    skillCategories: [],
    heroImage: { id: 'old-hero', src: '/old-hero.jpg', caption: 'Old', alt: 'Old' },
    aboutImages: [
      { id: 'old-a1', src: '/old-a1.jpg', caption: 'Old A1', alt: 'Old A1' },
      { id: 'old-a2', src: '/old-a2.jpg', caption: 'Old A2', alt: 'Old A2' },
    ],
  };

  const drivePhotos = parseBulkDrivePhotoInput(
    [
      'https://drive.google.com/file/d/1AbCdEfGhIjKlMnOpQrStUvWxYz12345/view | Hero Frame',
      'https://drive.google.com/file/d/2BcDeFgHiJkLmNoPqRsTuVwXyZa23456/view | About Frame',
    ].join('\n'),
  );

  const updated = applyDrivePhotosAcrossPortfolio(mockProfile, drivePhotos, 'all');
  assert.equal(updated.useDriveForAll, true);
  assert.equal(updated.heroImage.src, '/api/drive-image?id=1AbCdEfGhIjKlMnOpQrStUvWxYz12345');
  assert.equal(updated.aboutImages[0]?.src, '/api/drive-image?id=2BcDeFgHiJkLmNoPqRsTuVwXyZa23456');
  assert.equal(updated.projects[0]?.image?.src.includes('/api/drive-image?id='), true);
  assert.equal(updated.projects[0]?.slides?.length, 2);
  assert.equal(updated.backgroundImages?.length, 2);
  assert.equal(updated.galleryImages?.length, 2);
});

test('normalizePhotoUrl recognizes Google Photos share links and direct lh3 URLs', () => {
  const shareResult = normalizePhotoUrl('https://photos.app.goo.gl/TravelAlbum123');
  assert.ok(shareResult);
  assert.equal(shareResult.needsServerResolve, true);
  assert.equal(shareResult.originalUrl, 'https://photos.app.goo.gl/TravelAlbum123');

  const lhResult = normalizePhotoUrl(
    'https://lh3.googleusercontent.com/pw/AP1GczM12345678901234567890=w800',
  );
  assert.ok(lhResult);
  assert.equal(lhResult.needsServerResolve, undefined);
  assert.equal(lhResult.src.startsWith('/api/proxy-image?url='), true);
});

