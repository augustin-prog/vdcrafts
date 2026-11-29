import { cn } from "@/lib/utils";

/**
 * Affiche un logo dans un cadre carré, recadré sur son symbole (voir logoAssets).
 * Le fichier d'origine n'est pas modifié : seule la fenêtre d'affichage l'est,
 * donc le symbole reste centré et à la même échelle partout.
 */
export default function LogoImage({ asset, size = 32, className, alt = "" }) {
  const { src, width, height, crop } = asset;
  return (
    <span
      className={cn("relative block shrink-0 select-none overflow-hidden", className)}
      style={{ width: size, height: size }}
    >
      <img
        src={src}
        alt={alt}
        aria-hidden={alt ? undefined : true}
        draggable={false}
        style={{
          position: "absolute",
          left: `${(-crop.x / crop.size) * 100}%`,
          top: `${(-crop.y / crop.size) * 100}%`,
          width: `${(width / crop.size) * 100}%`,
          height: `${(height / crop.size) * 100}%`,
          maxWidth: "none",
        }}
      />
    </span>
  );
}