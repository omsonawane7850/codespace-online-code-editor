import { useEffect, useState } from "react";

// Breakpoints match Tailwind: md = 768px, lg = 1024px, xl = 1280px
const QUERIES = {
  desktop: "(min-width: 1280px)",
  laptop: "(min-width: 1024px)",
  tablet: "(min-width: 768px)",
};

function getViewport() {
  if (window.matchMedia(QUERIES.desktop).matches) return "desktop";
  if (window.matchMedia(QUERIES.laptop).matches) return "laptop";
  if (window.matchMedia(QUERIES.tablet).matches) return "tablet";

  return "mobile";
}

// Returns "desktop" | "laptop" | "tablet" | "mobile"
export function useViewport() {
  const [viewport, setViewport] = useState(getViewport);

  useEffect(() => {
    const lists = Object.values(QUERIES).map((query) =>
      window.matchMedia(query),
    );

    const update = () => setViewport(getViewport());

    lists.forEach((list) => list.addEventListener("change", update));

    return () => {
      lists.forEach((list) => list.removeEventListener("change", update));
    };
  }, []);

  return viewport;
}
