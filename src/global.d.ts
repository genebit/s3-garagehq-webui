export {};

declare global {
  /** package.json's version, injected by Vite. */
  const __APP_VERSION__: string;

  interface Window {
    __BASE_PATH?: string;
  }
}
