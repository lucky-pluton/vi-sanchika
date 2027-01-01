const MAX_DIMENSION = 1600;
const TARGET_MAX_BYTES = 900 * 1024; // ~900 KB keeps 3 photos well under Vercel's 4.5 MB limit

/**
 * Gently optimizes large photographs on-device before upload so multi-photo
 * memories upload quickly on mobile and fit comfortably within serverless limits.
 */
export async function optimizePhotoForUpload(file: File): Promise<File> {
  if (file.size <= TARGET_MAX_BYTES) {
    return file;
  }

  try {
    const bitmap = await createImageBitmap(file);
    const { width, height } = bitmap;
    const scale = Math.min(1, MAX_DIMENSION / Math.max(width, height));
    const targetWidth = Math.max(1, Math.round(width * scale));
    const targetHeight = Math.max(1, Math.round(height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = targetWidth;
    canvas.height = targetHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      bitmap.close();
      return file;
    }

    ctx.drawImage(bitmap, 0, 0, targetWidth, targetHeight);
    bitmap.close();

    const outputType = file.type === 'image/png' ? 'image/webp' : 'image/jpeg';
    const outputExt = outputType === 'image/webp' ? '.webp' : '.jpg';

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, outputType, 0.84)
    );

    if (!blob || blob.size >= file.size) {
      return file;
    }

    const baseName = file.name.replace(/\.[^.]+$/, '') || 'memory-photo';
    return new File([blob], `${baseName}${outputExt}`, {
      type: outputType,
      lastModified: Date.now(),
    });
  } catch {
    // Fall back to original file if browser cannot decode bitmap
    return file;
  }
}
