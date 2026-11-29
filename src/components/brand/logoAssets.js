/**
 * Cadrage des logos officiels : chaque fichier est affiché à travers une fenêtre
 * carrée centrée sur le symbole, pour que le symbole soit au milieu avec des
 * marges égales (les fichiers d'origine laissent du vide inégal autour du dessin).
 * `crop` est exprimé en pixels du fichier source.
 */
export const LOGO_ASSETS = {
  vdcraft: {
    src: "/logos/vdcraft.png",
    width: 443,
    height: 454,
    crop: { x: 28, y: 31, size: 397 },
  },
  vizio: {
    src: "/logos/vizio.png",
    width: 1024,
    height: 1024,
    crop: { x: 41, y: 41, size: 942 },
  },
  crafta: {
    src: "/logos/crafta.png",
    width: 1024,
    height: 1024,
    crop: { x: 41, y: 41, size: 942 },
  },
};