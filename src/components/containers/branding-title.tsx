import { useEffect } from "react";
import { useBranding } from "@/hooks/useBranding";

/** Uses branding.json's title for the browser tab. */
const BrandingTitle = () => {
  const title = useBranding()?.title;

  useEffect(() => {
    if (title) document.title = title;
  }, [title]);

  return null;
};

export default BrandingTitle;
