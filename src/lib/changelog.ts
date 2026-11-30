// Reads a "Keep a Changelog" file (https://keepachangelog.com/en/1.1.0/) into
// releases. Kept free of React so it can be unit tested. Anything that does
// not follow the format is skipped rather than failing.

export type ChangelogSection = {
  /** "Added", "Changed", "Fixed"… */
  title: string;
  items: string[];
};

export type ChangelogRelease = {
  version: string;
  /** "YYYY-MM-DD", when given. */
  date?: string;
  sections: ChangelogSection[];
};

type Version = [number, number, number];

/** "1.2.3" or "v1.2.3" → [1, 2, 3]; anything else → null. */
export const parseVersion = (value: string): Version | null => {
  const m = /^v?(\d+)\.(\d+)\.(\d+)(?:[-+][0-9A-Za-z.-]+)?$/.exec(value.trim());
  return m ? [Number(m[1]), Number(m[2]), Number(m[3])] : null;
};

/** Compares two versions: negative when a is older, 0 when equal (or either
 * is not a version), positive when a is newer. */
export const compareVersions = (a: string, b: string) => {
  const va = parseVersion(a);
  const vb = parseVersion(b);
  if (!va || !vb) return 0;
  return va[0] - vb[0] || va[1] - vb[1] || va[2] - vb[2];
};

// "## [1.2.0] - 2026-11-30", "## 1.2.0 - 2026-11-30", "## [1.2.0]"
const RELEASE = /^##\s+\[?([^\]\s]+)\]?(?:\s+-\s+(\d{4}-\d{2}-\d{2}))?\s*$/;
const SECTION = /^###\s+(.+?)\s*$/;
const ITEM = /^[-*]\s+(.*)$/;

/** Released versions in the changelog, newest first. "Unreleased" and
 * entries whose version can't be read are left out. */
export const parseChangelog = (markdown: string): ChangelogRelease[] => {
  const releases: ChangelogRelease[] = [];
  let release: ChangelogRelease | null = null;
  let section: ChangelogSection | null = null;
  let item: string[] | null = null;

  const endItem = () => {
    if (item && section) section.items.push(item.join(" "));
    item = null;
  };

  for (const raw of (markdown || "").split(/\r?\n/)) {
    const line = raw.trimEnd();
    let m: RegExpExecArray | null;

    if ((m = RELEASE.exec(line))) {
      endItem();
      section = null;
      release = parseVersion(m[1]) ? { version: m[1].replace(/^v/, ""), date: m[2], sections: [] } : null;
      if (release) releases.push(release);
    } else if (line.startsWith("## ")) {
      endItem();
      release = section = null; // some other second-level heading
    } else if ((m = SECTION.exec(line))) {
      endItem();
      section = release ? { title: m[1], items: [] } : null;
      if (section) release!.sections.push(section);
    } else if (section && (m = ITEM.exec(line))) {
      endItem();
      item = [m[1].trim()];
    } else if (item && /^\s+\S/.test(line)) {
      item.push(line.trim()); // a wrapped list item
    } else {
      endItem();
    }
  }
  endItem();

  return releases
    .map((r) => ({ ...r, sections: r.sections.filter((s) => s.items.length) }))
    .filter((r) => r.sections.length)
    .sort((a, b) => compareVersions(b.version, a.version));
};

/** The releases a user moving from `from` to `to` hasn't seen: newer than
 * `from` and no newer than `to`, newest first. Without a usable `from`, just
 * the `to` release. */
export const releasesSince = (
  releases: ChangelogRelease[],
  from: string | null,
  to: string
) => {
  if (!from || !parseVersion(from)) {
    return releases.filter((r) => compareVersions(r.version, to) === 0);
  }
  return releases.filter(
    (r) => compareVersions(r.version, from) > 0 && compareVersions(r.version, to) <= 0
  );
};
