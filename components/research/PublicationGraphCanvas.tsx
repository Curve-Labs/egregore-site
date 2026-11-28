"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { PUBLICATIONS, PUBLICATION_BY_SLUG } from "@/lib/publications";

export function PublicationGraphCanvas() {
  const router = useRouter();
  const [hovered, setHovered] = useState<string | null>(null);

  const W = 680;
  const H = 220;

  // Deduplicated undirected edges
  const edges: Array<[string, string]> = [];
  const seen = new Set<string>();
  for (const pub of PUBLICATIONS) {
    for (const target of pub.linksTo) {
      if (!PUBLICATION_BY_SLUG[target]) continue;
      const key = [pub.slug, target].sort().join("--");
      if (!seen.has(key)) {
        seen.add(key);
        edges.push([pub.slug, target]);
      }
    }
  }

  return (
    <div className="eg-graph-panel" aria-label="Interactive map of linked Egregore essays">
      <svg viewBox={`0 0 ${W} ${H}`} className="eg-graph-svg" role="img">
        {edges.map(([aSlug, bSlug]) => {
          const a = PUBLICATION_BY_SLUG[aSlug];
          const b = PUBLICATION_BY_SLUG[bSlug];
          const active = hovered === aSlug || hovered === bSlug;
          const ax = a.graphPos.x * W;
          const ay = a.graphPos.y * H;
          const bx = b.graphPos.x * W;
          const by = b.graphPos.y * H;
          const mx = (ax + bx) * 0.5;
          const my = (ay + by) * 0.5 - 16;
          return (
            <path
              key={`${aSlug}-${bSlug}`}
              d={`M ${ax} ${ay} Q ${mx} ${my} ${bx} ${by}`}
              fill="none"
              stroke={active ? "var(--t1)" : "var(--line)"}
              strokeWidth={active ? 1.5 : 1}
              strokeDasharray={a.status === "forthcoming" || b.status === "forthcoming" ? "3 4" : undefined}
              style={{ transition: "stroke 0.2s ease, stroke-width 0.2s ease" }}
            />
          );
        })}

        {PUBLICATIONS.map((pub) => {
          const cx = pub.graphPos.x * W;
          const cy = pub.graphPos.y * H;
          const isHov = hovered === pub.slug;
          const isPub = pub.status === "published";

          return (
            <g
              key={pub.slug}
              style={{ cursor: isPub ? "pointer" : "default" }}
              onMouseEnter={() => setHovered(pub.slug)}
              onMouseLeave={() => setHovered(null)}
              onClick={() => {
                if (pub.href) router.push(pub.href);
              }}
            >
              {isPub && (
                <circle
                  cx={cx}
                  cy={cy}
                  r={isHov ? 18 : 13}
                  fill="var(--t1-bg)"
                  style={{ transition: "r 0.2s ease" }}
                />
              )}
              <circle
                cx={cx}
                cy={cy}
                r={isPub ? (isHov ? 8.5 : 7) : isHov ? 9.5 : 8}
                fill={isPub ? "var(--t1)" : "var(--card)"}
                stroke={isPub ? "var(--t1)" : "var(--t2)"}
                strokeWidth={isPub ? 1.5 : 1.4}
                strokeDasharray={isPub ? undefined : "3 3"}
                style={{ transition: "r 0.2s ease" }}
              />
              <text
                x={cx}
                y={cy + 27}
                textAnchor="middle"
                fill={isHov || isPub ? "var(--ink)" : "var(--ink-soft)"}
                style={{
                  fontFamily: "var(--mono)",
                  fontSize: "13.5px",
                  letterSpacing: "0.015em",
                }}
              >
                {pub.title}
              </text>
              {!isPub && (
                <text
                  x={cx}
                  y={cy + 43}
                  textAnchor="middle"
                  fill="var(--ink-faint)"
                  style={{
                    fontFamily: "var(--mono)",
                    fontSize: "11px",
                    letterSpacing: "0.05em",
                  }}
                >
                  forthcoming
                </text>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}
