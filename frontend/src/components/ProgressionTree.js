"use client";
/**
 * ProgressionTree — visual DAG of lessons with prerequisite arrows.
 * Renders lessons grouped by domain in columns; a simple SVG line connects
 * each prerequisite → lesson pair. No external graph library needed.
 *
 * For a production app, swap this with a proper dagre/reactflow layout.
 */
import { useRef, useLayoutEffect, useState } from "react";
import Link from "next/link";
import { CheckCircleIcon, LockClosedIcon } from "@heroicons/react/24/solid";

const DOMAIN_COLORS = {
  hardware: "#60a5fa",
  software: "#a78bfa",
  ethics:   "#fbbf24",
};

export default function ProgressionTree({ lessons = [] }) {
  const containerRef = useRef(null);
  const [edges, setEdges] = useState([]);

  // Build slug→lesson map for prerequisite lookups
  const bySlug = Object.fromEntries(lessons.map((l) => [l.slug, l]));

  // Derive prerequisite edges: [{from: slug, to: slug}]
  const prerequisiteEdges = lessons.flatMap((lesson) =>
    (lesson.prerequisites ?? []).map((prereqSlug) => ({
      from: prereqSlug,
      to:   lesson.slug,
    }))
  );

  // After render, compute edge coordinates based on element positions
  useLayoutEffect(() => {
    if (!containerRef.current) return;
    const container = containerRef.current;
    const rects = {};
    container.querySelectorAll("[data-slug]").forEach((el) => {
      rects[el.dataset.slug] = el.getBoundingClientRect();
    });
    const containerRect = container.getBoundingClientRect();

    const computed = prerequisiteEdges
      .filter(({ from, to }) => rects[from] && rects[to])
      .map(({ from, to }) => {
        const f = rects[from];
        const t = rects[to];
        const x1 = f.right - containerRect.left;
        const y1 = f.top + f.height / 2 - containerRect.top;
        const x2 = t.left - containerRect.left;
        const y2 = t.top + t.height / 2 - containerRect.top;
        return { x1, y1, x2, y2 };
      });
    setEdges(computed);
  }, [lessons]);

  // Group by domain for column layout
  const domains = ["hardware", "software", "ethics"];
  const byDomain = domains.map((d) => ({
    domain: d,
    lessons: lessons.filter((l) => l.domain === d),
  }));

  return (
    <div ref={containerRef} className="relative w-full overflow-x-auto">
      {/* SVG overlay for prerequisite edges */}
      <svg className="absolute inset-0 w-full h-full pointer-events-none" style={{ zIndex: 0 }}>
        {edges.map((e, i) => (
          <g key={i}>
            <path
              d={`M ${e.x1} ${e.y1} C ${(e.x1 + e.x2) / 2} ${e.y1}, ${(e.x1 + e.x2) / 2} ${e.y2}, ${e.x2} ${e.y2}`}
              stroke="rgba(99,102,241,0.4)"
              strokeWidth={2}
              strokeDasharray="5 3"
              fill="none"
            />
          </g>
        ))}
      </svg>

      <div className="relative z-10 grid grid-cols-3 gap-6 min-w-[640px]">
        {byDomain.map(({ domain, lessons: dLessons }) => (
          <div key={domain}>
            <h3 className="text-sm font-bold uppercase tracking-widest mb-4 text-center"
              style={{ color: DOMAIN_COLORS[domain] }}>
              {domain}
            </h3>
            <div className="flex flex-col gap-3">
              {dLessons.map((lesson) => (
                <TreeNode key={lesson.id} lesson={lesson} color={DOMAIN_COLORS[domain]} />
              ))}
              {!dLessons.length && (
                <p className="text-center text-white/30 text-sm py-4">No lessons</p>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function TreeNode({ lesson, color }) {
  const locked = (lesson.prerequisites ?? []).length > 0 && !lesson.completed;
  return (
    <Link
      href={locked ? "#" : `/lessons/${lesson.slug ?? lesson.id}`}
      data-slug={lesson.slug}
      onClick={(e) => locked && e.preventDefault()}
      className={`block card py-3 px-4 hover:scale-105 transition-transform
        ${lesson.completed ? "border-opacity-50" : ""}
        ${locked ? "opacity-50 cursor-not-allowed" : ""}`}
      style={{ borderColor: lesson.completed ? color : undefined }}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-medium leading-snug">{lesson.title}</span>
        {lesson.completed
          ? <CheckCircleIcon className="w-4 h-4 shrink-0" style={{ color }} />
          : locked
          ? <LockClosedIcon className="w-4 h-4 shrink-0 text-white/30" />
          : <span className="w-4 h-4 rounded-full border-2 shrink-0" style={{ borderColor: color }} />
        }
      </div>
      <span className="text-xs text-white/40 capitalize mt-1">{lesson.difficulty}</span>
    </Link>
  );
}
