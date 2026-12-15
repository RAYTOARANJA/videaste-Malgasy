export type Media =
  | { type: "none" }
  | { type: "image" | "video" | "embed"; src: string };

/** Détecte si un lien est une image, un MP4, une vidéo YouTube ou Vimeo. */
export function mediaFromUrl(raw: string | null | undefined): Media {
  const u = (raw ?? "").trim();
  if (!u) return { type: "none" };
  let m = u.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/))([\w-]{11})/);
  if (m)
    return {
      type: "embed",
      src: `https://www.youtube.com/embed/${m[1]}?autoplay=1&mute=1&loop=1&controls=0&playlist=${m[1]}`,
    };
  m = u.match(/vimeo\.com\/(?:video\/)?(\d+)/);
  if (m)
    return {
      type: "embed",
      src: `https://player.vimeo.com/video/${m[1]}?background=1&autoplay=1&loop=1&muted=1`,
    };
  if (/\.(mp4|webm)(\?|$)/i.test(u)) return { type: "video", src: u };
  return { type: "image", src: u };
}
