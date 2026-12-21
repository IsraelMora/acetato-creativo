import { imageUrl, imageSrcset } from '../lib/assets';

export const heroImage = {
  portrait: {
    src: imageUrl('hero-photo-portrait-840.webp'),
    srcset: imageSrcset([
      ['hero-photo-portrait-560.webp', 560],
      ['hero-photo-portrait-840.webp', 840],
    ]),
    sizes: '100vw',
    media: '(max-width: 479px)',
  },
  landscape: {
    src: imageUrl('hero-photo.webp'),
    srcset: imageSrcset([
      ['hero-photo-900.webp', 900],
      ['hero-photo-1200.webp', 1200],
      ['hero-photo.webp', 1650],
    ]),
    sizes: '(max-width: 767px) 100vw, 101vw',
    media: '(min-width: 480px)',
  },
};
