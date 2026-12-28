import "server-only";
import { get } from "@vercel/blob";
import { cacheLife, cacheTag } from "next/cache";
import { DETAILS_PATH, DETAILS_TAG, type ManualDetailsMap } from "./manual-details";

/** Reads the admin's specs file without caching (for read-modify-write in the save action). */
export async function readManualDetails(): Promise<ManualDetailsMap> {
  if (!process.env.BLOB_READ_WRITE_TOKEN) return {};
  const blob = await get(DETAILS_PATH, { access: "private", useCache: false });
  if (!blob || blob.statusCode !== 200) return {};
  return JSON.parse(await new Response(blob.stream).text()) as ManualDetailsMap;
}

/** Cached copy for pages; saves call updateTag(DETAILS_TAG). */
export async function getManualDetails(): Promise<ManualDetailsMap> {
  "use cache: remote";
  cacheTag(DETAILS_TAG);
  try {
    const map = await readManualDetails();
    cacheLife("max");
    return map;
  } catch (err) {
    // Storage hiccup: show the official specs for now and retry soon.
    console.error("Failed to read manual product details", err);
    cacheLife("minutes");
    return {};
  }
}
