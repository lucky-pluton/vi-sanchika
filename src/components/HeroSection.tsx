import { ArrowUpRight, BookOpen, Feather, Sparkles } from 'lucide-react';

interface HeroSectionProps {
  entryCount: number;
  onStartWriting: () => void;
  onExploreMemories: () => void;
}

export function HeroSection({
  entryCount,
  onStartWriting,
  onExploreMemories,
}: HeroSectionProps) {
  return (
    <section className="relative overflow-hidden border-b border-rule/70">
      {/* Delicate ambient warm washes matching logo colors */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-28 right-0 h-96 w-96 rounded-full bg-saffron-soft/80 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 left-0 h-80 w-80 rounded-full bg-teal-soft/75 blur-3xl"
      />

      <div className="relative mx-auto max-w-6xl px-5 pt-14 pb-16 sm:px-8 sm:pt-20 sm:pb-24 lg:pt-24">
        <div className="grid items-center gap-14 lg:grid-cols-12 lg:gap-12">
          {/* Editorial copy */}
          <div className="lg:col-span-7">
            <div className="mb-6 inline-flex items-center gap-2.5 rounded-full border border-rule bg-paper/80 px-3.5 py-1.5 shadow-2xs">
              <span className="h-1.5 w-1.5 rounded-full bg-saffron" aria-hidden="true" />
              <span className="text-[11px] font-medium tracking-[0.18em] text-sepia uppercase">
                Vicharanashala Presents &middot; 2026 &ndash; 2027
              </span>
            </div>

            <h1 className="font-serif text-4xl leading-[1.12] font-normal tracking-tight text-ink sm:text-5xl lg:text-[3.5rem]">
              Every year leaves us{' '}
              <em className="font-serif text-saffron italic">something.</em>
            </h1>

            <p className="mt-6 max-w-[54ch] text-base leading-[1.75] text-sepia sm:text-lg">
              Some moments make us smile. Some teach us something. Some stay with us forever. Before
              we step into another year, let&rsquo;s pause and collect the little pieces that made
              2026 ours.
            </p>

            <div className="mt-9 flex flex-wrap items-center gap-3.5">
              <button
                type="button"
                onClick={onStartWriting}
                className="inline-flex min-h-12 cursor-pointer items-center gap-2 rounded-full bg-saffron px-7 py-3 text-[15px] font-medium text-paper shadow-sm transition-all hover:bg-saffron-deep active:translate-y-px"
              >
                <span>Add your note</span>
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={onExploreMemories}
                className="inline-flex min-h-12 cursor-pointer items-center gap-2 rounded-full border border-rule-strong bg-paper/85 px-6 py-3 text-[15px] font-medium text-ink transition-all hover:border-teal hover:bg-teal-soft/45 hover:text-teal-deep"
              >
                <BookOpen className="h-4 w-4 text-teal" aria-hidden="true" />
                <span>Explore our memories</span>
                {entryCount > 0 && (
                  <span className="ml-0.5 rounded-full bg-teal-soft px-2 py-0.5 text-xs font-medium text-teal-deep">
                    {entryCount}
                  </span>
                )}
              </button>
            </div>

            <p className="mt-7 flex items-center gap-2 text-sm text-sepia-light">
              <Feather className="h-3.5 w-3.5 text-teal" aria-hidden="true" />
              <span>No account needed. Write freely and become part of our shared story.</span>
            </p>
          </div>

          {/* Crafted editorial illustration: Open diary & overlapping memory sheets */}
          <div className="relative mx-auto w-full max-w-[430px] lg:col-span-5 lg:max-w-none" aria-hidden="true">
            <div className="relative mx-auto aspect-[4/4.2] w-full max-w-[410px]">
              {/* Back tilted sheet — teal bookmark note */}
              <div className="gentle-float absolute top-6 left-2 right-12 bottom-10 rounded-xl border border-teal/20 bg-teal-soft/80 p-5 shadow-card">
                <div className="flex items-center justify-between border-b border-teal/15 pb-2.5">
                  <span className="font-note text-lg text-teal-deep">Chapter 2027</span>
                  <span className="text-[10px] tracking-[0.18em] text-teal/80 uppercase">
                    Intentions
                  </span>
                </div>
                <div className="mt-4 space-y-2.5 opacity-60">
                  <div className="h-1.5 w-4/5 rounded-full bg-teal/30" />
                  <div className="h-1.5 w-3/5 rounded-full bg-teal/25" />
                  <div className="h-1.5 w-2/3 rounded-full bg-teal/20" />
                </div>
              </div>

              {/* Front tilted polaroid-style keepsake note */}
              <div className="gentle-float-alt absolute top-14 right-1 w-44 rounded-lg border border-rule bg-paper p-2.5 pb-7 shadow-sheet sm:w-48">
                <div className="relative flex aspect-[4/3.6] items-center justify-center overflow-hidden rounded bg-parchment">
                  <img
                    src="/vicharanashala-logo.png"
                    alt=""
                    className="brand-logo-blend h-24 w-24 object-contain opacity-95"
                  />
                  <span className="washi-tape washi-tape-teal -top-2.5 left-1/2 -translate-x-1/2 rotate-2" />
                </div>
                <p className="mt-2.5 text-center font-note text-lg leading-none text-sepia">
                  one Vicharanashala
                </p>
              </div>

              {/* Primary open journal page */}
              <div className="relative z-10 mt-20 mr-10 rounded-2xl border border-rule bg-paper p-6 shadow-sheet sm:p-7">
                <span className="washi-tape -top-2.5 left-8 -rotate-3" />

                <div className="flex items-center justify-between border-b border-rule/80 pb-3">
                  <div className="flex items-center gap-2">
                    <span className="font-serif text-sm font-medium text-ink">VI-Sanchika</span>
                    <span className="font-deva text-xs text-sepia-light">वि-संचिका</span>
                  </div>
                  <span className="font-note text-base text-saffron">2026 &rarr; 2027</span>
                </div>

                <div className="mt-4 space-y-3">
                  <p className="text-[10px] font-medium tracking-[0.18em] text-saffron uppercase">
                    A moment worth keeping
                  </p>
                  <p className="font-serif text-[17px] leading-[1.6] text-ink italic">
                    &ldquo;Different journeys. Different memories. One Vicharanashala.&rdquo;
                  </p>
                </div>

                {/* Soft ruled notebook lines */}
                <div className="mt-5 space-y-3.5 border-t border-dashed border-rule pt-4">
                  <div className="flex items-center gap-2">
                    <span className="h-1.5 w-1.5 rounded-full bg-saffron/70" />
                    <div className="h-px flex-1 bg-rule-strong/70" />
                  </div>
                  <div className="h-px w-full bg-rule-strong/60" />
                  <div className="h-px w-5/6 bg-rule-strong/50" />
                </div>

                <div className="mt-5 flex items-center justify-between pt-1">
                  <span className="text-[11px] text-sepia-light">Shared time capsule</span>
                  <span className="inline-flex items-center gap-1 text-[11px] font-medium text-teal">
                    <Sparkles className="h-3 w-3" />
                    <span>Open page</span>
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* 2026 / 2027 reflection spread */}
        <div className="mt-16 grid gap-6 border-t border-rule/80 pt-10 sm:mt-20 sm:grid-cols-2 sm:gap-10">
          <div className="flex items-baseline gap-4">
            <span className="font-serif text-3xl font-normal tracking-tight text-saffron sm:text-4xl">
              2026
            </span>
            <div className="h-px flex-1 bg-rule" aria-hidden="true" />
            <p className="shrink-0 text-sm text-sepia sm:text-[15px]">A year of experiences.</p>
          </div>
          <div className="flex items-baseline gap-4">
            <span className="font-serif text-3xl font-normal tracking-tight text-teal sm:text-4xl">
              2027
            </span>
            <div className="h-px flex-1 bg-rule" aria-hidden="true" />
            <p className="shrink-0 text-sm text-sepia sm:text-[15px]">A year of possibilities.</p>
          </div>
        </div>

        <p className="mt-6 text-center font-serif text-sm tracking-wide text-sepia-light italic">
          &ldquo;A year to remember. A year to begin.&rdquo;
        </p>
      </div>
    </section>
  );
}
