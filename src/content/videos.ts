/**
 * Videos page. Titles are English source strings. Thumbnails are self-hosted
 * (public/images/videos/<id>.webp) so that no request reaches YouTube until a
 * visitor chooses to play a video.
 */

export type VideoSource =
  | { kind: 'video'; id: string }
  | { kind: 'playlist'; list: string; thumbnail: string }
  | { kind: 'unavailable' };

export interface Video {
  slug: string;
  title: string;
  /** Values for {placeholders} in the title. */
  values?: Record<string, number>;
  source: VideoSource;
}

const yt = (id: string): VideoSource => ({ kind: 'video', id });

export const VIDEOS: readonly Video[] = [
  {
    slug: 'land-restoration',
    title: 'Land Restoration',
    source: { kind: 'playlist', list: 'PLAE9AE5B8FAF1E489', thumbnail: 'Uq9Jh2EdKQE' },
  },
  { slug: 'trees', title: 'Trees', source: yt('JcZIpG6Ay4M') },
  { slug: 'fanya-juu-terraces', title: 'Fanya Juu Terraces', source: yt('b9Z_wYJyBCE') },
  { slug: 'zai-holes', title: 'Zaï Holes', source: yt('eyaJEkAubdE') },
  { slug: 'stone-lines', title: 'Stone Lines', source: yt('dO16g4LgBjI') },
  { slug: 'evergreen-agriculture', title: 'Evergreen Agriculture', source: yt('D6l-6KJQeT4') },
  {
    slug: 'adapting-to-climate-change',
    title: 'Adapting to Climate Change',
    source: { kind: 'playlist', list: 'UUoeN5nAIVN_qd_rp0I_jJWA', thumbnail: 'CdzJcmbljA4' },
  },
  { slug: 'commercial-farming', title: 'Commercial Farming in Africa', source: yt('tHVWNlZWj0E') },
  // The original Esri video embed (video.esri.com/iframe/471) no longer exists.
  { slug: 'coffee-revolution-rwanda', title: 'Coffee Revolution in Rwanda', source: { kind: 'unavailable' } },
  { slug: 'soil-management-1', title: 'Soil Management – Part {part}', values: { part: 1 }, source: yt('ucdsju8FYKw') },
  { slug: 'sand-dams', title: 'Sand Dams', source: yt('YjzcfPax4As') },
  { slug: 'irrigation-towers', title: 'Irrigation Towers', source: yt('1WIJ0Bysq-k') },
  { slug: 'wastewater-irrigation', title: 'Irrigation using Wastewater', source: yt('f_EnUGa_GdM') },
  {
    slug: 'cooperative-strategies-1',
    title: 'Cooperative Strategies & Community-led approaches – Part {part}',
    values: { part: 1 },
    source: yt('3spV2s_14Fc'),
  },
  {
    slug: 'cooperative-strategies-2',
    title: 'Cooperative Strategies & Community-led approaches – Part {part}',
    values: { part: 2 },
    source: yt('052GPmKYe1I'),
  },
  {
    slug: 'cooperative-strategies-3',
    title: 'Cooperative Strategies & Community-led approaches – Part {part}',
    values: { part: 3 },
    source: yt('6scGogPxQQ4'),
  },
];

export function videoUrls(source: VideoSource): { watch: string; embed: string; thumbnail: string } | null {
  switch (source.kind) {
    case 'video':
      return {
        watch: `https://www.youtube.com/watch?v=${source.id}`,
        embed: `https://www.youtube-nocookie.com/embed/${source.id}?autoplay=1&rel=0`,
        thumbnail: `images/videos/${source.id}.webp`,
      };
    case 'playlist':
      return {
        watch: `https://www.youtube.com/playlist?list=${source.list}`,
        embed: `https://www.youtube-nocookie.com/embed/videoseries?list=${source.list}&autoplay=1&rel=0`,
        thumbnail: `images/videos/${source.thumbnail}.webp`,
      };
    case 'unavailable':
      return null;
  }
}
