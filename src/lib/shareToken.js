/**
 * Jeton de partage : 144 bits tirés du générateur cryptographique du navigateur,
 * rendus en hexadécimal (36 caractères).
 *
 * Aucun repli prévisible : sans crypto.getRandomValues on lève une erreur et le
 * partage est refusé, plutôt que de produire un jeton déductible d'un horodatage.
 */
export function createShareToken() {
  const cryptoObj = globalThis.crypto;
  if (!cryptoObj?.getRandomValues) {
    throw new Error("Génération de jeton indisponible dans ce navigateur");
  }
  const bytes = new Uint8Array(18);
  cryptoObj.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}