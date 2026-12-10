export function getPreview(url: string, autoplay = false) {
  const parsed = new URL(url);
  const isMp4 = parsed.pathname.toLowerCase().endsWith(".mp4");
  let src = url;

  if (parsed.hostname === "youtube.com" || parsed.hostname === "www.youtube.com") {
    src = "https://www.youtube-nocookie.com/embed/" + (parsed.searchParams.get("v") || "");
  } else if (parsed.hostname === "youtu.be") {
    src = "https://www.youtube-nocookie.com/embed/" + parsed.pathname.slice(1);
  } else if (parsed.hostname === "vimeo.com" || parsed.hostname === "www.vimeo.com") {
    const id = parsed.pathname.split("/").filter(Boolean).pop();
    if (id && /^\d+$/.test(id)) src = "https://player.vimeo.com/video/" + id;
  }

  if (autoplay && !isMp4) {
    const embed = new URL(src);
    embed.searchParams.set("autoplay", "1");
    embed.searchParams.set("mute", "1");
    embed.searchParams.set("playsinline", "1");
    src = embed.toString();
  }

  return { src, isMp4 };
}
