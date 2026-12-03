/**
 * Screenshots and photos (Pics page and the home page carousel).
 * Captions are English source strings, translated through the .po catalogs.
 */

export interface GalleryImage {
  /** Anchor id and file stem; screenshot slugs match the old WordPress attachment URLs. */
  slug: string;
  /** Visible caption (also used as alt text when `alt` is not given). */
  caption: string;
  /** Alternative text, when it should differ from the caption. */
  alt?: string;
  /** False to hide the caption under the picture (the original page had none for it). */
  showCaption?: boolean;
  /** Directory under public/images. */
  dir: 'screens' | 'photos';
  width: number;
  height: number;
  /** Width of the small WebP variant. */
  smallWidth: number;
}

const screen = (slug: string, caption: string): GalleryImage => ({
  slug,
  caption,
  dir: 'screens',
  width: 800,
  height: 450,
  smallWidth: 480,
});

const photo = (slug: string, caption: string, alt: string, showCaption = true): GalleryImage => ({
  slug,
  caption,
  alt,
  showCaption,
  dir: 'photos',
  width: 1024,
  height: 768,
  smallWidth: 480,
});

export const FOCUS_GROUP: readonly GalleryImage[] = [
  photo(
    'focus-group-1',
    'Our focus group learns the game and offers feedback',
    'Two focus group participants play Farm Defenders on a laptop',
  ),
  photo(
    'focus-group-2',
    'Focus group',
    'A focus group participant plays Farm Defenders on a desktop computer',
    false,
  ),
  photo(
    'focus-group-3',
    'Focus group',
    'Several focus group participants play the game at computers in a test room',
    false,
  ),
];

export const SCREENSHOTS: readonly GalleryImage[] = [
  screen('title', 'Welcome to Farm Defenders'),
  screen('village', 'Regroup back at home and improve your village with your proceeds'),
  screen('campaign', 'Navigate Africa, and farm all the major climatic zones'),
  screen('boma', 'Take advantage of farming with animals'),
  screen('zai-holes', 'Use Zai holes to harvest crops in the most inhospitable conditions'),
  screen('stone-lines', 'Beat erosion using modern natural techniques'),
  screen('rotation', 'Rotate different crops for maximum potential'),
  screen('notill', 'Farm your field with difficult challenges – avoid tilling the field to keep nutrition in the soil'),
  screen('mixed', 'Use a variety of techniques with a variety of crops to make this subsistence farm successful'),
  screen('integrated', 'Grow your crops together to take advantage of each crop’s unique traits'),
  screen('gmo', 'Exploit modern hybrid seeds and techniques to make a powerful farm'),
  screen('fanya-juu', 'Terrace the land to defeat erosion and help your farm succeed'),
  screen('drip', 'Use drip irrigation to farm even in the desert'),
  screen('dam', 'Use man-made dams to irrigate your farm'),
  screen('commercial', 'Use modern technology to gather huge yields on modern farms'),
  screen('coffee', 'Farm coffee in the hills'),
];

/** Slides of the home page carousel, in the order of the original slider. */
export const FEATURED_SLUGS = [
  'campaign',
  'coffee',
  'commercial',
  'dam',
  'drip',
  'fanya-juu',
  'gmo',
  'integrated',
  'mixed',
  'notill',
] as const;

export function featuredScreenshots(): GalleryImage[] {
  return FEATURED_SLUGS.map((slug) => {
    const shot = SCREENSHOTS.find((s) => s.slug === slug);
    if (!shot) throw new Error(`Unknown featured screenshot "${slug}"`);
    return shot;
  });
}

export function imagePaths(image: GalleryImage): { small: string; large: string; fallback: string } {
  const base = `images/${image.dir}/${image.slug}`;
  return {
    small: `${base}-${image.smallWidth}.webp`,
    large: `${base}-${image.width}.webp`,
    fallback: `${base}-${image.width}.jpg`,
  };
}
