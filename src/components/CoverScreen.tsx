import { ArrowRight, ArrowUpRight, BookOpen, Mail, Sparkles } from 'lucide-react';

interface CoverScreenProps {
  onOpenBook: () => void;
  onGoMemories: () => void;
  onGoLetters: () => void;
}

export function CoverScreen({ onOpenBook, onGoMemories, onGoLetters }: CoverScreenProps) {
  return (
    <section className="relative flex min-h-[calc(100dvh-73px)] items-center justify-center overflow-hidden px-5 py-10 sm:px-8">
      {/* Soft ambient washes matching logo */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 right-1/4 h-80 w-80 rounded-full bg-saffron-soft/80 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 left-1/4 h-80 w-80 rounded-full bg-teal-soft/75 blur-3xl"
      />

      <div className="page-turn relative z-10 mx-auto max-w-xl text-center">
        <img
          src="/vicharanashala-logo.png"
          alt="Vicharanashala"
          width={76}
          height={76}
          className="brand-logo-blend mx-auto h-16 w-16 object-contain sm:h-[76px] sm:w-[76px]"
        />

        <p className="mt-5 text-[11px] font-medium tracking-[0.24em] text-teal uppercase">
          Vicharanashala &middot; 2026 &rarr; 2027
        </p>

        <h1 className="mt-4 font-serif text-4xl leading-[1.12] font-normal tracking-tight text-ink sm:text-6xl">
          Every year leaves us{' '}
          <em className="font-serif text-saffron italic">something.</em>
        </h1>

        <p className="mt-4 font-serif text-base text-sepia italic sm:text-lg">
          VI-Sanchika (<span lang="hi" className="font-deva not-italic">वि-संचिका</span>)
        </p>

        <div className="mt-10 flex flex-col items-center gap-4">
          <button
            type="button"
            onClick={onOpenBook}
            className="inline-flex min-h-13 cursor-pointer items-center gap-2.5 rounded-full bg-saffron px-9 py-3.5 text-base font-medium text-paper shadow-sm transition-all hover:bg-saffron-deep active:translate-y-px"
          >
            <span>Open the book</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>

          <div className="flex flex-wrap items-center justify-center gap-5 pt-1 text-sm text-sepia-light">
            <button
              type="button"
              onClick={onGoMemories}
              className="inline-flex cursor-pointer items-center gap-1.5 transition-colors hover:text-ink"
            >
              <BookOpen className="h-3.5 w-3.5 text-teal" aria-hidden="true" />
              <span>Memories</span>
            </button>
            <button
              type="button"
              onClick={onGoLetters}
              className="inline-flex cursor-pointer items-center gap-1.5 transition-colors hover:text-ink"
            >
              <Mail className="h-3.5 w-3.5 text-saffron" aria-hidden="true" />
              <span lang="hi" className="font-deva">अनकहे ख़त</span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

interface ContentsScreenProps {
  entryCount: number;
  letterCount: number;
  onStartWriting: () => void;
  onOpenMemories: () => void;
  onOpenLetters: () => void;
  onOpenCelebrate: () => void;
}

export function ContentsScreen({
  entryCount,
  letterCount,
  onStartWriting,
  onOpenMemories,
  onOpenLetters,
  onOpenCelebrate,
}: ContentsScreenProps) {
  return (
    <section className="relative flex min-h-[calc(100dvh-73px)] items-center justify-center px-5 py-10 sm:px-8">
      <div className="page-turn mx-auto w-full max-w-3xl text-center">
        <p className="text-[11px] font-medium tracking-[0.22em] text-sepia-light uppercase">
          2026 &rarr; 2027
        </p>
        <h2 className="mt-2 font-serif text-3xl font-normal text-ink sm:text-4xl">
          Where would you like to begin?
        </h2>

        <div className="mt-9 grid gap-4 sm:grid-cols-3">
          <button
            type="button"
            onClick={onStartWriting}
            className="group relative flex cursor-pointer flex-col items-center rounded-3xl border border-rule bg-paper px-6 py-8 text-center shadow-card transition-all hover:-translate-y-1 hover:border-saffron/60 hover:shadow-sheet"
          >
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-saffron-soft text-saffron transition-colors group-hover:bg-saffron group-hover:text-paper">
              <ArrowUpRight className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="mt-4 font-serif text-xl text-ink">Add your note</span>
            <span className="mt-1 text-xs text-sepia-light">2026 &amp; 2027</span>
          </button>

          <button
            type="button"
            onClick={onOpenMemories}
            className="group relative flex cursor-pointer flex-col items-center rounded-3xl border border-rule bg-paper px-6 py-8 text-center shadow-card transition-all hover:-translate-y-1 hover:border-teal/60 hover:shadow-sheet"
          >
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-teal-soft text-teal-deep transition-colors group-hover:bg-teal group-hover:text-paper">
              <BookOpen className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="mt-4 font-serif text-xl text-ink">Our memories</span>
            <span className="mt-1 text-xs text-sepia-light">
              {entryCount > 0 ? `${entryCount} ${entryCount === 1 ? 'page' : 'pages'}` : 'Read stories'}
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenLetters}
            className="group relative flex cursor-pointer flex-col items-center rounded-3xl border border-rule bg-paper px-6 py-8 text-center shadow-card transition-all hover:-translate-y-1 hover:border-saffron/60 hover:shadow-sheet"
          >
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-saffron-soft text-saffron transition-colors group-hover:bg-saffron group-hover:text-paper">
              <Mail className="h-5 w-5" aria-hidden="true" />
            </span>
            <span lang="hi" className="mt-4 font-deva text-xl text-ink">अनकहे ख़त</span>
            <span className="mt-1 text-xs text-sepia-light">
              {letterCount > 0 ? `${letterCount} ${letterCount === 1 ? 'letter' : 'letters'}` : 'Unsaid letters'}
            </span>
          </button>
        </div>

        <button
          type="button"
          onClick={onOpenCelebrate}
          className="mt-9 inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-rule bg-paper/80 px-5 py-2 text-xs font-medium text-teal-deep transition-colors hover:border-teal hover:bg-teal-soft/50"
        >
          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          <span>New Year 2027</span>
        </button>
      </div>
    </section>
  );
}
