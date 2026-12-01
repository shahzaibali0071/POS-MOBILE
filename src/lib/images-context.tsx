"use client";

import { createContext, useContext, type ReactNode } from "react";

export const ImagesContext = createContext<Record<string, string[]>>({});

/** Makes the uploaded product photos available to every client component (cards, cart, search). */
export function ImagesProvider({ images, children }: { images: Record<string, string[]>; children: ReactNode }) {
  return <ImagesContext.Provider value={images}>{children}</ImagesContext.Provider>;
}

/** Studio photos for a product, keyed by its POS id (stable even when the name changes). */
export const useProductImages = (posId: number): string[] => useContext(ImagesContext)[String(posId)] ?? [];

/** Every photo of a product, in display order: Photo Studio uploads, then the official/shop gallery. */
export function useProductPhotos(p: { posId: number; gallery?: string[]; image?: string }): string[] {
  const studio = useProductImages(p.posId);
  const rest = p.gallery?.length ? p.gallery : p.image ? [p.image] : [];
  return [...studio, ...rest.filter((u) => !studio.includes(u))];
}
