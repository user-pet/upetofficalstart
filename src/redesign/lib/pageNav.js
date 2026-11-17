// How visitors move between a profile and its extra pages.

// Pages sit under the profile and are reached by scrolling, unless the owner
// chose to show one at a time. A slideshow has no pages.
export const stacksPages = (p) => (p?.pages?.length || 0) > 0 && p.card?.layout !== "slideshow" && (p.pageStyle?.nav || "scroll") !== "single";

// Which side the page dots sit on ("" hides them). Automatic keeps them clear
// of lyrics shown on the left.
export function pageDotsSide(p) {
  const dots = p?.pageStyle?.dots || "auto";
  if (dots === "hidden") return "";
  if (dots === "left" || dots === "right") return dots;
  const lyrics = p?.audio?.lyrics;
  return lyrics?.enabled && lyrics.display === "left" ? "right" : "left";
}
