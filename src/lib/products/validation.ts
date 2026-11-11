
export type ProductType = "physical" | "digital";
export type ProductStatus = "draft" | "active" | "archived";

export const PRODUCT_IMAGE_MAX_SIZE = 5 * 1024 * 1024;
export const DIGITAL_FILE_MAX_SIZE = 100 * 1024 * 1024;

export const PRODUCT_IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
] as const;

export const DIGITAL_FILE_TYPES = [
  "application/pdf",
  "application/zip",
  "application/x-zip-compressed",
  "application/epub+zip",
  "audio/mpeg",
  "audio/mp4",
  "audio/wav",
  "audio/x-wav",
  "video/mp4",
  "video/webm",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation",
] as const;

export function isProductType(value: unknown): value is ProductType {
  return value === "physical" || value === "digital";
}

export function isProductStatus(value: unknown): value is ProductStatus {
  return (
    value === "draft" ||
    value === "active" ||
    value === "archived"
  );
}

export function createProductSlug(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 70);
}
