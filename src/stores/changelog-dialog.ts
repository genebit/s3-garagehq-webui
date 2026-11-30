import { createDisclosure } from "@/lib/disclosure";

/** The "What's new" dialog showing the full changelog. */
export const changelogDialog = createDisclosure();

/** Opens the full changelog. */
export const openChangelog = () => changelogDialog.open();
