import "server-only";

import { cacheTag } from "next/cache";

import { businessRepository } from "./repository";

export const BUSINESS_CACHE_TAG = "business";

/**
 * Business profile for headers and printouts. Cached because it changes
 * rarely; call updateTag(BUSINESS_CACHE_TAG) after editing settings.
 */
export async function getBusinessProfile() {
  "use cache";
  cacheTag(BUSINESS_CACHE_TAG);
  const b = await businessRepository.get();
  return { name: b.name, tagline: b.tagline, phones: b.phones, address: b.address };
}
