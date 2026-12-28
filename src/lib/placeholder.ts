import sharp from 'sharp';

// A tiny copy of an image, stored in the page itself. The browser stretches it into a soft
// preview, so the page looks complete from the top while the real images are loading.
export async function placeholder(path: string) {
  const image = await sharp('public' + path).resize(24).webp({ quality: 50 }).toBuffer();
  return `background: url(data:image/webp;base64,${image.toString('base64')}) center / 100% 100%`;
}
