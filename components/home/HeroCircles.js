"use client";

import { useEffect, useRef } from "react";

export default function HeroCircles() {
  const container = useRef(null);

  useEffect(() => {
    const node = container.current;
    const elements = [...node.children];
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const circles = [
      { x: 0.2, y: 0.28, vx: 75, vy: 56 },
      { x: 0.55, y: 0.65, vx: -66, vy: 72 },
      { x: 0.82, y: 0.3, vx: -80, vy: -48 },
    ];
    let width = 0, height = 0, radius = 0, frame = 0, previous = 0;

    function draw() {
      circles.forEach((circle, i) => {
        const element = elements[i];
        element.style.width = `${radius * 2}px`;
        element.style.height = `${radius * 2}px`;
        element.style.transform = `translate(${circle.x - radius}px, ${circle.y - radius}px)`;
      });
    }
    function resize() {
      const oldWidth = width, oldHeight = height;
      width = node.clientWidth; height = node.clientHeight;
      radius = Math.min(157.5, width / 6, height / 3.34);
      circles.forEach((circle) => {
        circle.x = Math.max(radius, Math.min(width - radius, circle.x * (oldWidth ? width / oldWidth : width)));
        circle.y = Math.max(radius, Math.min(height - radius, circle.y * (oldHeight ? height / oldHeight : height)));
      });
      draw();
    }
    function tick(time) {
      const dt = previous ? Math.min((time - previous) / 1000, 0.05) : 0;
      previous = time;
      circles.forEach((circle) => {
        circle.x += circle.vx * dt; circle.y += circle.vy * dt;
        if (circle.x < radius || circle.x > width - radius) {
          circle.x = Math.max(radius, Math.min(width - radius, circle.x)); circle.vx *= -1;
        }
        if (circle.y < radius || circle.y > height - radius) {
          circle.y = Math.max(radius, Math.min(height - radius, circle.y)); circle.vy *= -1;
        }
      });
      for (let i = 0; i < circles.length; i++) for (let j = i + 1; j < circles.length; j++) {
        const a = circles[i], b = circles[j];
        const dx = b.x - a.x, dy = b.y - a.y;
        const distance = Math.hypot(dx, dy) || 0.001;
        if (distance >= radius * 2) continue;
        const nx = dx / distance || 1, ny = dy / distance;
        const overlap = (radius * 2 - distance) / 2;
        a.x -= nx * overlap; a.y -= ny * overlap;
        b.x += nx * overlap; b.y += ny * overlap;
        const relative = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
        if (relative < 0) {
          a.vx += relative * nx; a.vy += relative * ny;
          b.vx -= relative * nx; b.vy -= relative * ny;
        }
      }
      // Collision separation can push a circle against a wall.
      circles.forEach((circle) => {
        circle.x = Math.max(radius, Math.min(width - radius, circle.x));
        circle.y = Math.max(radius, Math.min(height - radius, circle.y));
      });
      draw(); frame = requestAnimationFrame(tick);
    }
    function updateMotion() {
      cancelAnimationFrame(frame); previous = 0;
      if (!motion.matches) frame = requestAnimationFrame(tick);
    }
    const observer = new ResizeObserver(resize);
    observer.observe(node); resize(); updateMotion();
    motion.addEventListener("change", updateMotion);
    return () => { observer.disconnect(); cancelAnimationFrame(frame); motion.removeEventListener("change", updateMotion); };
  }, []);

  return <div className="home-hero-orbit" ref={container} aria-hidden="true"><span /><span /><span /></div>;
}

