"use client";

import { useEffect } from "react";
import { useStoreInfo } from "@/contexts/StoreInfoContext";

export default function Favicon() {
  const { storeInfo } = useStoreInfo();

  useEffect(() => {
    if (storeInfo?.favicon_url) {
      // Remove existing favicon links
      const existingLinks = document.querySelectorAll('link[rel="icon"], link[rel="shortcut icon"]');
      existingLinks.forEach((link) => link.remove());

      // Create and add new favicon link
      const link = document.createElement("link");
      link.rel = "icon";
      link.type = "image/x-icon";
      link.href = storeInfo.favicon_url;
      document.head.appendChild(link);

      // Also add shortcut icon for older browsers
      const shortcutLink = document.createElement("link");
      shortcutLink.rel = "shortcut icon";
      shortcutLink.type = "image/x-icon";
      shortcutLink.href = storeInfo.favicon_url;
      document.head.appendChild(shortcutLink);
    }
  }, [storeInfo?.favicon_url]);

  return null;
}




































