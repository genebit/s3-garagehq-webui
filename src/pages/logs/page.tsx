import Page from "@/context/page-context";
import { Card, CardContent } from "@/components/ui/card";
import Input from "@/components/ui/input";
import Button from "@/components/ui/button";
import Checkbox from "@/components/ui/checkbox";
import { cn, dayjs, readableBytes } from "@/lib/utils";
import { ChevronDown, ChevronLeft, ChevronRight, RefreshCw } from "lucide-react";
import { useState } from "react";
import { useLogs } from "./hooks";
import { LogEntry, LogLevel } from "./types";

const LIMIT = 100;

const levelFilters: { key: string; label: string }[] = [
  { key: "all", label: "All" },
  { key: "INFO", label: "Info" },
  { key: "WARN", label: "Warn" },
  { key: "ERROR", label: "Error" },
];

const levelStyles: Record<LogLevel, string> = {
  ERROR: "text-error",
  WARN: "text-warning",
  INFO: "text-fg-faint",
  DEBUG: "text-fg-faint/60",
};

const LogsPage = () => {
  const [search, setSearch] = useState("");
  const [level, setLevel] = useState("all");
  const [page, setPage] = useState(1);
  const [autoRefresh, setAutoRefresh] = useState(false);

  const { data, isFetching, refetch } = useLogs({
    search,
    level,
    page,
    limit: LIMIT,
    autoRefresh,
  });

  const totalPages = Math.max(1, Math.ceil((data?.total || 0) / LIMIT));

  const onFilter = (fn: () => void) => {
    fn();
    setPage(1);
  };

  return (
    <div className="container">
      <Page title="Logs" />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <Input
          placeholder="Search logs..."
          className="sm:max-w-xs"
          value={search}
          onChange={(e) => onFilter(() => setSearch(e.target.value))}
        />

        <div className="flex h-8 flex-row flex-wrap items-center gap-0.5 rounded-lg border border-chrome bg-panel p-0.5">
          {levelFilters.map((f) => {
            const count =
              f.key === "all"
                ? Object.values(data?.counts || {}).reduce((a, b) => a + b, 0)
                : data?.counts?.[f.key] || 0;
            return (
              <button
                key={f.key}
                type="button"
                onClick={() => onFilter(() => setLevel(f.key))}
                className={cn(
                  "inline-flex h-6 items-center gap-1.5 rounded-md px-2 text-xs font-medium transition-colors",
                  level === f.key
                    ? "bg-black/[0.06] text-fg dark:bg-white/[0.08]"
                    : "text-fg-faint hover:text-fg"
                )}
              >
                {f.label}
                <span
                  className={cn(
                    "tabular-nums text-[11px] text-fg-faint"
                  )}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex-1" />

        <Checkbox
          label={
            <span className="font-normal text-muted-foreground">
              Auto-refresh
            </span>
          }
          checked={autoRefresh}
          onCheckedChange={(c) => setAutoRefresh(c === true)}
        />

        <Button
          variant="outline"
          size="sm"
          onClick={() => refetch()}
          className="gap-2"
        >
          <RefreshCw
            size={15}
            className={isFetching ? "animate-spin" : undefined}
          />
          Refresh
        </Button>
      </div>

      <Card className="mt-5">
        <CardContent className="divide-y divide-divider overflow-hidden p-0">
          {(data?.entries || []).map((entry, idx) => (
            <LogRow key={idx} entry={entry} />
          ))}

          {!data?.entries?.length ? (
            <p className="py-16 text-center text-sm text-muted-foreground">
              No log entries.
            </p>
          ) : null}
        </CardContent>
      </Card>

      <div className="mt-3 flex items-center justify-between text-sm text-muted-foreground">
        <span>
          {data?.total || 0} entries
          {data?.size != null ? ` · ${readableBytes(data.size)}` : ""}
        </span>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="icon"
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
          >
            <ChevronLeft size={16} />
          </Button>
          <span>
            Page {page} / {totalPages}
          </span>
          <Button
            variant="outline"
            size="icon"
            disabled={page >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
          >
            <ChevronRight size={16} />
          </Button>
        </div>
      </div>
    </div>
  );
};

const contextLabels: Record<string, string> = {
  ip: "IP address",
  userAgent: "User agent",
  user: "User",
  role: "Role",
  event: "Event",
  email: "Email",
  target: "Target",
  targetRole: "Target role",
  attemptedUser: "Attempted user",
  method: "Method",
  path: "Path",
  status: "Status",
  durationMs: "Duration (ms)",
  bucket: "Bucket",
  key: "Key",
  items: "Items",
  destination: "Destination",
  moved: "Moved",
  count: "Count",
  size: "Size (bytes)",
};

const LogRow = ({ entry }: { entry: LogEntry }) => {
  const [open, setOpen] = useState(false);
  const contextEntries = entry.context ? Object.entries(entry.context) : [];
  const expandable = contextEntries.length > 0 || entry.message.length > 140;

  return (
    <div>
      <button
        type="button"
        onClick={() => expandable && setOpen((o) => !o)}
        className={cn(
          "flex w-full items-start gap-3 px-4 py-2.5 text-left text-13 transition-colors",
          expandable && "cursor-pointer hover:bg-row-hover"
        )}
      >
        <ChevronDown
          size={14}
          className={cn(
            "mt-1 shrink-0 text-fg-faint transition-transform",
            !expandable && "invisible",
            open && "rotate-180"
          )}
        />
        <span className="mt-0.5 inline-flex w-14 shrink-0 items-center gap-1.5 font-mono text-[11px] font-medium text-fg-dim">
          <span
            className={cn("status-dot", levelStyles[entry.level] || levelStyles.INFO)}
            aria-hidden
          />
          {entry.level}
        </span>
        <span className="mt-0.5 w-32 shrink-0 whitespace-nowrap font-mono text-[11px] text-fg-faint">
          {entry.timestamp
            ? dayjs(entry.timestamp).format("MMM D HH:mm:ss")
            : "—"}
        </span>
        <span
          className={cn(
            "min-w-0 flex-1 text-13 text-fg",
            open ? "whitespace-pre-wrap break-words" : "truncate"
          )}
        >
          {entry.message}
        </span>
      </button>

      {open && contextEntries.length ? (
        <dl className="grid grid-cols-[140px_1fr] gap-x-3 gap-y-1 border-t border-divider bg-log px-4 py-3 pl-11 text-xs">
          {contextEntries.map(([key, value]) => (
            <div key={key} className="contents">
              <dt className="text-fg-faint">
                {contextLabels[key] || key}
              </dt>
              <dd className="break-all font-mono text-fg-dim">{String(value)}</dd>
            </div>
          ))}
        </dl>
      ) : null}
    </div>
  );
};

export default LogsPage;
