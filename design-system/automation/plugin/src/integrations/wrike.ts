import type { CampaignBrief } from "../shared/brief";

export const WRIKE_HOSTS = ["www.wrike.com", "app-eu.wrike.com", "app-us2.wrike.com"] as const;
export type WrikeHost = typeof WRIKE_HOSTS[number];

export function normalizeProjectLink(input: string): string {
  let url: URL;
  try { url = new URL(input.trim()); } catch { throw new Error("Paste a complete Wrike project link."); }
  if (url.protocol !== "https:" || ![...WRIKE_HOSTS, "wrike.com"].includes(url.hostname) || url.username || url.password || url.port) {
    throw new Error("Use an HTTPS project link from Wrike.");
  }
  const hash = new URLSearchParams(url.hash.replace(/^#/, ""));
  const id = url.searchParams.get("id") ?? hash.get("id") ?? hash.get("fid");
  if (!id || !/^\d+$/.test(id)) throw new Error("Use the project's Copy link / permalink (containing id= or #fid=).");
  // Wrike's permalink filter is exact; workspace navigation links are normalized.
  return `https://www.wrike.com/open.htm?id=${id}`;
}

export function descriptionText(html: string): string {
  // Never inject remote HTML into the live document or load linked resources.
  const doc = new DOMParser().parseFromString(html, "text/html");
  doc.querySelectorAll("script,style,iframe,object").forEach(n => n.remove());
  doc.querySelectorAll("td,th").forEach(n => n.append(" "));
  doc.querySelectorAll("br").forEach(n => n.replaceWith("\n"));
  doc.querySelectorAll("p,div,li,h1,h2,h3,h4,h5,h6,tr").forEach(n => n.append("\n"));
  return (doc.body.textContent ?? "").replace(/\u00a0/g, " ").replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
}

type Folder = { id: string; title?: string; description?: string; permalink?: string };
export async function fetchProjectBrief(link: string, token: string, host: WrikeHost, fetcher: typeof fetch = fetch): Promise<CampaignBrief> {
  if (!token.trim()) throw new Error("Add your Wrike access token in Settings first.");
  if (!WRIKE_HOSTS.includes(host)) throw new Error("Choose a supported Wrike data center in Settings.");
  const permalink = normalizeProjectLink(link);
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 20000);
  async function get(path: string): Promise<Folder[]> {
    const response = await fetcher(`https://${host}/api/v4/${path}`, {
      headers: { Authorization: `Bearer ${token.trim()}`, Accept: "application/json" },
      signal: controller.signal, redirect: "error",
    });
    if (!response.ok) {
      const messages: Record<number, string> = {
        401: "Wrike rejected the token. Check the token and data center in Settings.",
        403: "Your Wrike account cannot access this project.",
        404: "Wrike project not found or not shared with your account.",
        429: "Wrike is rate limiting requests. Wait a moment, then retry.",
      };
      throw new Error(messages[response.status] ?? `Wrike request failed (${response.status}). Retry later.`);
    }
    const json = await response.json();
    if (!Array.isArray(json.data)) throw new Error("Wrike returned an unexpected response.");
    return json.data;
  }
  try {
    const matches = await get(`folders?permalink=${encodeURIComponent(permalink)}`);
    if (matches.length !== 1 || !/^[A-Z0-9]+$/i.test(matches[0]?.id ?? "")) {
      throw new Error("No unique project found. Use the project's Copy link, and check that it is shared with you.");
    }
    const details = await get(`folders/${encodeURIComponent(matches[0].id)}`);
    const project = details.find(p => p.id === matches[0].id);
    if (!project) throw new Error("Wrike did not return the project details.");
    const body = descriptionText(project.description ?? "");
    if (!body) throw new Error("This project's description is empty. Paste the brief below if it lives in a task or attachment.");
    if (body.length > 50000) throw new Error("The brief exceeds 50,000 characters. Paste the relevant campaign section instead.");
    return { title: project.title ?? "Wrike project", body, source: "wrike", permalink, fetchedAt: new Date().toISOString() };
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") throw new Error("Wrike timed out. Try Fetch again.");
    if (error instanceof TypeError) throw new Error("Could not reach Wrike. Check your connection and the plugin's network permissions.");
    throw error;
  } finally { clearTimeout(timeout); }
}
