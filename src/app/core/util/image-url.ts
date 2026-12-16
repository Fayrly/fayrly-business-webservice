const EXTERNAL_IMAGE = /^https?:\/\/\S+$/i;
const UPLOADED_IMAGE = /^\/api\/v1\/uploads\/[0-9]{4}\/[0-9]{2}\/[0-9a-f-]{36}\.(jpg|png|webp)$/;

/** Accepts empty values, legacy http(s) image URLs, and stored upload paths. */
export function isAllowedImageSource(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) {
    return true;
  }
  return EXTERNAL_IMAGE.test(trimmed) || UPLOADED_IMAGE.test(trimmed);
}
