# Garage Web UI Screenshots

Captured from a demo instance with Playwright. Every page works in light and dark mode.

### Sign-in & Dashboard

The sign-in page and the dashboard: cluster health, storage per bucket, users per role, and the
latest buckets and users. The sidebar groups storage and administration pages, and collapses to
icons.

[![image](img/login-dashboard.png)](img/login-dashboard.png)

### Buckets & File Browser

The bucket list, and a bucket's file browser. In the list view, two files are selected for the bulk
actions (Download ZIP, Move, Share, Delete) and a photo is open in the details pane. In the grid view,
the upload panel shows a finished upload. The bucket's sections, including its red Danger Zone,
sit in the sidebar.

[![image](img/object-mgt.png)](img/object-mgt.png)

### Recycle Bin & Danger Zone

Deleted files and folders wait in the recycle bin for 30 days. Select several to restore them or
delete them permanently. Removing a bucket lives in its Danger Zone, which says what is left in it.

[![image](img/recycle-bin.png)](img/recycle-bin.png)

### Custom Sign-in Page

The default sign-in page, and the same page branded by mounting a folder with a `branding.json`
(organization panel, texts, logo and accent color), without rebuilding the image. See
[Customizing the sign-in page and UI](../README.md#customizing-the-sign-in-page-and-ui).

[![image](img/branding.png)](img/branding.png)

### Cluster & Access Keys

Node details, layout and status for the Garage cluster, and access key management with sortable
columns.

[![image](img/clusters-keys.png)](img/clusters-keys.png)

### User Management

Owner, admin and developer roles, per-developer bucket assignment, and adding a user.

[![image](img/user-mgt.png)](img/user-mgt.png)

### Audit Logs

A searchable, level-filtered audit trail of sign-ins, user management and object actions, with
expandable rows showing the IP address, user agent and other request details.

[![image](img/logs.png)](img/logs.png)
