import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Returns the image URL from Vercel Blob storage.
 * Since we now store URLs directly (not opaque storage IDs),
 * this is a simple passthrough helper.
 */
export function getImageUrl(imageUrl: string | null | undefined): string | null {
  return imageUrl ?? null;
}
