// Private texts and media are requested only on loopback (development) or in the build made for the
// authenticated private host (VITE_PRIVATE_EDITION=1). The public GitHub Pages build never asks for them.
export const privateEdition = () =>
  import.meta.env.VITE_PRIVATE_EDITION === "1" || ["localhost","127.0.0.1","[::1]"].includes(location.hostname)

// Where the public countdown hands over on release day. Empty means there is no handoff.
export const privateUrl = (): string => import.meta.env.VITE_PRIVATE_URL ?? ""
