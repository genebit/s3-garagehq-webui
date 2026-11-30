# Garage Web UI

[![Garage Web UI](https://raw.githubusercontent.com/genebit/s3-garagehq-webui/main/misc/img/login-dashboard.png)](https://github.com/genebit/s3-garagehq-webui)

An admin web UI for [Garage](https://garagehq.deuxfleurs.fr/), the self-hosted, S3-compatible,
distributed object storage service.

[ [Source and full documentation](https://github.com/genebit/s3-garagehq-webui) | [Screenshots](https://github.com/genebit/s3-garagehq-webui/blob/main/misc/SCREENSHOTS.md) | [Changelog](https://github.com/genebit/s3-garagehq-webui/blob/main/CHANGELOG.md) | [Install Garage](https://garagehq.deuxfleurs.fr/documentation/quick-start/) ]

> A fork of [khairul169/garage-webui](https://github.com/khairul169/garage-webui) with multi-user
> access control, Google sign-in, an audit log, a recycle bin, a full file manager and a redesigned
> UI. The upstream `khairul169/garage-webui` image has none of these.

## Features

- **Cluster:** health dashboard, nodes and layout management, buckets, quotas, website access and
  access keys.
- **Accounts:** owner, admin and developer roles (developers only see the buckets assigned to them),
  first-launch owner registration, optional Google sign-in, and an audit log of every sign-in and
  change.
- **File browser:** list or grid view, search, sortable columns, a preview pane (images, video,
  audio, PDF, text), rename, drag-and-drop uploads of whole folder trees with a background queue,
  multi-gigabyte streamed uploads, drag files onto folders to move them, and bulk share, move,
  delete and **Download ZIP**.
- **Recycle bin:** deleted files are kept for 30 days (configurable) and can be restored one by one
  or in bulk, with an Undo right after deleting.
- **Customizable:** brand the sign-in page and restyle the UI by mounting a folder, without
  rebuilding the image.
- **Design:** a compact monochrome interface in light and dark mode.

[![Files and buckets](https://raw.githubusercontent.com/genebit/s3-garagehq-webui/main/misc/img/object-mgt.png)](https://github.com/genebit/s3-garagehq-webui/blob/main/misc/SCREENSHOTS.md)

## Tags

| Tag | Image |
| --- | --- |
| `latest` | The latest build of the `main` branch |
| `1.2.0`, … | A release, from the version in `package.json` |
| `sha-<commit>` | A specific commit |

Images are built for `linux/amd64` and `linux/arm64`.

## Quick start

The web UI reads Garage's `garage.toml` for the admin API, the S3 endpoint and the admin token, so
mount it next to the container:

```sh
docker run -d --name garage-webui -p 3909:3909 \
  -v ./garage.toml:/etc/garage.toml:ro \
  -v garage-webui-data:/data \
  --restart unless-stopped \
  genebit/garage-webui:latest
```

Open `http://your-host:3909`. On first launch you create the **owner** account. A fresh Garage
cluster also needs its layout assigned once, from the **Cluster** page.

### Docker Compose, next to Garage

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
    image: genebit/garage-webui:latest
    container_name: garage-webui
    restart: unless-stopped
    volumes:
      - ./garage.toml:/etc/garage.toml:ro
      - webui-data:/data # user accounts, audit log, recycle bin settings
    ports:
      - 3909:3909
    environment:
      API_BASE_URL: "http://garage:3903"
      S3_ENDPOINT_URL: "http://garage:3900"

volumes:
  webui-data:
```

**Keep `/data` on a persistent volume.** It holds the user accounts and the audit log; without it
every restart starts over with no users.

Garage's `garage.toml` needs an admin API and a public RPC address, for example:

```toml
rpc_public_addr = "[garage-host]:3901"

[s3_api]
s3_region = "garage"
api_bind_addr = "[::]:3900"

[admin]
api_bind_addr = "[::]:3903"
admin_token = "YOUR_ADMIN_TOKEN"
```

If the config can't be read, set `API_BASE_URL` and `API_ADMIN_KEY` instead.

## Configuration

| Variable | Default | Description |
| --- | --- | --- |
| `CONFIG_PATH` | `/etc/garage.toml` | Path of Garage's config file. |
| `API_BASE_URL` | _(from config)_ | Garage admin API URL. |
| `API_ADMIN_KEY` | _(from config)_ | Garage admin token. |
| `S3_ENDPOINT_URL` | _(from config)_ | S3 endpoint URL. |
| `S3_REGION` | `garage` | S3 region. |
| `BASE_PATH` | _(none)_ | Serve the UI under a path prefix, e.g. `/garage`. |
| `HOST` / `PORT` | `0.0.0.0` / `3909` | Listen address and port. |
| `USERS_PATH` | `/data/users.json` | User account store. |
| `LOGS_PATH` | `/data/logs/app.log` | Audit log file. |
| `TRASH_RETENTION` | `30` | Days (or a duration like `72h`) deleted items stay in the recycle bin. |
| `TRASH_SWEEP_INTERVAL` | `1h` | How often expired items are deleted permanently. |
| `UI_OVERRIDE_PATH` | `/data/ui` | Folder of UI customizations (below). |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | _(none)_ | Enable Google sign-in. |
| `GOOGLE_ALLOWED_DOMAINS` | `gbox.adnu.edu.ph,adnu.edu.ph` | Hosted domains allowed to sign in with Google. |
| `AUTH_USER_PASS` | _(none)_ | Legacy single login, `username:bcrypt_hash`; used only while no users exist. |

Google sign-in is deny-by-default: a Google account can only sign in when a user with the same email
already exists. See [Google sign-in](https://github.com/genebit/s3-garagehq-webui#google-sign-in-optional).

## Customizing the sign-in page

Mount a folder at `/data/ui` to brand the sign-in page or restyle the UI. Changes show on the next
page load, with no rebuild or restart:

```yml
    volumes:
      - webui-data:/data
      - ./branding:/data/ui:ro
```

- `branding.json` turns the sign-in page into a split layout with your organization's panel, texts,
  logo and button color.
- `custom.css` and `custom.js` are added to every page.
- Any other file is served at its path, and replaces a built-in file of the same name, such as
  `favicon.ico`.

```json
{
  "title": "Storage Portal",
  "organization": "Northwind Institute",
  "description": "Object storage for research data, media and backups.",
  "logo": "crest.png",
  "panelColor": "#0f2a2e",
  "signInSubtitle": "Use your Northwind account to reach the storage portal.",
  "notice": "Self-registration is disabled. Ask IT Services to create an account for you.",
  "accent": "#1f5f5b",
  "theme": "light"
}
```

[![A branded sign-in page](https://raw.githubusercontent.com/genebit/s3-garagehq-webui/main/misc/img/branding.png)](https://github.com/genebit/s3-garagehq-webui#customizing-the-sign-in-page-and-ui)

Every field and style hook is listed in
[Customizing the sign-in page and UI](https://github.com/genebit/s3-garagehq-webui#customizing-the-sign-in-page-and-ui).

## Behind a reverse proxy

Allow large request bodies and stream them, or big uploads fail with HTTP 413. For nginx:

```nginx
location / {
    proxy_pass http://127.0.0.1:3909;
    client_max_body_size 0;
    proxy_request_buffering off;
    proxy_read_timeout 300s;
}
```

## More

- [Full documentation](https://github.com/genebit/s3-garagehq-webui#garage-web-ui): roles and access
  control, Google sign-in, the file browser, the recycle bin, the audit log and troubleshooting.
- [Changelog](https://github.com/genebit/s3-garagehq-webui/blob/main/CHANGELOG.md)
- [Issues](https://github.com/genebit/s3-garagehq-webui/issues)

Original project by [khairul169](https://github.com/khairul169/garage-webui); this fork is maintained
by Gene T. Bitara.
