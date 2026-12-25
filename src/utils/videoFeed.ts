import { CategoryId, VideoReel } from '../types';

export type ParsedVideoSource =
  | { valid: true; platform: 'YouTube'; embedUrl: string }
  | { valid: true; platform: 'Vimeo'; embedUrl: string }
  | { valid: true; platform: 'Direct MP4'; embedUrl: string }
  | { valid: true; platform: 'Studio Preview'; embedUrl: '' }
  | { valid: false; error: string };

export function parseVideoUrl(rawUrl: string): ParsedVideoSource {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return { valid: true, platform: 'Studio Preview', embedUrl: '' };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { valid: false, error: 'Enter a valid https:// video link (YouTube, Vimeo, or MP4).' };
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    return { valid: false, error: 'Only http:// or https:// video URLs are supported.' };
  }

  const host = parsed.hostname.replace(/^www\./, '').toLowerCase();

  // YouTube
  if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'youtu.be') {
    let videoId = '';
    if (host === 'youtu.be') {
      videoId = parsed.pathname.slice(1).split('/')[0] ?? '';
    } else if (parsed.pathname.startsWith('/embed/')) {
      videoId = parsed.pathname.replace('/embed/', '').split('/')[0] ?? '';
    } else if (parsed.pathname.startsWith('/shorts/')) {
      videoId = parsed.pathname.replace('/shorts/', '').split('/')[0] ?? '';
    } else {
      videoId = parsed.searchParams.get('v') ?? '';
    }

    if (/^[a-zA-Z0-9_-]{6,15}$/.test(videoId)) {
      return {
        valid: true,
        platform: 'YouTube',
        embedUrl: `https://www.youtube-nocookie.com/embed/${videoId}?rel=0`,
      };
    }
    return { valid: false, error: 'Could not find a valid YouTube video ID in that URL.' };
  }

  // Vimeo
  if (host === 'vimeo.com' || host === 'player.vimeo.com') {
    const match = parsed.pathname.match(/(\d{5,12})/);
    if (match) {
      return {
        valid: true,
        platform: 'Vimeo',
        embedUrl: `https://player.vimeo.com/video/${match[1]}`,
      };
    }
    return { valid: false, error: 'Could not find a valid Vimeo video ID in that URL.' };
  }

  // Direct MP4 / WebM
  if (/\.(mp4|webm)(\?.*)?$/i.test(parsed.pathname + parsed.search)) {
    return {
      valid: true,
      platform: 'Direct MP4',
      embedUrl: parsed.toString(),
    };
  }

  return {
    valid: false,
    error: 'Supported links: YouTube, Vimeo, or a direct .mp4 / .webm URL (or leave blank for preview).',
  };
}

export function filterVideosByCategory(videos: VideoReel[], category: CategoryId): VideoReel[] {
  if (category === 'All') return videos;
  return videos.filter((video) => video.category === category);
}

export function formatViewCount(views: number): string {
  if (views >= 1000) {
    return `${(views / 1000).toFixed(1).replace(/\.0$/, '')}k views`;
  }
  return `${Math.max(0, views)} views`;
}

export function validateVideoConnectorForm(input: {
  title: string;
  creatorName: string;
  videoUrl: string;
  productId: string;
}): {
  valid: boolean;
  errors: Partial<Record<'title' | 'creatorName' | 'videoUrl' | 'productId', string>>;
  parsedSource?: Extract<ParsedVideoSource, { valid: true }>;
} {
  const errors: Partial<Record<'title' | 'creatorName' | 'videoUrl' | 'productId', string>> = {};

  if (input.title.trim().length < 4) {
    errors.title = 'Enter a short video title (at least 4 characters).';
  }
  if (input.creatorName.trim().length < 2) {
    errors.creatorName = 'Enter the creator or customer name.';
  }
  if (!input.productId) {
    errors.productId = 'Select an Amazon US product to connect to this video.';
  }

  const parsedSource = parseVideoUrl(input.videoUrl);
  if (!parsedSource.valid) {
    errors.videoUrl = parsedSource.error;
  }

  if (Object.keys(errors).length > 0 || !parsedSource.valid) {
    return { valid: false, errors };
  }

  return { valid: true, errors: {}, parsedSource };
}
