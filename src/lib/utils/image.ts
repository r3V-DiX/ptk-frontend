/**
 * src/lib/utils/image.ts
 *
 * Client-side image processor for organization branding logos.
 * Handles format validation, vector SVG preservation, and responsive bitmap
 * resizing down to max 256x256 to ensure optimal storage and instant rendering.
 */

export const MAX_LOGO_FILE_SIZE_BYTES = 2 * 1024 * 1024; // 2MB
export const MAX_LOGO_DIMENSION = 256;

export async function processLogoImageFile(file: File): Promise<string> {
  if (!file) throw new Error('No file provided.');

  if (!file.type.startsWith('image/')) {
    throw new Error('Please select a valid image file (PNG, JPG, SVG, or WebP).');
  }

  if (file.size > MAX_LOGO_FILE_SIZE_BYTES) {
    throw new Error('Logo image file must be 2MB or smaller.');
  }

  // Preserve SVGs as crisp vector markup data URLs
  if (file.type === 'image/svg+xml') {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => resolve(e.target?.result as string);
      reader.onerror = () => reject(new Error('Failed to read SVG file.'));
      reader.readAsDataURL(file);
    });
  }

  // Process raster images through Canvas for dimension normalization & compression
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        try {
          const maxDim = MAX_LOGO_DIMENSION;
          let width = img.width;
          let height = img.height;

          if (width > maxDim || height > maxDim) {
            if (width > height) {
              height = Math.round((height * maxDim) / width);
              width = maxDim;
            } else {
              width = Math.round((width * maxDim) / height);
              height = maxDim;
            }
          }

          const canvas = document.createElement('canvas');
          canvas.width = Math.max(1, width);
          canvas.height = Math.max(1, height);

          const ctx = canvas.getContext('2d');
          if (!ctx) {
            // Fallback to direct data URL if canvas context unavailable
            return resolve(e.target?.result as string);
          }

          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = 'high';
          ctx.drawImage(img, 0, 0, width, height);

          // Prefer WebP with PNG fallback
          const format = file.type === 'image/png' ? 'image/png' : 'image/webp';
          const compressed = canvas.toDataURL(format, 0.88);
          resolve(compressed);
        } catch {
          resolve(e.target?.result as string);
        }
      };
      img.onerror = () => reject(new Error('Failed to process image.'));
      img.src = e.target?.result as string;
    };
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.readAsDataURL(file);
  });
}
