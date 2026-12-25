import test from 'node:test';
import assert from 'node:assert/strict';
import { INITIAL_VIDEO_REELS } from '../data/catalog';
import {
  filterVideosByCategory,
  formatViewCount,
  parseVideoUrl,
  validateVideoConnectorForm,
} from './videoFeed';

test('parseVideoUrl converts YouTube watch, short, and youtu.be links safely', () => {
  const watch = parseVideoUrl('https://www.youtube.com/watch?v=dQw4w9WgXcQ');
  assert.equal(watch.valid, true);
  if (watch.valid) {
    assert.equal(watch.platform, 'YouTube');
    assert.equal(watch.embedUrl, 'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?rel=0');
  }

  const shortUrl = parseVideoUrl('https://youtu.be/abc123XYZ');
  assert.equal(shortUrl.valid, true);
  if (shortUrl.valid) {
    assert.equal(shortUrl.platform, 'YouTube');
    assert.equal(shortUrl.embedUrl, 'https://www.youtube-nocookie.com/embed/abc123XYZ?rel=0');
  }

  const shorts = parseVideoUrl('https://www.youtube.com/shorts/short99AB');
  assert.equal(shorts.valid, true);
  if (shorts.valid) {
    assert.equal(shorts.embedUrl, 'https://www.youtube-nocookie.com/embed/short99AB?rel=0');
  }
});

test('parseVideoUrl supports Vimeo, direct MP4, and empty preview, while rejecting unsafe URLs', () => {
  const vimeo = parseVideoUrl('https://vimeo.com/123456789');
  assert.equal(vimeo.valid, true);
  if (vimeo.valid) {
    assert.equal(vimeo.embedUrl, 'https://player.vimeo.com/video/123456789');
  }

  const mp4 = parseVideoUrl('https://cdn.example.com/demo/product-review.mp4');
  assert.equal(mp4.valid, true);
  if (mp4.valid) {
    assert.equal(mp4.platform, 'Direct MP4');
  }

  const empty = parseVideoUrl('');
  assert.equal(empty.valid, true);
  if (empty.valid) {
    assert.equal(empty.platform, 'Studio Preview');
  }

  assert.equal(parseVideoUrl('javascript:alert(1)').valid, false);
  assert.equal(parseVideoUrl('https://unknown-site.example/page').valid, false);
});

test('filterVideosByCategory and formatViewCount work accurately', () => {
  assert.equal(filterVideosByCategory(INITIAL_VIDEO_REELS, 'All').length, INITIAL_VIDEO_REELS.length);
  const audio = filterVideosByCategory(INITIAL_VIDEO_REELS, 'Audio');
  assert.equal(audio.length, 1);
  assert.equal(audio[0].productId, 'meridian-pro-anc');

  assert.equal(formatViewCount(1840), '1.8k views');
  assert.equal(formatViewCount(2000), '2k views');
  assert.equal(formatViewCount(450), '450 views');
});

test('validateVideoConnectorForm catches missing fields and invalid URLs', () => {
  const bad = validateVideoConnectorForm({
    title: 'Hi',
    creatorName: '',
    videoUrl: 'javascript:void(0)',
    productId: '',
  });
  assert.equal(bad.valid, false);
  assert.ok(bad.errors.title);
  assert.ok(bad.errors.creatorName);
  assert.ok(bad.errors.videoUrl);
  assert.ok(bad.errors.productId);

  const good = validateVideoConnectorForm({
    title: 'Desk lamp glare test at night',
    creatorName: 'Rafi Ahmed',
    videoUrl: 'https://youtu.be/abc123XYZ',
    productId: 'halo-task-lamp',
  });
  assert.equal(good.valid, true);
  assert.equal(good.parsedSource?.platform, 'YouTube');
});
