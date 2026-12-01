"use client";

import { useEffect } from "react";

// Keep the server-rendered page readable if JavaScript or IntersectionObserver is unavailable.
export default function ScrollReveal() {
  useEffect(() => {
    if (!("IntersectionObserver" in window) || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const items = document.querySelectorAll(".home-section > .site-wrap > *");
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        entry.target.classList.toggle("home-reveal-visible", entry.isIntersecting);
      }
    }, { rootMargin: "-8% 0px -8% 0px", threshold: 0 });
    items.forEach((item) => { item.classList.add("home-reveal"); observer.observe(item); });
    return () => {
      observer.disconnect();
      items.forEach((item) => item.classList.remove("home-reveal", "home-reveal-visible"));
    };
  }, []);
  return null;
}
