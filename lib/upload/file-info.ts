const BY_EXTENSION: Record<string, string> = {
  jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", gif: "image/gif", webp: "image/webp",
  avif: "image/avif", heic: "image/heic", heif: "image/heif", bmp: "image/bmp", tif: "image/tiff",
  tiff: "image/tiff", dng: "image/x-adobe-dng", mp4: "video/mp4", m4v: "video/x-m4v",
  mov: "video/quicktime", webm: "video/webm", mkv: "video/x-matroska", avi: "video/x-msvideo",
  "3gp": "video/3gpp",
};

/** Some browsers leave the type empty for HEIC, MKV and others. */
export function mimeTypeOf(file: { name: string; type: string }) {
  if (/^(image|video)\//.test(file.type)) return file.type;
  return BY_EXTENSION[file.name.split(".").pop()?.toLowerCase() ?? ""] ?? null;
}

type Size = { width: number | null; height: number | null };
const UNKNOWN: Size = { width: null, height: null };

/** Measured in the browser so the grid has the right shape straight away. */
export async function measure(file: File, mimeType: string): Promise<Size> {
  try {
    if (mimeType.startsWith("image/")) {
      const bitmap = await createImageBitmap(file);
      const size = { width: bitmap.width, height: bitmap.height };
      bitmap.close();
      return size;
    }
    return await new Promise<Size>((resolve) => {
      const video = document.createElement("video");
      const url = URL.createObjectURL(file);
      const done = (size: Size) => {
        clearTimeout(timer);
        URL.revokeObjectURL(url);
        resolve(size);
      };
      const timer = setTimeout(() => done(UNKNOWN), 4000);
      video.preload = "metadata";
      video.onloadedmetadata = () =>
        done({ width: video.videoWidth || null, height: video.videoHeight || null });
      video.onerror = () => done(UNKNOWN);
      video.src = url;
    });
  } catch {
    return UNKNOWN; // a format the browser cannot decode
  }
}

/** A cover is shown small, so a 1600 px JPEG is plenty and uploads quickly. */
export async function shrinkCover(file: File): Promise<File> {
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    const context = canvas.getContext("2d");
    if (!context) return file;
    context.fillStyle = "#fff"; // JPEG has no transparency
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, "image/jpeg", 0.88));
    return blob ? new File([blob], "Album cover.jpg", { type: "image/jpeg" }) : file;
  } catch {
    return file; // a format the browser cannot decode; Drive may still show it
  }
}
