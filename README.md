# Garage Web UI

[![image](misc/img/login-dashboard.png)](misc/img/login-dashboard.png)

A simple admin web UI for [Garage](https://garagehq.deuxfleurs.fr/), a self-hosted, S3-compatible, distributed object storage service.

[ [Screenshots](misc/SCREENSHOTS.md) | [Install Garage](https://garagehq.deuxfleurs.fr/documentation/quick-start/) | [Garage Git](https://git.deuxfleurs.fr/Deuxfleurs/garage) ]

> **This is a fork** of [khairul169/garage-webui](https://github.com/khairul169/garage-webui) maintained at
> [genebit/s3-garagehq-webui](https://github.com/genebit/s3-garagehq-webui), extended with multi-user
> access control, Google sign-in, an audit log viewer, bulk object management with drag-and-drop
> uploads, and a redesigned UI. See [Contributors](#contributors) below.

## Features

**Core** (from upstream)

- Garage health status dashboard
- Cluster & layout management
- Create, update, or view bucket information
- Integrated objects/bucket browser
- Create & assign access keys

**Access control & security** _(added in this fork)_

- Multi-user accounts with **owner / admin / developer** roles, replacing the single shared login
- One-time **owner registration** screen on first launch (no users yet)
- **Developers** are scoped to only the buckets explicitly assigned to them (browse, upload,
  download, delete objects, view their own keys) — no cluster, key, or user management
- Optional **Google sign-in** (OpenID Connect), deny-by-default: a Google account can only sign in
  if an admin has already created a matching user, with a configurable hosted-domain allowlist
- Self-service **change password** for any signed-in user
- **Audit log viewer** (owner/admin only) recording human-readable footprint events — logins,
  failed logins, user management, object uploads/deletes/moves — each with IP, user agent, and actor

**Object management** _(added in this fork)_

- **Multi-select** files and folders in the object browser
- Bulk **delete**, **share**, and **move** — moving supports nested destination folders, created via
  a breadcrumb folder picker
- **Drag-and-drop upload**, including whole folders and nested folder trees (recreated in the bucket
  exactly as dropped), plus a folder picker button
- Background **upload queue** with a progress panel (per-file and overall progress, cancel, retry)
  so large uploads don't block the UI
- **Multi-gigabyte uploads** streamed to Garage as multipart uploads — no practical size limit, and
  nothing is buffered on the web UI's disk; failures always surface as an error with a retry option
- **Paginated** object browser (50 items per page) and bucket list (15 per page, grid or list view)
- **Search** the current folder by name (all pages, case-insensitive)
- **Right-click menu** on files and folders: preview, open, download, rename, share, move, delete
- **Rename** files and folders (never overwrites an existing name)
- **Preview and details pane** for images, video, audio, PDF and text, with size, type, dates and ETag
- **Shift-click** checkboxes to select a range of rows
- **Recycle bin**: deleted files and folders are kept for 30 days (configurable) and can be
  restored, with an **Undo** right after deleting; select several items to restore or delete them
  permanently at once
- **Danger Zone** in each bucket's menu for removing the bucket (owners and admins)
- **Download ZIP** of the selected files and folders, streamed as it is built
- **Drag files and folders onto a folder** (or a breadcrumb) to move them
- **List or grid view** in the object browser, remembered across folders and visits
- **Sortable tables**: click a column header to sort buckets, users, keys, nodes, permissions and
  files
- **What's new** dialog after an update, from the bundled [CHANGELOG.md](CHANGELOG.md)

**UI** _(redesigned in this fork)_

- A monochrome take on [Coolify](https://github.com/coollabsio/coolify)'s design language: a dotted
  canvas with a floating top bar and sidebar, grouped navigation with raised icon tiles, layered
  cards, compact 13px controls and tactile buttons
- **Light and dark mode**; the sidebar collapses to icons, and a bucket's sections (Overview,
  Permissions, Browse, Danger Zone) move into it
- Built on [shadcn/ui](https://ui.shadcn.com/) + Radix primitives with Geist type (previously DaisyUI)
- **Customizable sign-in page** and styles without rebuilding the image: mount a folder with a
  `branding.json`, `custom.css` or `custom.js` (see
  [Customizing the sign-in page and UI](#customizing-the-sign-in-page-and-ui))

## Screenshots

More in [misc/SCREENSHOTS.md](misc/SCREENSHOTS.md).

|     |     |
| --- | --- |
| [![Sign-in and dashboard](misc/img/login-dashboard.png)](misc/img/login-dashboard.png) <br> Sign-in and the cluster health dashboard, in light and dark mode | [![Buckets and files](misc/img/object-mgt.png)](misc/img/object-mgt.png) <br> Buckets, the file browser with bulk actions and the details pane, grid view and the upload panel |
| [![Recycle bin and Danger Zone](misc/img/recycle-bin.png)](misc/img/recycle-bin.png) <br> The recycle bin with bulk restore, and removing a bucket from its Danger Zone | [![Custom sign-in page](misc/img/branding.png)](misc/img/branding.png) <br> The default sign-in, and one branded with `branding.json` |
| [![Cluster and access keys](misc/img/clusters-keys.png)](misc/img/clusters-keys.png) <br> Cluster nodes and layout, and access key management | [![User management](misc/img/user-mgt.png)](misc/img/user-mgt.png) <br> Users and roles, and adding a user |
| [![Audit logs](misc/img/logs.png)](misc/img/logs.png) <br> Searchable, filterable audit log with expandable request details | |

## Installation

The Garage Web UI is available as a single executable binary and docker image. You can install it using the command line or with Docker Compose.

> **Note on this fork:** this section references `genebit/garage-webui`, the image published from
> this fork. The upstream `khairul169/garage-webui` image does not include this fork's features
> (access control, Google sign-in, audit logs, bulk object management, drag-and-drop uploads, or
> the redesigned UI). You can also build the image yourself from source — see
> [Development](#development) → [Running the fork locally with Docker](#running-the-fork-locally-with-docker).

### Docker CLI

```sh
$ docker run -p 3909:3909 -v ./garage.toml:/etc/garage.toml:ro --restart unless-stopped --name garage-webui genebit/garage-webui:latest
```

### Docker Compose

If you install Garage using Docker, you can install this web UI alongside Garage as follows:

```yml
services:
  garage:
    image: dxflrs/garage:v2.0.0
    container_name: garage
    volumes:
      - ./garage.toml:/etc/garage.toml
      - ./meta:/var/lib/garage/meta
      - ./data:/var/lib/garage/data
    restart: unless-stopped
    ports:
      - 3900:3900
      - 3901:3901
      - 3902:3902
      - 3903:3903

  webui:
    image: genebit/garage-webui:latest # or build from source, see Development
    container_name: garage-webui
    restart: unless-stopped
    volumes:
      - ./garage.toml:/etc/garage.toml:ro
      - webui-data:/data # required: user accounts, audit logs
    ports:
      - 3909:3909
    environment:
      API_BASE_URL: "http://garage:3903"
      S3_ENDPOINT_URL: "http://garage:3900"

volumes:
  webui-data:
```

The `webui-data` volume is required by this fork — it persists the user accounts store and audit
logs. See
[Environment Variables](#environment-variables) to customize its layout.

### Without Docker

Get the latest upstream binary from the [release page](https://github.com/khairul169/garage-webui/releases/latest), or build this fork's binary yourself (see [Development](#development)):

```sh
$ wget -O garage-webui https://github.com/khairul169/garage-webui/releases/download/1.1.0/garage-webui-v1.1.0-linux-amd64
$ chmod +x garage-webui
$ sudo cp garage-webui /usr/local/bin
```

Run the program with specified `garage.toml` config path.

```sh
$ CONFIG_PATH=./garage.toml garage-webui
```

If you want to run the program at startup, you may want to create a systemd service.

```sh
$ sudo nano /etc/systemd/system/garage-webui.service
```

```
[Unit]
Description=Garage Web UI
After=network.target

[Service]
Environment="PORT=3919"
Environment="CONFIG_PATH=/etc/garage.toml"
ExecStart=/usr/local/bin/garage-webui
Restart=always

[Install]
WantedBy=default.target
```

Then reload and start the garage-webui service.

```sh
$ sudo systemctl daemon-reload
$ sudo systemctl enable --now garage-webui
```

### Configuration

To simplify installation, the Garage Web UI uses values from the Garage configuration, such as `rpc_public_addr`, `admin.admin_token`, `s3_web.root_domain`, etc.

Example content of `garage.toml`:

```toml
metadata_dir = "/var/lib/garage/meta"
data_dir = "/var/lib/garage/data"
db_engine = "sqlite"
metadata_auto_snapshot_interval = "6h"

replication_factor = 3
compression_level = 2

rpc_bind_addr = "[::]:3901"
rpc_public_addr = "localhost:3901" # Required
rpc_secret = "YOUR_RPC_SECRET_HERE"

[s3_api]
s3_region = "garage"
api_bind_addr = "[::]:3900"
root_domain = ".s3.domain.com"

[s3_web] # Optional, if you want to expose bucket as web
bind_addr = "[::]:3902"
root_domain = ".web.domain.com"
index = "index.html"

[admin] # Required
api_bind_addr = "[::]:3903"
admin_token = "YOUR_ADMIN_TOKEN_HERE"
metrics_token = "YOUR_METRICS_TOKEN_HERE"
```

However, if it fails to load, you can set `API_BASE_URL` & `API_ADMIN_KEY` environment variables instead.

### Environment Variables

Configurable envs:

| Variable | Default | Description |
| --- | --- | --- |
| `CONFIG_PATH` | `/etc/garage.toml` | Path to the Garage `config.toml` file. |
| `BASE_PATH` | _(none)_ | Base path or prefix for the Web UI. |
| `API_BASE_URL` | _(from config)_ | Garage admin API endpoint URL. |
| `API_ADMIN_KEY` | _(from config)_ | Garage admin API key. |
| `S3_REGION` | `garage` | S3 region. |
| `S3_ENDPOINT_URL` | _(from config)_ | S3 endpoint URL. |
| `HOST` | `0.0.0.0` | Address the server listens on. |
| `PORT` | `3909` | Port the server listens on. |
| `AUTH_USER_PASS` | _(none)_ | Legacy single-user login, `username:bcrypt_hash`. Only used while no users are registered — see [Access Control](#access-control-users--roles). |
| `USERS_PATH` | `/data/users.json` | Where the multi-user account store is persisted. |
| `LOGS_PATH` | `/data/logs/app.log` | Where the audit log file is persisted. |
| `TMPDIR` | `/data/tmp` | General temp directory (the scratch image has no `/tmp`). Uploads are streamed and don't use it. |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | _(none)_ | Enables Google sign-in when both are set — see [Google sign-in](#google-sign-in-optional). |
| `GOOGLE_ALLOWED_DOMAINS` | `gbox.adnu.edu.ph,adnu.edu.ph` | Comma-separated hosted-domain allowlist for Google sign-in. |
| `TRASH_RETENTION` | `30` | How long deleted items stay in the recycle bin: a number of days, or a duration such as `72h`. |
| `TRASH_SWEEP_INTERVAL` | `1h` | How often expired recycle bin items are deleted permanently. |
| `UI_OVERRIDE_PATH` | `/data/ui` | Folder of UI customizations: `branding.json`, `custom.css`, `custom.js` and replacement files — see [Customizing the sign-in page and UI](#customizing-the-sign-in-page-and-ui). |

`USERS_PATH`, `LOGS_PATH`, and `TMPDIR` all default under `/data`, so make sure that directory is a
writable, persistent volume (see the `webui-data` volume in the Docker Compose example above).

### Authentication

Enable authentication by setting the `AUTH_USER_PASS` environment variable in the format `username:password_hash`, where `password_hash` is a bcrypt hash of the password.

Generate the username and password hash using the following command:

```bash
htpasswd -nbBC 10 "YOUR_USERNAME" "YOUR_PASSWORD"
```

> If command 'htpasswd' is not found, install `apache2-utils` using your package manager.

Then update your `docker-compose.yml`:

```yml
webui:
  ....
  environment:
    AUTH_USER_PASS: "username:$2y$10$DSTi9o..."
```

> This is a legacy, single-account fallback kept for compatibility with upstream deployments. It
> only takes effect while no users exist in the account store — see the next section for the
> recommended multi-user setup.

### Access Control (users & roles)

The Web UI supports multiple users with role-based access instead of a single
shared login. Users are stored in a JSON file on a mounted volume (default
`/data/users.json`, configurable via the `USERS_PATH` environment variable), so
make sure the `webui` service has a writable `/data` volume as shown above.

On first launch, when no users exist, the UI shows a one-time registration
screen to create the initial **owner** account. Afterwards, registration is
closed and users sign in normally.

Roles:

- **owner** — full access, including managing all users (owners included).
- **admin** — manage buckets, keys, cluster, and users (but cannot modify owner
  accounts).
- **developer** — can only browse, upload, download, delete, and move objects, and view
  info and their own keys for the buckets explicitly assigned to them. No cluster, bucket
  creation, key management, or user management.

Every signed-in user can change their own password from the sidebar (**Change password**),
except accounts authenticated via the legacy `AUTH_USER_PASS` fallback.

The legacy `AUTH_USER_PASS` variable still works as a single-owner fallback, but
only while the user store is empty. Once any user is registered, the user store
takes over.

#### Google sign-in (optional)

Users can also sign in with Google (OpenID Connect). Sign-in is **deny by
default**: a Google account can only sign in if an admin has already created a
user with that email address — no self-service provisioning. Password login
remains available as a break-glass method.

Configure it with these environment variables on the `webui` service:

- `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` — an OAuth 2.0 Client ID created in
  the Google Cloud console (APIs & Services → Credentials).
- `GOOGLE_ALLOWED_DOMAINS` — comma-separated hosted-domain allowlist
  (default `gbox.adnu.edu.ph,adnu.edu.ph`). Only verified emails in these
  domains are accepted; this is enforced server-side on the ID token.

In the Google console, add your app's origin(s) and register the redirect URI
`<origin>/api/v1/auth/google/callback` for each origin (e.g.
`http://localhost:3909/api/v1/auth/google/callback`). The callback URL is
derived from the incoming request (honoring `X-Forwarded-Proto`/`Host`), so a
single deployment works across localhost and a proxied production domain.

To let a Google user in: create a user in the **Users** page and set their
**Email** to their Google address (the password can be left blank for
Google-only accounts). Assign their role and, for developers, their buckets.

### Object management

Each bucket's page has **Overview** (aliases, quota, website access), **Permissions** (which keys can
use it) and **Browse** sections, in the sidebar on wide screens. Owners and admins also get a
**Danger Zone** section, in red, for removing the bucket; Garage only removes empty buckets, so it
says how many objects (recycle bin included) are left.

The **Browse** section supports selecting multiple files and folders (checkbox per row, or
select-all) to:

- **Delete** — files and folders (recursively) in one action; they go to the recycle bin
- **Share** — generate shareable URLs for every selected file at once
- **Move** — relocate the selection into another folder, including nested folders, via a
  breadcrumb-style folder picker; you can create new destination folders on the fly
- **Download ZIP** — one archive of the selection, folders included with their structure

Files and folders can also be **dragged and dropped** directly onto the Browse tab — dropping a
folder recreates its structure (including nested subfolders) in the bucket. A folder-picker button
is available as an alternative to dragging. Uploads run through a background queue shown in a
progress panel at the bottom-right of the screen, with per-file and overall progress, so you can
keep navigating the app while an upload is in flight.

Uploads are streamed straight through to Garage — files larger than 16 MiB are sent as S3 multipart
uploads, so there is no practical size limit (S3 caps a single object at 5 TiB) and the web UI keeps
memory use bounded without buffering files on disk. If an upload fails for any reason (network
drop, expired session, Garage unavailable or unresponsive), the panel marks the file with a short
reason and a **Retry** button, and an error notification is shown; a cancelled or failed upload is
aborted on the Garage side so no partial object is left behind. The browser asks for confirmation
before you leave the page while uploads are still running.

Folders with many objects are paginated 50 items per page; select-all applies to the current page.

Use the search box in the toolbar to find files by name anywhere in the current folder. Right-click
any row (or use its ⋯ button) for the full set of actions; right-clicking one of several selected
rows acts on the whole selection. Click a checkbox, then shift-click another to select every row in
between. Clicking a file opens it in the details pane — docked on the right on wide screens (collapse
it with the toolbar button), floating over the list on narrower ones (close it with Esc).

Switch between the **list** and **grid** layouts with the toggle in the toolbar; the grid shows
image thumbnails and has a **Sort** menu, the list sorts by clicking a column header (sorting applies
to the page shown). To move entries, drag them onto a folder or onto a folder in the breadcrumb;
dragging one of several selected entries moves all of them. Folders that can take the drop are
outlined while you drag. If some items can't be moved, the rest still are and the failures are
named.

**Download ZIP** (or **Download as ZIP** on a folder's menu) bundles the chosen files into one
archive named after the folder. The selection is checked first, so a file deleted in the meantime is
reported before anything downloads; the archive then streams as a normal browser download, so large
selections don't need memory or disk on the server. A ZIP holds at most 10,000 files.

### Recycle bin

Deleting files or folders moves them to the **Recycle Bin** (sidebar) instead of removing them, and
the notification offers **Undo**. The recycle bin page lists what was deleted in every bucket you can
browse — where it was, its size, who deleted it and when — and when it will be deleted for good.
From there you can **restore** an item to where it was (refused if something else is there now, so
nothing is overwritten), delete it permanently, or empty the bin. Select several items (checkboxes,
select all, or shift-click a range) to restore or permanently delete them at once; items that can't
be restored are named and the rest still are. The selection only covers rows shown, so a search or
bucket filter never acts on hidden items.

Items are deleted permanently after `TRASH_RETENTION` (30 days by default) by an hourly background
job. The bin is stored in each bucket under a hidden `.trash/` folder, which the browser and search
don't show; it still counts towards the bucket's size and object count until it is emptied.

### Logs (audit trail)

Owners and admins have access to a **Logs** page in the sidebar, showing a searchable,
filterable, paginated view of application audit events — logins and failed login attempts,
registrations, password changes, Google sign-in denials, user account changes, and object
uploads/deletes/moves. Each entry is collapsible to reveal footprint details (IP address, user
agent, acting user/role, and action-specific fields like the bucket/key involved).

Logs are persisted to `LOGS_PATH` (default `/data/logs/app.log`) on the `webui-data` volume, so
history survives restarts.

### Customizing the sign-in page and UI

The UI is built into the image, but you can change its look without rebuilding by mounting a folder
at `/data/ui` (or wherever `UI_OVERRIDE_PATH` points). Changes show on the next page load; no
restart is needed. Without the folder, everything looks as shipped.

```yml
services:
  webui:
    volumes:
      - webui-data:/data
      - ./branding:/data/ui:ro
```

What the folder can hold:

| File | Effect |
| --- | --- |
| `branding.json` | Configures the sign-in page (below). |
| `custom.css` | Added to every page, after the app's own styles. |
| `custom.js` | Added to every page, deferred. |
| Any built-in file, e.g. `favicon.ico`, `site.webmanifest` | Replaces it. `index.html` can't be replaced. |
| Anything else, e.g. `seal.png` | Served at its path (`/seal.png`), for use in `branding.json` or your CSS. |

Paths can't leave the folder and dotfiles are never served.

[![The default sign-in page and a branded one](misc/img/branding.png)](misc/img/branding.png)

**`branding.json`.** Every field is optional. Setting `title`, `organization`, `description` or
`logo` turns the sign-in page into a split layout with your brand panel on the left. Text is shown
as plain text. Invalid values are ignored and logged, and an unreadable file falls back to the
default look.

```json
{
  "title": "Build Server",
  "organization": "Ateneo de Naga University",
  "description": "Internal application hosting and deployment for university systems.",
  "logo": "seal.png",
  "panelColor": "#14205a",
  "panelImage": "seal-watermark.png",
  "panelNote": "Accounts are issued by the MIS office.",
  "panelNoteLogo": "mis.png",
  "signInTitle": "Sign in",
  "signInSubtitle": "Use your ADNU account to reach the build server.",
  "notice": "Self-registration is disabled. Contact the MIS office to have an account created for you.",
  "footer": "Ateneo de Naga University · Build Server",
  "accent": "#2b3a8c",
  "theme": "light"
}
```

| Field | Meaning |
| --- | --- |
| `title` | Brand panel heading and the browser tab title. |
| `organization` | Small uppercase line above the title. |
| `description` | Paragraph under the title. |
| `logo`, `panelImage`, `panelNoteLogo` | A file in the folder or an `https://` URL. `panelImage` is a faint image in the panel's corner. |
| `panelColor` | Panel background; its text turns light or dark to match. |
| `panelNote` | Line at the bottom of the panel. |
| `signInTitle`, `signInSubtitle` | Heading and line above the form. |
| `notice` | Text below the form, e.g. how to get an account. |
| `footer` | Small line at the very bottom. |
| `accent` | Color of the Sign In button. |
| `theme` | `"light"` or `"dark"` forces the sign-in page's theme. |

Colors are hex or `rgb()` / `hsl()` / `oklch()` values. **For `custom.css`**, the sign-in page has
stable hooks: `[data-login-page]` (with `data-login-layout="card"` or `"split"`),
`[data-login-brand-panel]`, `[data-login-logo]`, `[data-login-organization]`, `[data-login-title]`,
`[data-login-description]`, `[data-login-panel-note]`, `[data-login-form-panel]`, `[data-login-card]`,
`[data-login-form]`, `[data-login-heading]`, `[data-login-subtitle]`, `[data-login-notice]` and
`[data-login-footer]`; the app has `[data-app-shell]`, `[data-topbar]`, `[data-sidebar]` and
`[data-page-content]`. Other class names can change between versions.

### Running

Once your instance of Garage Web UI is started, you can open the web UI at http://your-ip:3909. You can place it behind a reverse proxy to secure it with SSL.

If you do, make sure the proxy allows large request bodies and streams them instead of buffering,
otherwise large uploads will be rejected (HTTP 413) or held in the proxy first. For nginx:

```nginx
location / {
    proxy_pass http://127.0.0.1:3909;
    client_max_body_size 0;        # no upload size limit
    proxy_request_buffering off;   # stream uploads straight to the web UI
    proxy_read_timeout 300s;
}
```

## Development

This project is bootstrapped using TypeScript & React for the UI, and Go for the backend.

### Prerequisites

- [Node.js](https://nodejs.org/) 22+ and [pnpm](https://pnpm.io/) (pinned automatically via
  corepack from the `packageManager` field in `package.json`)
- [Go](https://go.dev/) 1.23+
- [air](https://github.com/air-verse/air) for backend hot-reload during local (non-Docker) dev:
  `go install github.com/air-verse/air@latest`

### Setup

```sh
$ git clone https://github.com/genebit/s3-garagehq-webui.git
$ cd s3-garagehq-webui
$ pnpm install
```

The backend has no separate install step — its Go module dependencies resolve automatically when
you build or run it (`go build` / `air`).

### Running

Start both the client and server concurrently:

```sh
$ pnpm run dev # or npm run dev
```

Or start each instance separately:

```sh
$ pnpm run dev:client   # Vite dev server
$ cd backend && air     # Go backend with hot reload
```

The Vite dev server proxies `/api` requests to the Go backend — set `VITE_API_URL` in a `.env`
file if the backend isn't on the default `http://localhost:3909`.

### Running the fork locally with Docker

If you'd rather not install Go/Node locally, you can build and run this fork entirely through
Docker Compose, without touching the tracked `docker-compose.yml` (which points at the upstream
image):

1. Create a `garage.toml` at the repo root (gitignored) with a minimal single-node config — see
   [Configuration](#configuration). For local dev, `replication_factor = 1` is sufficient.
2. Create a `docker-compose.override.yml` (gitignored, automatically merged by `docker compose`)
   that builds the `webui` service from source instead of pulling the published image:

   ```yml
   services:
     webui:
       image: garage-webui:local
       build:
         context: .
         dockerfile: Dockerfile
   ```

3. Build and start the stack:

   ```sh
   $ docker compose build webui
   $ docker compose up -d
   ```

4. Open http://localhost:3909 — on first launch you'll see the owner registration screen. A fresh
   Garage cluster also needs a one-time layout assignment from the **Cluster** page before buckets
   work.

After changing source code, rebuild and restart just the `webui` service:

```sh
$ docker compose up -d --build webui
```

### Tests

```sh
$ pnpm test                 # unit tests (Vitest)
$ cd backend && go test ./... # backend unit tests, against an in-memory S3 fake
$ pnpm test:e2e             # end-to-end tests in Chromium and Firefox
```

The end-to-end tests ([e2e](https://e2e.com), on Playwright) drive a running web UI backed by a real
Garage. They expect an owner account `owner` / `e2e-password` (override with
`E2E_USER_OWNER_USERNAME` and `E2E_USER_OWNER_PASSWORD`) and a bucket with the alias `e2e`
(`E2E_BUCKET`) that has a key with read and write access; set `APP_URL` if the UI isn't on
`http://127.0.0.1:13909`. Install the browsers once with `pnpm exec e2e-web install chromium
firefox`. Each test works in its own folder and removes it afterwards. The branding tests also need
`E2E_UI_OVERRIDE_PATH` set to the server's `UI_OVERRIDE_PATH`, so they only run against a server on
the same machine; otherwise they are skipped.

### Releases

Record user-facing changes in [CHANGELOG.md](CHANGELOG.md) under `## [Unreleased]` as you go. To
release, rename that heading to the new version and date and set the same version in
`package.json`: users see that version's notes in the "What's new" dialog after updating.

## Troubleshooting

Make sure you are using the latest version of Garage. If the data cannot be loaded, please check whether your instance of Garage has the admin API enabled and the ports are accessible.

If large uploads fail with "File too large for the server", a reverse proxy in front of the web UI
is limiting the request size — see the proxy settings under [Running](#running). If Garage stops
responding mid-upload, the upload fails after about three minutes (a 60-second stall timeout, retried)
rather than hanging. When Garage is unreachable the web UI can't abort the multipart upload, so its
parts may remain until you clean them up (e.g. `garage bucket cleanup-incomplete-uploads`).

If you encounter any problems, please do not hesitate to submit an issue [here](https://github.com/genebit/s3-garagehq-webui/issues). You can describe the problem and attach the error logs (the in-app **Logs** page, or `LOGS_PATH` on disk, may also help).

## Contributors

- [khairul169](https://github.com/khairul169) — original author of [garage-webui](https://github.com/khairul169/garage-webui)
- **Gene T. Bitara** — access control & RBAC, Google sign-in, audit log viewer, bulk object
  management (multi-select, move, share), drag-and-drop uploads with background progress, the
  recycle bin, ZIP downloads, drag-to-move, sign-in branding, and the shadcn/ui and monochrome
  redesigns, in this fork ([genebit/s3-garagehq-webui](https://github.com/genebit/s3-garagehq-webui))
