import axios from "axios";
import type { SearchResult } from "../types/index.js";

const NVIDIA_PRIORITY_SOURCES = [
  "nvidia.com/en-us/geforce/forums/gfn-tech-support",
  "nvidia.com/es-es/support/consumer",
  "nvidia.custhelp.com",
];

export async function searchWithPriority(query: string): Promise<{ results: SearchResult[]; source: string }> {
  // Layer 1: NVIDIA official sources via DDG site: search
  const nvidiaResults = await searchNvidiaSites(query);
  if (nvidiaResults.length > 0) {
    return { results: nvidiaResults, source: "nvidia" };
  }

  // Layer 2: General DuckDuckGo fallback
  const ddgResults = await searchDuckDuckGo(query);
  return { results: ddgResults, source: "ddg" };
}

async function searchNvidiaSites(query: string): Promise<SearchResult[]> {
  const results: SearchResult[] = [];

  for (const site of NVIDIA_PRIORITY_SOURCES) {
    try {
      const siteQuery = `site:${site} GeForce NOW ${query}`;
      const response = await axios.get("https://api.duckduckgo.com/", {
        params: {
          q: siteQuery,
          format: "json",
          no_html: 1,
          skip_disambig: 1,
          no_redirect: 1,
        },
        timeout: 5000,
      });

      const data = response.data as DuckDuckGoResponse;

      if (data.AbstractText && data.AbstractText.length > 30) {
        results.push({
          title: data.Heading || `Soporte NVIDIA — ${query}`,
          snippet: data.AbstractText.slice(0, 400),
          url: data.AbstractURL || `https://${site}`,
        });
      }

      if (data.RelatedTopics && Array.isArray(data.RelatedTopics)) {
        for (const topic of data.RelatedTopics.slice(0, 2)) {
          if ("Text" in topic && topic.Text && topic.FirstURL) {
            results.push({
              title: topic.Text.slice(0, 100),
              snippet: topic.Text.slice(0, 300),
              url: topic.FirstURL,
            });
          }
        }
      }

      if (results.length >= 2) break;
    } catch {
      continue;
    }
  }

  // Try HTML endpoint for forum search if no results yet
  if (results.length === 0) {
    try {
      const forumResults = await searchNvidiaHtml(query);
      results.push(...forumResults);
    } catch {
      // ignore
    }
  }

  return results.slice(0, 3);
}

async function searchNvidiaHtml(query: string): Promise<SearchResult[]> {
  const searchQuery = `site:nvidia.com GeForce NOW ${query}`;
  const response = await axios.get("https://html.duckduckgo.com/html/", {
    params: { q: searchQuery },
    headers: {
      "User-Agent": "Mozilla/5.0 (compatible; DigevitoBot/1.0)",
      Accept: "text/html",
    },
    timeout: 7000,
  });

  const html = response.data as string;
  const results: SearchResult[] = [];

  // Parse result blocks from DDG HTML
  const resultPattern = /<a[^>]+class="result__a"[^>]+href="([^"]+)"[^>]*>([^<]+)<\/a>[\s\S]*?<a[^>]+class="result__snippet"[^>]*>([\s\S]*?)<\/a>/g;
  let match;
  while ((match = resultPattern.exec(html)) !== null && results.length < 3) {
    const url = match[1] ?? "";
    const title = match[2]?.trim() ?? "";
    const snippet = (match[3] ?? "").replace(/<[^>]+>/g, "").trim();

    if (url && title && snippet.length > 20 && url.includes("nvidia.com")) {
      results.push({ title: title.slice(0, 100), snippet: snippet.slice(0, 300), url });
    }
  }

  return results;
}

export async function searchDuckDuckGo(query: string): Promise<SearchResult[]> {
  try {
    const searchQuery = `GeForce NOW Digevo LATAM ${query}`;
    const response = await axios.get("https://api.duckduckgo.com/", {
      params: {
        q: searchQuery,
        format: "json",
        no_html: 1,
        skip_disambig: 1,
        no_redirect: 1,
      },
      timeout: 5000,
    });

    const data = response.data as DuckDuckGoResponse;
    const results: SearchResult[] = [];

    if (data.AbstractText && data.AbstractText.length > 30) {
      results.push({
        title: data.Heading || "Resultado relevante",
        snippet: data.AbstractText.slice(0, 300),
        url: data.AbstractURL || "https://geforcenow.digevo.com/ayuda",
      });
    }

    if (data.RelatedTopics && Array.isArray(data.RelatedTopics)) {
      for (const topic of data.RelatedTopics.slice(0, 3)) {
        if ("Text" in topic && topic.Text && topic.FirstURL) {
          results.push({
            title: topic.Text.slice(0, 80),
            snippet: topic.Text.slice(0, 200),
            url: topic.FirstURL,
          });
        }
      }
    }

    return results.slice(0, 3);
  } catch {
    return [];
  }
}

interface DuckDuckGoResponse {
  Heading?: string;
  AbstractText?: string;
  AbstractURL?: string;
  RelatedTopics?: Array<{ Text?: string; FirstURL?: string } | { Topics: unknown[] }>;
}
