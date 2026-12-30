export type Media =
  | { type: "none" }
  | { type: "image" | "video" | "embed"; src: string };

export type VideoEmbedOptions = {
  autoplay?: boolean;
  muted?: boolean;
  loop?: boolean;
  background?: boolean;
  controls?: boolean;
};

const YOUTUBE_HOSTS = new Set(["youtube.com", "www.youtube.com", "m.youtube.com", "music.youtube.com", "youtu.be", "youtube-nocookie.com", "www.youtube-nocookie.com"]);
const VIMEO_HOSTS = new Set(["vimeo.com", "www.vimeo.com", "player.vimeo.com"]);

function videoIds(url: URL): { provider: "youtube" | "vimeo"; id: string; hash?: string } | null {
  const host = url.hostname.toLowerCase();
  const parts = url.pathname.split("/").filter(Boolean);

  if (YOUTUBE_HOSTS.has(host)) {
    const id = host === "youtu.be"
      ? parts[0]
      : url.searchParams.get("v") || url.pathname.match(/\/(?:embed|shorts|live|v)\/([\w-]{6,})/i)?.[1];
    return id && /^[\w-]{6,}$/.test(id) ? { provider: "youtube", id } : null;
  }

  if (VIMEO_HOSTS.has(host)) {
    const index = parts.findIndex((part) => /^\d+$/.test(part));
    const id = index >= 0 ? parts[index] : "";
    const pathHash = index >= 0 && parts[index + 1] && !/^\d+$/.test(parts[index + 1]) ? parts[index + 1] : "";
    const hash = url.searchParams.get("h") || pathHash || undefined;
    return id ? { provider: "vimeo", id, hash } : null;
  }
  return null;
}

/** Convertit les liens de partage YouTube/Vimeo en véritables URL de lecteur intégrable. */
export function videoEmbedUrl(raw: string | null | undefined, options: VideoEmbedOptions = {}): string | null {
  const value = (raw ?? "").trim();
  if (!value) return null;
  let url: URL;
  try { url = new URL(value); } catch { return null; }
  if (url.protocol !== "https:") return null;
  const parsed = videoIds(url);
  if (!parsed) return null;

  const autoplay = options.autoplay !== false;
  const muted = options.muted !== false;
  const loop = options.loop !== false;
  const background = options.background !== false;
  if (parsed.provider === "youtube") {
    const params = new URLSearchParams({
      autoplay: autoplay ? "1" : "0",
      mute: muted ? "1" : "0",
      loop: loop ? "1" : "0",
      playlist: parsed.id,
      playsinline: "1",
      controls: options.controls === true ? "1" : background ? "0" : "1",
      rel: "0",
      modestbranding: "1",
    });
    return `https://www.youtube-nocookie.com/embed/${parsed.id}?${params.toString()}`;
  }

  const params = new URLSearchParams();
  if (parsed.hash) params.set("h", parsed.hash);
  if (autoplay) params.set("autoplay", "1");
  if (muted) params.set("muted", "1");
  if (loop) params.set("loop", "1");
  if (background) {
    params.set("background", "1");
    params.set("title", "0");
    params.set("byline", "0");
    params.set("portrait", "0");
  } else if (options.controls === true) {
    params.set("controls", "1");
  }
  return `https://player.vimeo.com/video/${parsed.id}${params.size ? "?" + params.toString() : ""}`;
}

/** Accepte les liens HTTPS d’images, vidéos directes, flux HLS, YouTube et Vimeo. */
export function mediaFromUrl(raw: string | null | undefined): Media {
  const value = (raw ?? "").trim();
  if (!value) return { type: "none" };

  let url: URL;
  try { url = new URL(value); } catch { return { type: "none" }; }
  if (url.protocol !== "https:") return { type: "none" };

  if (videoIds(url)) return { type: "embed", src: videoEmbedUrl(value) || value };

  if (/\.(mp4|webm|mov|m4v|ogv|ogg|m3u8)$/i.test(url.pathname)) {
    return { type: "video", src: url.toString() };
  }
  return { type: "image", src: url.toString() };
}
