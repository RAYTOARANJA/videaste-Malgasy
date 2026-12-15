export type Media =
  | { type: "none" }
  | { type: "image" | "video" | "embed"; src: string };

/** Accepte uniquement HTTPS, et réserve les intégrations aux domaines YouTube/Vimeo. */
export function mediaFromUrl(raw: string | null | undefined): Media {
  const value = (raw ?? "").trim();
  if (!value) return { type: "none" };

  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return { type: "none" };
  }
  if (url.protocol !== "https:") return { type: "none" };

  const host = url.hostname.toLowerCase();
  const youtubeHosts = new Set(["youtube.com", "www.youtube.com", "m.youtube.com", "youtu.be"]);
  const vimeoHosts = new Set(["vimeo.com", "www.vimeo.com", "player.vimeo.com"]);

  if (youtubeHosts.has(host)) {
    const id = host === "youtu.be"
      ? url.pathname.split("/").filter(Boolean)[0]
      : url.searchParams.get("v") || url.pathname.match(/\/(?:embed|shorts)\/([\w-]{11})/)?.[1];
    if (!id || !/^[\w-]{11}$/.test(id)) return { type: "none" };
    return {
      type: "embed",
      src: `https://www.youtube.com/embed/${id}?autoplay=1&mute=1&loop=1&controls=0&playlist=${id}`,
    };
  }

  if (vimeoHosts.has(host)) {
    const id = url.pathname.split("/").filter(Boolean).pop();
    if (!id || !/^\d+$/.test(id)) return { type: "none" };
    return {
      type: "embed",
      src: `https://player.vimeo.com/video/${id}?background=1&autoplay=1&loop=1&muted=1`,
    };
  }

  if (/\.(mp4|webm)$/i.test(url.pathname)) return { type: "video", src: url.toString() };
  return { type: "image", src: url.toString() };
}
