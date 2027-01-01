import { Lock } from 'lucide-react';

interface FooterProps {
  onOpenCurator: () => void;
}

export function Footer({ onOpenCurator }: FooterProps) {
  return (
    <footer className="border-t border-rule/60 bg-cream">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-4 sm:px-8">
        <p className="text-xs text-sepia-light">
          Made with memories, for the Vicharanashala community.
        </p>

        <button
          type="button"
          onClick={onOpenCurator}
          className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-full border border-rule px-3 py-1 text-[11px] font-medium text-sepia-light transition-colors hover:border-teal/50 hover:text-teal-deep"
        >
          <Lock className="h-3 w-3" aria-hidden="true" />
          <span>Curator</span>
        </button>
      </div>
    </footer>
  );
}
