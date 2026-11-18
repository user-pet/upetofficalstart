// A YouTube or Vimeo address as an embed address, or "" if it isn't one.
export const videoEmbed = (url) => {
  try {
    const u = new URL(url);
    const host = u.hostname.replace(/^(www|m)\./, "");
    let id = "";
    if (host === "youtu.be") id = u.pathname.slice(1);
    else if (host === "youtube.com" || host === "music.youtube.com") id = u.searchParams.get("v") || (u.pathname.match(/^\/(?:shorts|embed|live)\/([\w-]+)/) || [])[1] || "";
    if (/^[\w-]{6,20}$/.test(id)) return `https://www.youtube-nocookie.com/embed/${id}`;
    if (host === "vimeo.com" || host === "player.vimeo.com") {
      const vimeo = (u.pathname.match(/(\d{5,12})/) || [])[1];
      if (vimeo) return `https://player.vimeo.com/video/${vimeo}`;
    }
  } catch { /* not an address */ }
  return "";
};
