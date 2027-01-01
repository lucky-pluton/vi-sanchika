import { ArrowUpRight } from 'lucide-react';

export type AppView =
  | 'cover'
  | 'contents'
  | 'write'
  | 'memories'
  | 'letters'
  | 'write-letter'
  | 'celebrate';

interface HeaderProps {
  activeView: AppView;
  onGoHome: () => void;
  onOpenMemories: () => void;
  onOpenLetters: () => void;
  onStartWriting: () => void;
}

export function Header({
  activeView,
  onGoHome,
  onOpenMemories,
  onOpenLetters,
  onStartWriting,
}: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-rule/70 bg-cream/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-8">
        <button
          type="button"
          onClick={onGoHome}
          className="flex shrink-0 cursor-pointer items-center gap-2.5 rounded-lg text-left transition-opacity hover:opacity-85"
          aria-label="VI-Sanchika home"
        >
          <img
            src="/vicharanashala-logo.png"
            alt="Vicharanashala"
            width={36}
            height={36}
            className="brand-logo-blend h-8 w-8 object-contain sm:h-9 sm:w-9"
          />
          <span className="flex items-baseline gap-2">
            <span className="font-serif text-lg font-medium tracking-tight text-ink">
              VI-Sanchika
            </span>
            <span className="hidden font-deva text-xs text-sepia-light sm:inline" lang="hi">
              वि-संचिका
            </span>
          </span>
        </button>

        <nav aria-label="Primary navigation" className="flex items-center gap-1 sm:gap-3">
          <button
            type="button"
            onClick={onOpenMemories}
            aria-current={activeView === 'memories' ? 'page' : undefined}
            className={`hidden cursor-pointer rounded-md px-2.5 py-1.5 text-sm font-medium transition-colors md:inline-flex ${
              activeView === 'memories' ? 'text-teal-deep' : 'text-sepia hover:text-ink'
            }`}
          >
            Our Memories
          </button>
          <button
            type="button"
            onClick={onOpenLetters}
            aria-current={
              activeView === 'letters' || activeView === 'write-letter' ? 'page' : undefined
            }
            className={`cursor-pointer rounded-md px-2 py-1.5 text-xs font-medium transition-colors sm:px-2.5 sm:text-sm ${
              activeView === 'letters' || activeView === 'write-letter'
                ? 'text-teal-deep'
                : 'text-sepia hover:text-ink'
            }`}
          >
            Unsaid Letters
          </button>
          <button
            type="button"
            onClick={onStartWriting}
            aria-current={activeView === 'write' ? 'page' : undefined}
            className={`inline-flex cursor-pointer items-center gap-1 rounded-full px-3.5 py-1.5 text-xs font-medium transition-all sm:px-4 sm:py-2 sm:text-sm ${
              activeView === 'write'
                ? 'bg-teal text-paper hover:bg-teal-deep'
                : 'bg-saffron text-paper hover:bg-saffron-deep'
            }`}
          >
            <span>Add Note</span>
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </nav>
      </div>
    </header>
  );
}
