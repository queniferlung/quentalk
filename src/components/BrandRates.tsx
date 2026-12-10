import { useLayoutEffect, useRef, useState } from "react";
import { prefersReducedMotion } from "../motion";

/** The four rate tiers, shared by the rate cards and the Reel estimate */
export type Tier = {
  id: "partnership" | "trial" | "ab" | "ugc";
  name: string;
  base: number;
  per: string;
  line?: string;
  tag: string;
  bonus: boolean;
  quiet?: boolean;
  badge?: string;
  revisions: number;
  each?: string;
};

export const TIERS: Tier[] = [
  {
    id: "partnership",
    name: "Brand partnership",
    base: 750,
    per: "Reel",
    line: "Collab post to my followers",
    tag: "+ view bonus",
    bonus: true,
    revisions: 2,
  },
  {
    id: "trial",
    name: "Trial Reel",
    base: 580,
    per: "Reel",
    line: "Non-followers first\n\nPosted on my feed after 72 hours",
    tag: "+ view bonus",
    bonus: true,
    revisions: 2,
  },
  {
    id: "ab",
    name: "A/B test",
    base: 950,
    per: "3 Trial Reels",
    line: "Test 3 videos with non-followers\n\nBest Reel posted on my feed after 72 hours",
    tag: "+ view bonus, top video",
    bonus: true,
    badge: "Best deal",
    revisions: 5,
    each: "$317/Trial Reel",
  },
  {
    id: "ugc",
    name: "UGC",
    base: 250,
    per: "video",
    tag: "No view bonus",
    bonus: false,
    quiet: true,
    revisions: 2,
  },
];

/** Filters above the cards: each puts the cards in its own order. Clicking it again goes back. */
const FILTERS: { name: string; order: Tier["id"][] }[] = [
  { name: "Highest reach", order: ["trial", "ab", "partnership", "ugc"] },
  { name: "Lowest cost", order: ["ugc", "ab", "trial", "partnership"] },
];

/** Brand rates: four equal cards; clicking one selects it (dark) and the Reel estimate follows. */
export default function BrandRates({
  selected,
  onSelect,
}: {
  selected: Tier["id"];
  onSelect: (id: Tier["id"]) => void;
}) {
  const [filter, setFilter] = useState<string | null>(null);
  const order =
    FILTERS.find((f) => f.name === filter)?.order ?? TIERS.map((t) => t.id);
  const tiers = order.map((id) => TIERS.find((t) => t.id === id)!);

  // The cards glide from where they were to their new places (measured before and after the change)
  const cards = useRef(new Map<string, HTMLElement>());
  const before = useRef(new Map<string, DOMRect>());
  const choose = (name: string) => {
    before.current = new Map(
      [...cards.current].map(([k, el]) => [k, el.getBoundingClientRect()]),
    );
    setFilter((f) => (f === name ? null : name));
  };
  useLayoutEffect(() => {
    if (!before.current.size || prefersReducedMotion()) return;
    for (const [id, el] of cards.current) {
      const was = before.current.get(id);
      if (!was) continue;
      const now = el.getBoundingClientRect();
      const dx = was.left - now.left;
      const dy = was.top - now.top;
      if (!dx && !dy) continue;
      el.animate(
        [{ transform: `translate(${dx}px, ${dy}px)` }, { transform: "none" }],
        {
          duration: 900,
          easing: "cubic-bezier(0.22, 1, 0.36, 1)",
        },
      );
    }
    before.current = new Map();
  }, [filter]);

  return (
    <>
      <div className="rates-filters" role="group" aria-label="Sort the rates">
        {FILTERS.map((f) => (
          <button
            key={f.name}
            type="button"
            aria-pressed={filter === f.name}
            onClick={() => choose(f.name)}
          >
            {f.name}
          </button>
        ))}
      </div>
      <div className="rates" role="radiogroup" aria-label="Choose a rate">
        {tiers.map((t) => (
          <button
            key={t.id}
            ref={(el) => {
              if (el) cards.current.set(t.id, el);
              else cards.current.delete(t.id);
            }}
            type="button"
            role="radio"
            aria-checked={selected === t.id}
            onClick={() => onSelect(t.id)}
            className={`rates-card ${selected === t.id ? "is-featured" : ""} ${t.badge ? "is-outlined" : ""}`}
          >
            {/* a small rounded label sitting on the card's top edge */}
            {t.badge && <span className="rates-badge">{t.badge}</span>}
            <span className="rates-name">{t.name}</span>
            <span className="rates-price">
              <strong>${t.base}</strong>
              <span>/ {t.per}</span>
            </span>
            {/* the A/B package's price per Reel, under its price */}
            {t.each && (
              <span className="rates-tag is-dark rates-each">{t.each}</span>
            )}
            {t.line && <span className="rates-line">{t.line}</span>}
            <span className="rates-tags">
              <span className={`rates-tag ${t.quiet ? "is-quiet" : ""}`}>
                {t.tag}
              </span>
              <span className="rates-tag">{t.revisions} revisions</span>
            </span>
          </button>
        ))}
      </div>
    </>
  );
}
