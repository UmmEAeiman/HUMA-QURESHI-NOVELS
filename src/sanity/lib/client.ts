import { createClient } from 'next-sanity';

import { apiVersion, dataset, projectId } from '../env';

export const client = createClient({
  projectId,
  dataset,
  apiVersion,
  useCdn: true, // Set to false if statically generating pages, using ISR or tag-based revalidation
  token: process.env.SANITY_COMMENTS_TOKEN,
});

// Retry transient network failures (TLS resets, connection drops) up to
// 6 times with growing backoff. HTTP error responses are not retried.
// On Cloudflare's network the first attempt normally succeeds; the
// retries only guard against occasional connection resets.
const baseFetch = client.fetch.bind(client);
(client as any).fetch = async (query: string, params: any = {}, options: any = {}) => {
  let lastError: unknown;
  for (let attempt = 0; attempt < 6; attempt++) {
    try {
      return await baseFetch(query, params, options);
    } catch (err) {
      lastError = err;
      const status = (err as any)?.statusCode ?? (err as any)?.response?.status;
      if (status || attempt === 5) throw err;
      await new Promise((resolve) => setTimeout(resolve, 400 * (attempt + 1)));
    }
  }
  throw lastError;
};

// Enhanced client with caching and performance optimizations
export const optimizedClient = {
  ...client,
  // Override fetch method to add caching layer
  async fetch<T = any>(query: string, params?: any, options?: any) {
    // Add basic caching for identical queries
    const cacheKey = JSON.stringify({ query, params });

    // In a real implementation, you might want to use a proper cache
    // For now, we'll just call the original fetch
    return client.fetch<T>(query, params, options);
  },

  // Method to fetch with specified tags for revalidation.
  // Long fallback revalidate (24h) keeps Cloudflare KV cache writes rare;
  // the Sanity webhook (/api/revalidate) purges these tags on publish.
  async fetchWithTags<T = any>(query: string, tags: string[], params?: any) {
    return client.fetch<T>(query, params, {
      next: { revalidate: 86400, tags }
    });
  },

  // Method to fetch with revalidation time
  async fetchWithRevalidation<T = any>(query: string, revalidate: number, params?: any) {
    return client.fetch<T>(query, params, {
      next: { revalidate }
    });
  }
};
