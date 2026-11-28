export const FUNFLAZE_GAMES = [
  { name: "Book Cricket", slug: "book-cricket", image: "/images/games/book-cricket-cut.png", tilt: -5, scale: 1.1, z: 1, w: "29%" },
  { name: "FUSS", slug: "fuss", image: "/images/games/fuss-cut.png", tilt: -2.5, scale: 1.06, z: 2, w: "25%" },
  { name: "Magno Rush", slug: "magno-rush", image: "/images/games/magno-rush-cut.png", tilt: 0, scale: 1.04, z: 3, w: "25%" },
  { name: "Mathzo Attack", slug: "mathzo-attack", image: "/images/games/mathzo-attack-cut.png", tilt: 2.5, scale: 1, z: 5, w: "25%" },
  { name: "Choco Doodle", slug: "choco-doodle", image: "/images/games/choco-doodle-cut.png", tilt: 5, scale: 1.04, z: 4, w: "25%" },
] as const;

export type FunFlazeGame = (typeof FUNFLAZE_GAMES)[number];

export function gameImageFor(product: string) {
  const key = product.trim().toLowerCase();
  return FUNFLAZE_GAMES.find((g) => g.name.toLowerCase() === key || g.slug === key)?.image ?? null;
}

export const GAME_THUMBS: Record<string, string> = {
  "Book Cricket": "/images/games/thumbs/book-cricket.png",
  FUSS: "/images/games/thumbs/fuss.png",
  "Magno Rush": "/images/games/thumbs/magno-rush.png",
  "Mathzo Attack": "/images/games/thumbs/mathzo-attack.png",
  "Build the Earth": "/images/games/thumbs/build-the-earth.png",
  "Circle Shot": "/images/games/thumbs/circle-shot.png",
};

export function gameThumbFor(product: string) {
  return GAME_THUMBS[product] ?? gameImageFor(product);
}