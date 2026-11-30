// consts.ts

export const BASE_PATH =
  (import.meta.env.PROD ? window.__BASE_PATH : null) ||
  import.meta.env.VITE_BASE_PATH ||
  "";

/** The running version, from package.json at build time. */
export const APP_VERSION: string = __APP_VERSION__;
