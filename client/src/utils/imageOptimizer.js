/**
 * @module utils/imageOptimizer
 * @description Client-side avatar image crop, downscale (512x512), and WebP compression utility
 * producing lightweight binary Blobs ready for Option A Direct-to-Cloudinary FormData uploads (Protocol 43).
 */

import { AVATAR_CONSTANTS } from './constants.js';

/**
 * Decodes an image File into an HTMLImageElement cleanly for canvas processing.
 *
 * @function loadImageSource
 * @param {File} file - Selected image File instance.
 * @returns {Promise<{ image: HTMLImageElement, revoke: () => void }>} Loaded image element and URL cleanup callback.
 * @throws {Error} When the browser fails to decode the image file.
 */
export const loadImageSource = (file) =>
  new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => resolve({ image, revoke: () => URL.revokeObjectURL(objectUrl) });
    image.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Failed to decode selected image file.'));
    };
    image.src = objectUrl;
  });

/**
 * Validates size/MIME, center-crops into a square up to 512x512, and exports an optimized WebP Blob.
 *
 * @function optimizeAvatarImage
 * @param {File} file - Candidate avatar image selected by the user.
 * @returns {Promise<{ blob: Blob, fileName: string, mimeType: string }>} Compressed WebP avatar payload.
 * @throws {Error} When file type/dimensions/size are invalid or canvas encoding fails.
 */
export const optimizeAvatarImage = async (file) => {
  if (!file || !file.type?.startsWith('image/')) {
    throw new Error('Please choose a valid image file (PNG, JPG, WebP, or GIF).');
  }
  if (file.size > AVATAR_CONSTANTS.MAX_SIZE_BYTES) {
    throw new Error('Avatar image must be 5 MB or smaller.');
  }

  const { image, revoke } = await loadImageSource(file);

  try {
    if (!image.naturalWidth || !image.naturalHeight) {
      throw new Error('Selected image has invalid dimensions.');
    }
    const maxDim = AVATAR_CONSTANTS.MAX_DIMENSION;
    const minSide = Math.min(image.naturalWidth, image.naturalHeight);
    const targetSize = Math.min(minSide, maxDim);

    const sx = Math.floor((image.naturalWidth - minSide) / 2);
    const sy = Math.floor((image.naturalHeight - minSide) / 2);

    const canvas = document.createElement('canvas');
    canvas.width = targetSize;
    canvas.height = targetSize;

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Browser canvas rendering context is unavailable.');
    }

    ctx.drawImage(image, sx, sy, minSide, minSide, 0, 0, targetSize, targetSize);

    const blob = await new Promise((resolve, reject) => {
      canvas.toBlob(
        (result) => {
          if (result) {
            resolve(result);
          } else {
            reject(new Error('Failed to encode optimized avatar image.'));
          }
        },
        AVATAR_CONSTANTS.OUTPUT_MIME,
        AVATAR_CONSTANTS.OUTPUT_QUALITY
      );
    });

    const baseName = (file.name || 'avatar').replace(/\.[^/.]+$/, '');
    return {
      blob,
      fileName: `${baseName}.webp`,
      mimeType: AVATAR_CONSTANTS.OUTPUT_MIME,
    };
  } finally {
    revoke();
  }
};

export default optimizeAvatarImage;
