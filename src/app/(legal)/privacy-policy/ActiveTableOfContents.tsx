
"use client";

import { useEffect, useState } from "react";

type Section = {
  id: string;
  title: string;
};

export default function ActiveTableOfContents({
  sections,
}: {
  sections: Section[];
}) {
  const [activeId, setActiveId] = useState(sections[0]?.id ?? "");

  useEffect(() => {
    const elements = sections
      .map((section) => document.getElementById(section.id))
      .filter((element): element is HTMLElement => element !== null);

    if (!elements.length) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort(
            (a, b) =>
              a.boundingClientRect.top - b.boundingClientRect.top
          );

        if (visible.length) {
          setActiveId(visible[0].target.id);
        }
      },
      {
        rootMargin: "-15% 0px -70% 0px",
        threshold: 0,
      }
    );

    elements.forEach((element) => observer.observe(element));

    return () => observer.disconnect();
  }, [sections]);

  return (
    <aside className="lg:sticky lg:top-8 lg:h-fit">
      <p className="mb-5 text-xs font-bold uppercase tracking-wider text-[#888888]">
        On this page
      </p>

      <nav className="flex flex-col gap-2 border-l border-[#EAEAEA] pl-3">
        {sections.map((section) => {
          const isActive = activeId === section.id;

          return (
            <a
              key={section.id}
              href={`#${section.id}`}
              aria-current={isActive ? "location" : undefined}
              className={`border-l-2 -ml-[12px] py-1 pl-3 text-[12px] leading-5 transition-all duration-200 ${
                isActive
                  ? "border-[#F26A21] font-semibold text-[#F26A21]"
                  : "border-transparent text-[#999999] hover:text-[#555555]"
              }`}
            >
              {section.title}
            </a>
          );
        })}
      </nav>
    </aside>
  );
}
