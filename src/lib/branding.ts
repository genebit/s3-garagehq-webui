// Sign-in page customization from branding.json (served by GET /branding).
// Pure helpers, kept free of React so they can be unit tested.
import { BASE_PATH } from "./consts";

export type Branding = Partial<{
  title: string;
  organization: string;
  description: string;
  logo: string;
  panelImage: string;
  panelNoteLogo: string;
  panelColor: string;
  panelNote: string;
  signInTitle: string;
  signInSubtitle: string;
  notice: string;
  footer: string;
  accent: string;
  theme: "light" | "dark";
}>;

/** Whether the sign-in page shows the brand panel (split layout). */
export const hasBrandPanel = (b?: Branding | null) =>
  !!(b && (b.title || b.organization || b.description || b.logo));

/** An image from branding.json: folder files ("/seal.png") get the base
 * path; https URLs are used as they are. */
export const assetUrl = (src?: string, basePath = BASE_PATH) =>
  !src ? undefined : src.startsWith("/") ? basePath + src : src;

/** Relative luminance of a #rgb / #rrggbb color, or null for anything else. */
export const luminance = (color: string): number | null => {
  const m = /^#([0-9a-f]{3}|[0-9a-f]{6})([0-9a-f]{2})?$/i.exec(color.trim());
  if (!m) return null;
  const hex = m[1].length === 3 ? m[1].replace(/./g, (c) => c + c) : m[1];
  const [r, g, b] = [0, 2, 4].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

/** Text color that reads on `background`: white unless the color is light.
 * Colors whose lightness can't be read (rgb(), oklch()) get white. */
export const readableOn = (background: string) => {
  const l = luminance(background);
  return l !== null && l > 0.45 ? "#0a0a0a" : "#ffffff";
};

/** CSS variables that recolor primary buttons (and checked controls) with
 * `accent`, keeping the raised look: lighter top, darker edge. */
export const accentVars = (accent: string): Record<string, string> => ({
  "--ui-accent-top": `color-mix(in srgb, ${accent} 88%, white)`,
  "--ui-accent-bottom": accent,
  "--ui-accent-border": `color-mix(in srgb, ${accent} 85%, black)`,
  "--ui-accent-edge": `color-mix(in srgb, ${accent} 60%, black)`,
  "--ui-accent-fg": readableOn(accent),
  "--ui-focus": `color-mix(in srgb, ${accent} 70%, transparent)`,
});
