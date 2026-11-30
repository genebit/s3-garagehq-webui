# Changelog

All notable changes to this project are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).
The web UI shows the entries for new versions in a "What's new" dialog after an
update, so write them for the people using it.

## [Unreleased]

### Added

- Customize the look without rebuilding the image: mount a folder at
  `/data/ui` with a `branding.json` (your organization's panel, texts, logo
  and accent on the sign-in page), `custom.css`, `custom.js`, or files that
  replace built-in ones such as the favicon.
- Select several items in the Recycle Bin (checkboxes, select all, shift-click)
  to restore them or delete them permanently at once; items that can't be
  restored are named and the rest still are.

### Changed

- A new monochrome look, modelled on Coolify's design language: a dotted
  canvas with floating top bar and sidebar panels, grouped navigation with
  raised icon tiles, layered cards, compact 13px controls and tactile buttons,
  in light and dark mode.
- A bucket's Overview, Permissions and Browse sections move into the sidebar,
  and removing a bucket moves from the top bar's menu to a red Danger Zone
  section there.
- The sidebar can collapse to icons; the account menu, theme and "What's new"
  sit at its foot.
- The list and grid switch shows the view you can change to.
- Statuses (cluster health, node state, log levels) are a colored dot and plain
  text.

## [1.2.0] - 2026-11-30

### Added

- A **Recycle Bin** page: deleted files and folders are kept for 30 days and
  can be restored to where they were, deleted permanently, or emptied. The
  retention can be changed with `TRASH_RETENTION`.
- An **Undo** button on the notification after deleting files.
- **Download ZIP** for selected files and folders, and **Download as ZIP** in
  the folder and selection menus.
- Drag files and folders onto a folder or a breadcrumb to **move** them. Dragging
  a selected item moves the whole selection.
- **Grid view** for the file browser, next to the list view. The choice is
  remembered.
- **Sort** tables by clicking a column header: buckets, users, keys, cluster
  nodes, bucket permissions and the file browser.
- This "What's new" dialog after an update, also available from the sidebar.

### Changed

- Deleting files moves them to the recycle bin instead of deleting them right
  away.
- Moving several items no longer stops at the first one that fails; the others
  are moved and the failures are listed.
- Image thumbnails are sharper.

### Fixed

- PDF previews no longer show the browser's PDF toolbar inside the details pane.

## [1.1.0] - 2026-09-27

### Added

- User accounts with owner, admin and developer roles, first-launch owner
  registration, and sign-in with Google.
- An audit log viewer for owners and admins.
- Search in the current folder, rename, right-click menus, shift-click range
  selection and a preview and details pane in the file browser.
- Bulk delete, share and move, drag-and-drop uploads of files and folder trees,
  and a background upload queue.
- A dashboard with cluster health, bucket and user summaries.
- Grid and list layouts for the bucket list.

### Changed

- A redesigned interface with light and dark themes.
- Large uploads stream to Garage instead of being buffered.
