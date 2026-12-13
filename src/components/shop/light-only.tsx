"use client";

import { useEffect } from "react";

/** The shop is always light: drop the admin's dark class if someone navigates from the admin to the website. */
export function LightOnly() {
  useEffect(() => {
    const html = document.documentElement;
    html.classList.remove("dark");
    html.style.colorScheme = "light";
  }, []);
  return null;
}
