import { ArrowUpRight } from 'lucide-react';

interface HeaderProps {
  activeView: 'home' | 'write';
  onGoHome: () => void;
  onExploreMemories: () => void;
  onStartWriting: () => void;
}

export function Header({
  activeView,
  onGoHome,
  onExploreMemories,
  onStartWriting,
}: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-rule/80 bg-cream/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-3.5 sm:px-8">
        <button
          type="button"
          onClick={onGoHome}
          className="group flex items-center gap-3 rounded-lg text-left transition-opacity hover:opacity-90"
          aria-label="VI-Sanchika home"
        >
          <img
            src="/vicharanashala-logo.png"
            alt="Vicharanashala logo"
            width={40}
            height={40}
            className="brand-logo-blend h-9 w-9 shrink-0 object-contain sm:h-10 sm:w-10"
          />
          <div className="leading-tight">
            <span className="block text-[10px] font-medium tracking-[0.2em] text-teal uppercase">
              Vicharanashala Presents
            </span>
            <span className="flex items-baseline gap-2">
              <span className="font-serif text-lg font-medium tracking-tight text-ink sm:text-xl">
                VI-Sanchika
              </span>
              <span
                className="font-deva text-xs text-sepia-light sm:text-sm"
                lang="hi"
              >
                वि-संचिका
              </span>
            </span>
          </div>
        </button>

        <nav aria-label="Primary navigation" className="flex items-center gap-2 sm:gap-5">
          <button
            type="button"
            onClick={onExploreMemories}
            className="hidden cursor-pointer rounded-md px-2.5 py-2 text-sm font-medium text-sepia transition-colors hover:text-ink sm:inline-flex"
          >
            Our Memories
          </button>
          <button
            type="button"
            onClick={onStartWriting}
            aria-current={activeView === 'write' ? 'page' : undefined}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-4 py-2 text-sm font-medium transition-all ${
              activeView === 'write'
                ? 'bg-teal text-paper shadow-xs hover:bg-teal-deep'
                : 'bg-saffron text-paper shadow-xs hover:bg-saffron-deep'
            }`}
          >
            <span>Add Your Note</span>
            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </nav>
      </div>
    </header>
  );
}
