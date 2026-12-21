import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildProjectSlides,
  ensureProjectImages,
  stepSlideIndex,
} from './projectSlides';
import type { PortfolioImage, ProjectItem } from '../types/portfolio';

const SAMPLE_CATALOG: PortfolioImage[] = [
  {
    id: 'travel-1',
    src: '/src/assets/images/travel_mountain_pass_dawn.jpg',
    caption: 'Himalayan Pass at Dawn',
    alt: 'Mountain pass road at dawn',
    category: 'Travel & Journeys',
  },
  {
    id: 'drive-1',
    src: '/api/drive-image?id=1234567890123456',
    caption: 'Google Drive Coastal Sunset',
    alt: 'Coastal road at sunset',
    category: 'Google Drive',
    driveId: '1234567890123456',
  },
];

test('ensureProjectImages assigns fallback images when imported LinkedIn projects lack images', () => {
  const importedProjects: ProjectItem[] = [
    {
      id: 'li-1',
      title: 'LinkedIn Field Initiative',
      category: 'Community',
      period: '2025',
      description: 'Imported from LinkedIn PDF without image.',
      achievements: ['Coordinated 50 volunteers'],
      stack: ['Operations'],
    },
  ];

  const hydrated = ensureProjectImages(importedProjects, SAMPLE_CATALOG);
  assert.equal(hydrated.length, 1);
  assert.ok(hydrated[0]?.image);
  assert.equal(hydrated[0]?.image?.src, SAMPLE_CATALOG[0]?.src);
  assert.equal(hydrated[0]?.slides?.length, 1);
});

test('buildProjectSlides flattens multi-slide projects without duplicating the primary image', () => {
  const projects: ProjectItem[] = [
    {
      id: 'travel-proj',
      title: 'Travel & Field Journeys',
      category: 'Travel & Journeys',
      period: '2025',
      description: 'Travel photography across mountain passes and coasts.',
      achievements: [],
      stack: ['35mm Documentary'],
      image: SAMPLE_CATALOG[0],
      slides: [SAMPLE_CATALOG[0]!, SAMPLE_CATALOG[1]!],
    },
  ];

  const slides = buildProjectSlides(projects, SAMPLE_CATALOG);
  assert.equal(slides.length, 2);
  assert.equal(slides[0]?.slideIndexInProject, 0);
  assert.equal(slides[1]?.slideIndexInProject, 1);
  assert.equal(slides[1]?.projectSlideCount, 2);
  assert.equal(slides[1]?.image.caption, 'Google Drive Coastal Sunset');
});

test('stepSlideIndex wraps cleanly forward and backward', () => {
  assert.equal(stepSlideIndex(0, -1, 5), 4);
  assert.equal(stepSlideIndex(4, 1, 5), 0);
  assert.equal(stepSlideIndex(2, 1, 5), 3);
  assert.equal(stepSlideIndex(0, 1, 0), 0);
});
