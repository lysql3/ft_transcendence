const identiconUrl =
  "https://api.dicebear.com/10.x/identicon/svg?backgroundColor=101216&rowColor=ff2e88,00e5ff,ffe600,7cff00,ff6a00,b400ff&seed=";

export function getIdenticonUrl(username?: string | null, userId?: string) {
  const seed = encodeURIComponent(username || userId || "Player");
  return identiconUrl + seed;
}
