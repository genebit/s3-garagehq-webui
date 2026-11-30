import { Fragment, ReactNode, useEffect, useState } from "react";
import changelogText from "../../../CHANGELOG.md?raw";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import Button from "@/components/ui/button";
import { APP_VERSION } from "@/lib/consts";
import { ChangelogRelease, compareVersions, parseChangelog, releasesSince } from "@/lib/changelog";
import { changelogDialog } from "@/stores/changelog-dialog";
import { dayjs } from "@/lib/utils";

const STORAGE_KEY = "garage-webui:last-seen-version";

const releases = parseChangelog(changelogText);

const readLastSeen = () => {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
};

const rememberVersion = () => {
  try {
    localStorage.setItem(STORAGE_KEY, APP_VERSION);
  } catch {
    // Private mode or storage disabled: the notes show again next time.
  }
};

/**
 * Shows the release notes of the versions released since this browser last
 * ran the app, once, after an update. The full changelog opens from the
 * sidebar (see `openChangelog`).
 */
const WhatsNew = () => {
  const changelog = changelogDialog.use();
  const [update, setUpdate] = useState<{ from: string | null; releases: ChangelogRelease[] } | null>(null);

  useEffect(() => {
    const lastSeen = readLastSeen();
    if (lastSeen && compareVersions(APP_VERSION, lastSeen) <= 0) return;
    const unseen = releasesSince(releases, lastSeen, APP_VERSION);
    if (unseen.length) {
      setUpdate({ from: lastSeen, releases: unseen });
    } else {
      rememberVersion(); // nothing to show for this version
    }
  }, []);

  const onOpenChange = (open: boolean) => {
    if (open) return;
    if (update) {
      rememberVersion();
      setUpdate(null);
    }
    changelogDialog.close();
  };

  const isUpdate = !!update && !changelog.isOpen;
  const shown = isUpdate ? update.releases : releases;

  return (
    <Dialog open={isUpdate || changelog.isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle>
            {isUpdate ? `What's new in version ${APP_VERSION}` : "What's new"}
          </DialogTitle>
          <DialogDescription>
            {isUpdate
              ? update.from && parseVersionLabel(update.from)
                ? `Garage Web UI was updated from version ${update.from}. Here's what changed.`
                : "Here's what's in this version of Garage Web UI."
              : `You're running version ${APP_VERSION}. These are the changes in each release.`}
          </DialogDescription>
        </DialogHeader>

        <div className="-mx-6 max-h-[60vh] space-y-6 overflow-y-auto px-6">
          {shown.length ? (
            shown.map((release) => <Release key={release.version} release={release} />)
          ) : (
            <p className="py-6 text-center text-sm text-muted-foreground">
              Release notes aren't available for this version.
            </p>
          )}
        </div>

        <DialogFooter>
          <Button onClick={() => onOpenChange(false)}>Got it</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

const parseVersionLabel = (v: string) => /^v?\d+\.\d+\.\d+/.test(v);

const Release = ({ release }: { release: ChangelogRelease }) => (
  <section aria-label={`Version ${release.version}`}>
    <h3 className="flex flex-wrap items-baseline gap-x-2 gap-y-1 text-sm font-semibold">
      Version {release.version}
      {release.date ? (
        <span className="text-xs font-normal text-muted-foreground">
          {dayjs(release.date).format("MMMM D, YYYY")}
        </span>
      ) : null}
      {release.version === APP_VERSION ? <Badge variant="secondary">Current</Badge> : null}
    </h3>
    {release.sections.map((section) => (
      <div key={section.title} className="mt-3">
        <h4 className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
          {section.title}
        </h4>
        <ul className="mt-1.5 list-disc space-y-1 pl-5 text-sm">
          {section.items.map((item, i) => (
            <li key={i}>{renderInline(item)}</li>
          ))}
        </ul>
      </div>
    ))}
  </section>
);

/** Renders the little Markdown a changelog item uses: **bold**, `code` and
 * [links](https://…). Everything else stays plain text. */
const renderInline = (text: string): ReactNode[] =>
  text.split(/(\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\([^)\s]+\))/g).map((part, i) => {
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return <strong key={i}>{part.slice(2, -2)}</strong>;
    }
    if (part.startsWith("`") && part.endsWith("`") && part.length > 2) {
      return (
        <code key={i} className="rounded bg-muted px-1 py-0.5 font-mono text-xs">
          {part.slice(1, -1)}
        </code>
      );
    }
    const link = /^\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)$/.exec(part);
    if (link) {
      return (
        <a key={i} href={link[2]} target="_blank" rel="noreferrer" className="underline underline-offset-2">
          {link[1]}
        </a>
      );
    }
    return <Fragment key={i}>{part}</Fragment>;
  });

export default WhatsNew;
