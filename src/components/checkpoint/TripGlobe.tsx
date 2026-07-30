import { useEffect, useRef, useState } from "react";
import { cityCoords, type LatLng } from "../../data/cityCoords";
import { distanceKm, greatCircle, project, rotationFor, shortestAngle } from "../../lib/globe";
import { REDUCED } from "./deskSignals";

/**
 * The trip, on a globe.
 *
 * This is the one view where a globe is the right answer rather than a
 * decoration: a long-haul route reads as going over the top of the world, and
 * a flat map actively lies about that. Within a single city it would be the
 * wrong instrument entirely, which is why clicking a dot hands off to the
 * day-by-day list instead of zooming in.
 *
 * Coastlines are Natural Earth 110m, decoded and simplified offline by
 * `scripts/build-coastline.mjs` into 84 rings and 21 KB, and loaded on demand
 * so a visitor who never opens a trip never pays for it. Without land the
 * sphere was just a wire grid and nobody could tell which way up it was.
 */

export type GlobeStop = {
  city: string;
  /** Nights in this city; sizes the dot. Origin has none. */
  nights?: number;
  origin?: boolean;
};

export function TripGlobe({
  stops,
  activeCity,
  onPickCity,
  height = 300,
}: {
  stops: GlobeStop[];
  activeCity?: string | null;
  onPickCity?: (city: string) => void;
  height?: number;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const [hover, setHover] = useState<string | null>(null);
  const [land, setLand] = useState<number[][] | null>(null);
  const zoom = useRef(1);
  const [zoomLabel, setZoomLabel] = useState(1);

  // Loaded on demand: the outline is only worth its bytes once a globe exists.
  useEffect(() => {
    let off = false;
    import("../../data/coastline.json")
      .then((m) => {
        if (!off) setLand((m.default ?? m) as unknown as number[][]);
      })
      .catch(() => {});
    return () => {
      off = true;
    };
  }, []);

  // Rotation lives in a ref, not state: it changes every animation frame and
  // re-rendering React sixty times a second to spin a canvas would be absurd.
  const rot = useRef({ lng: 0, lat: 0 });
  const target = useRef<{ lng: number; lat: number } | null>(null);
  const drag = useRef<{ x: number; y: number; lng: number; lat: number } | null>(null);
  const spinning = useRef(true);
  const hitBoxes = useRef<{ city: string; x: number; y: number }[]>([]);

  const placed = stops
    .map((s) => ({ ...s, at: cityCoords(s.city) }))
    .filter((s): s is GlobeStop & { at: LatLng } => !!s.at);

  // Open facing the first destination rather than the middle of the Atlantic.
  const bootedTo = useRef<string | null>(null);
  useEffect(() => {
    const first = placed.find((p) => !p.origin) ?? placed[0];
    if (!first || bootedTo.current === first.city) return;
    bootedTo.current = first.city;
    const r = rotationFor(first.at);
    rot.current = { lng: r.rotLng, lat: r.rotLat };
  }, [placed.map((p) => p.city).join("|")]);

  // Spin to a city when the reader picks one, instead of making them drag.
  useEffect(() => {
    if (!activeCity) return;
    const at = cityCoords(activeCity);
    if (!at) return;
    const r = rotationFor(at);
    target.current = { lng: r.rotLng, lat: r.rotLat };
    spinning.current = false;
  }, [activeCity]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const wrap = wrapRef.current;
    if (!canvas || !wrap) return;
    let raf = 0;
    let alive = true;

    const draw = () => {
      if (!alive) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = wrap.clientWidth;
      const h = height;
      if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
        canvas.width = w * dpr;
        canvas.height = h * dpr;
        canvas.style.width = `${w}px`;
        canvas.style.height = `${h}px`;
      }
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, w, h);
      ctx.clip();

      const cx = w / 2;
      const cy = h / 2;
      const r = (Math.min(w, h) / 2 - 26) * zoom.current;

      // Ease toward a requested city, then hand back to the idle spin.
      if (target.current) {
        const dl = shortestAngle(rot.current.lng, target.current.lng);
        const dt = target.current.lat - rot.current.lat;
        if (Math.abs(dl) < 0.4 && Math.abs(dt) < 0.4) {
          target.current = null;
        } else {
          rot.current.lng += dl * 0.12;
          rot.current.lat += dt * 0.12;
        }
      } else if (spinning.current && !drag.current && !REDUCED) {
        rot.current.lng -= 0.12;
      }
      if (rot.current.lng > 180) rot.current.lng -= 360;
      if (rot.current.lng < -180) rot.current.lng += 360;

      const { lng: rl, lat: rt } = rot.current;

      // The sphere.
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(120,140,170,.05)";
      ctx.fill();
      ctx.strokeStyle = "rgba(150,170,200,.18)";
      ctx.lineWidth = 1;
      ctx.stroke();

      // Graticule. Meridians and parallels, clipped to the near hemisphere so
      // the far side reads as behind rather than through.
      ctx.strokeStyle = "rgba(150,170,200,.10)";
      for (let lngLine = -180; lngLine < 180; lngLine += 30) {
        ctx.beginPath();
        let pen = false;
        for (let lat = -90; lat <= 90; lat += 3) {
          const p = project({ lat, lng: lngLine }, cx, cy, r, rl, rt);
          if (!p.visible) { pen = false; continue; }
          if (!pen) { ctx.moveTo(p.x, p.y); pen = true; } else ctx.lineTo(p.x, p.y);
        }
        ctx.stroke();
      }
      for (let latLine = -60; latLine <= 60; latLine += 30) {
        ctx.beginPath();
        let pen = false;
        for (let lng = -180; lng <= 180; lng += 3) {
          const p = project({ lat: latLine, lng }, cx, cy, r, rl, rt);
          if (!p.visible) { pen = false; continue; }
          if (!pen) { ctx.moveTo(p.x, p.y); pen = true; } else ctx.lineTo(p.x, p.y);
        }
        ctx.stroke();
      }
      // The equator, slightly stronger, so the tilt is readable.
      ctx.strokeStyle = "rgba(150,170,200,.2)";
      ctx.beginPath();
      {
        let pen = false;
        for (let lng = -180; lng <= 180; lng += 2) {
          const p = project({ lat: 0, lng }, cx, cy, r, rl, rt);
          if (!p.visible) { pen = false; continue; }
          if (!pen) { ctx.moveTo(p.x, p.y); pen = true; } else ctx.lineTo(p.x, p.y);
        }
      }
      ctx.stroke();

      // Land. Filled faintly and outlined, so it reads as a planet without
      // competing with the route, which is the thing being communicated.
      if (land) {
        ctx.lineWidth = 1;
        ctx.fillStyle = "rgba(150,170,200,.09)";
        ctx.strokeStyle = "rgba(170,190,215,.28)";
        for (const ring of land) {
          const pts: { x: number; y: number; visible: boolean; cut: boolean }[] = [];
          let anyVisible = false;
          let allVisible = true;
          let wraps = false;
          for (let i = 0; i < ring.length; i += 2) {
            const p = project({ lng: ring[i], lat: ring[i + 1] }, cx, cy, r, rl, rt);
            // Russia and Antarctica run past the antimeridian, so consecutive
            // points can jump from +179 to -179. Joining those draws a straight
            // edge clean across the planet, which is where the bright wedge
            // over the Pacific came from. Cut the path there instead.
            const cut = i > 0 && Math.abs(ring[i] - ring[i - 2]) > 180;
            if (cut) wraps = true;
            pts.push({ ...p, cut });
            if (p.visible) anyVisible = true;
            else allVisible = false;
          }
          if (!anyVisible) continue;

          if (allVisible && !wraps) {
            ctx.beginPath();
            ctx.moveTo(pts[0].x, pts[0].y);
            for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            continue;
          }

          // Half a continent is over the horizon. Filling it would close the
          // path straight across the gap where the coast leaves and re-enters
          // view, which painted a bright wedge across the Pacific. A landmass
          // we can only partly see gets its visible coast drawn and no fill.
          ctx.beginPath();
          let pen = false;
          for (const p of pts) {
            if (!p.visible || p.cut) { pen = false; if (!p.visible) continue; }
            if (!pen) { ctx.moveTo(p.x, p.y); pen = true; } else ctx.lineTo(p.x, p.y);
          }
          ctx.stroke();
        }
      }

      // Legs, in travel order. Drawn point by point because half an arc can be
      // behind the planet.
      for (let i = 0; i < placed.length - 1; i++) {
        const arc = greatCircle(placed[i].at, placed[i + 1].at, 96);
        ctx.strokeStyle = "rgba(224,168,110,.85)";
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        let pen = false;
        for (const q of arc) {
          const p = project(q, cx, cy, r, rl, rt);
          if (!p.visible) { pen = false; continue; }
          if (!pen) { ctx.moveTo(p.x, p.y); pen = true; } else ctx.lineTo(p.x, p.y);
        }
        ctx.stroke();
      }

      // Dots and labels, near ones last so they sit on top.
      hitBoxes.current = [];
      const order = placed
        .map((s) => ({ s, p: project(s.at, cx, cy, r, rl, rt) }))
        .sort((a, b) => a.p.z - b.p.z);

      for (const { s, p } of order) {
        if (!p.visible) continue;
        const isActive = activeCity && s.city.toLowerCase() === activeCity.toLowerCase();
        const isHover = hover && s.city.toLowerCase() === hover.toLowerCase();
        const size = s.origin ? 3 : Math.min(7, 3.5 + (s.nights ?? 0) * 0.35);
        // Fade with depth so the sphere reads as round.
        const alpha = 0.45 + p.z * 0.55;

        if (isActive || isHover) {
          ctx.beginPath();
          ctx.arc(p.x, p.y, size + 5, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(224,168,110,${0.18 * alpha})`;
          ctx.fill();
        }
        ctx.beginPath();
        ctx.arc(p.x, p.y, size, 0, Math.PI * 2);
        ctx.fillStyle = s.origin
          ? `rgba(190,200,215,${alpha})`
          : `rgba(224,168,110,${alpha})`;
        ctx.fill();

        if (!s.origin) hitBoxes.current.push({ city: s.city, x: p.x, y: p.y });
      }

      // Labels in a second pass, nearest first, skipping any that would land on
      // one already drawn. Tokyo and Kyoto are 370km apart, which at this scale
      // is very nearly the same pixel, and drawing both produced "KTYOOKTYOO".
      // The nearest city wins the space; the one behind it goes unlabelled
      // rather than illegible.
      const drawn: { x: number; y: number; w: number; h: number }[] = [];
      ctx.textAlign = "center";
      // The active city is laid out first so it claims its space, and everything
      // else then yields to it. Letting it merely *ignore* collisions instead
      // put its label straight on top of a neighbour's and produced exactly the
      // overlap this pass exists to prevent.
      const labelOrder = [...order].reverse().sort((a, b) => {
        const av = activeCity && a.s.city.toLowerCase() === activeCity.toLowerCase() ? 1 : 0;
        const bv = activeCity && b.s.city.toLowerCase() === activeCity.toLowerCase() ? 1 : 0;
        return bv - av;
      });
      for (const { s, p } of labelOrder) {
        if (!p.visible || p.z <= 0.25) continue;
        const isActive = activeCity && s.city.toLowerCase() === activeCity.toLowerCase();
        const label = s.city.toUpperCase();
        ctx.font = `${isActive ? 600 : 400} 10px ui-monospace, SFMono-Regular, Menlo, monospace`;
        const w = ctx.measureText(label).width;
        const size = s.origin ? 3 : Math.min(7, 3.5 + (s.nights ?? 0) * 0.35);
        const lx = p.x;
        const ly = p.y - size - 6;
        const box = { x: lx - w / 2 - 2, y: ly - 10, w: w + 4, h: 13 };
        const clash = drawn.some(
          (d) => box.x < d.x + d.w && box.x + box.w > d.x && box.y < d.y + d.h && box.y + box.h > d.y,
        );
        if (clash) continue;
        ctx.fillStyle = `rgba(236,233,226,${Math.min(1, 0.45 + p.z * 0.55)})`;
        ctx.fillText(label, lx, ly);
        drawn.push(box);
      }

      ctx.restore();
      raf = requestAnimationFrame(draw);
    };

    raf = requestAnimationFrame(draw);
    return () => {
      alive = false;
      cancelAnimationFrame(raf);
    };
  }, [placed.map((p) => `${p.city}:${p.nights}`).join("|"), activeCity, hover, height, land]);

  /* ---- pointer ---- */
  const pick = (clientX: number, clientY: number): string | null => {
    const c = canvasRef.current;
    if (!c) return null;
    const b = c.getBoundingClientRect();
    const x = clientX - b.left;
    const y = clientY - b.top;
    let best: { city: string; d: number } | null = null;
    for (const h of hitBoxes.current) {
      const d = Math.hypot(h.x - x, h.y - y);
      if (d < 18 && (!best || d < best.d)) best = { city: h.city, d };
    }
    return best?.city ?? null;
  };

  const onDown = (e: React.PointerEvent) => {
    drag.current = { x: e.clientX, y: e.clientY, lng: rot.current.lng, lat: rot.current.lat };
    spinning.current = false;
    target.current = null;
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
  };
  const onMove = (e: React.PointerEvent) => {
    if (drag.current) {
      rot.current.lng = drag.current.lng + (e.clientX - drag.current.x) * 0.45;
      // Clamped: past the poles the globe turns inside out.
      rot.current.lat = Math.max(
        -80,
        Math.min(80, drag.current.lat - (e.clientY - drag.current.y) * 0.35),
      );
      return;
    }
    setHover(pick(e.clientX, e.clientY));
  };
  const onUp = (e: React.PointerEvent) => {
    const moved =
      drag.current && Math.hypot(e.clientX - drag.current.x, e.clientY - drag.current.y) > 5;
    drag.current = null;
    if (!moved) {
      const city = pick(e.clientX, e.clientY);
      if (city && onPickCity) onPickCity(city);
    }
  };

  const MIN_ZOOM = 1;
  const MAX_ZOOM = 6;
  const setZoom = (next: number) => {
    zoom.current = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, next));
    setZoomLabel(Math.round(zoom.current * 10) / 10);
  };

  // Wheel and pinch, bound natively because React's onWheel is passive and
  // cannot preventDefault, which would let the page scroll under the gesture.
  useEffect(() => {
    const c = canvasRef.current;
    if (!c) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      spinning.current = false;
      setZoom(zoom.current * (e.deltaY < 0 ? 1.12 : 1 / 1.12));
    };
    let pinch: number | null = null;
    const dist = (t: TouchList) => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length === 2) pinch = dist(e.touches);
    };
    const onTouchMove = (e: TouchEvent) => {
      if (e.touches.length !== 2 || pinch === null) return;
      e.preventDefault();
      const d = dist(e.touches);
      spinning.current = false;
      setZoom(zoom.current * (d / pinch));
      pinch = d;
    };
    const onTouchEnd = () => {
      pinch = null;
    };
    c.addEventListener("wheel", onWheel, { passive: false });
    c.addEventListener("touchstart", onTouchStart, { passive: true });
    c.addEventListener("touchmove", onTouchMove, { passive: false });
    c.addEventListener("touchend", onTouchEnd);
    return () => {
      c.removeEventListener("wheel", onWheel);
      c.removeEventListener("touchstart", onTouchStart);
      c.removeEventListener("touchmove", onTouchMove);
      c.removeEventListener("touchend", onTouchEnd);
    };
  }, []);

  if (placed.length === 0) return null;

  const legs = placed.slice(0, -1).map((s, i) => distanceKm(s.at, placed[i + 1].at));
  const total = legs.reduce((a, b) => a + b, 0);

  return (
    <div style={{ marginTop: 18 }}>
      <div
        ref={wrapRef}
        style={{
          position: "relative",
          border: "1px solid var(--hairline)",
          borderRadius: 12,
          overflow: "hidden",
          background: "rgba(10,12,16,.4)",
        }}
      >
        <canvas
          ref={canvasRef}
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerLeave={() => {
            drag.current = null;
            setHover(null);
          }}
          style={{
            display: "block",
            touchAction: "none",
            cursor: hover ? "pointer" : "grab",
          }}
        />
        <div
          style={{
            position: "absolute",
            right: 10,
            top: 10,
            display: "flex",
            flexDirection: "column",
            gap: 6,
          }}
        >
          {[
            { key: "in", label: "+", title: "Zoom in", on: () => { spinning.current = false; setZoom(zoom.current * 1.35); } },
            { key: "out", label: "\u2212", title: "Zoom out", on: () => { spinning.current = false; setZoom(zoom.current / 1.35); } },
            { key: "reset", label: "\u21BA", title: "Reset the view", on: () => { setZoom(1); spinning.current = true; target.current = null; } },
          ].map((b) => (
            <button
              key={b.key}
              type="button"
              onClick={b.on}
              title={b.title}
              aria-label={b.title}
              style={{
                width: 30,
                height: 30,
                minHeight: 30,
                borderRadius: 8,
                border: "1px solid var(--hairline)",
                background: "rgba(14,14,16,.72)",
                color: "var(--muted)",
                fontFamily: "var(--mono)",
                fontSize: 13,
                lineHeight: 1,
                cursor: "pointer",
                display: "grid",
                placeItems: "center",
                padding: 0,
              }}
            >
              {b.label}
            </button>
          ))}
        </div>
        <div
          style={{
            position: "absolute",
            left: 12,
            bottom: 10,
            fontFamily: "var(--mono)",
            fontSize: 9,
            letterSpacing: ".12em",
            textTransform: "uppercase",
            color: "var(--muted)",
            pointerEvents: "none",
          }}
        >
          {hover ? `Open ${hover}` : zoomLabel > 1 ? `Drag to spin · ${zoomLabel}x` : "Drag to spin · scroll to zoom · tap a city"}
        </div>
      </div>
      <div
        style={{
          marginTop: 8,
          fontFamily: "var(--mono)",
          fontSize: 9,
          letterSpacing: ".12em",
          textTransform: "uppercase",
          color: "var(--muted)",
          lineHeight: 1.6,
        }}
      >
        {total > 0
          ? `${placed.length} stops · about ${total.toLocaleString()} km in the air, great circle, one way`
          : `${placed.length} stops`}
      </div>
    </div>
  );
}
