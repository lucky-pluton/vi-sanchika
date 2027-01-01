import { Lock } from 'lucide-react';

interface FooterProps {
  onOpenCurator: () => void;
}

export function Footer({ onOpenCurator }: FooterProps) {
  return (
    <footer className="border-t border-rule/80 bg-cream">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-5 py-10 text-center sm:flex-row sm:px-8 sm:text-left">
        <div className="flex items-center gap-3">
          <img
            src="/vicharanashala-logo.png"
            alt="Vicharanashala"
            width={28}
            height={28}
            className="brand-logo-blend h-7 w-7 object-contain opacity-90"
          />
          <div>
            <p className="text-sm text-sepia">
              Made with memories, for the Vicharanashala community.
            </p>
            <p className="text-xs text-sepia-light">
              VI-Sanchika (<span lang="hi" className="font-deva">वि-संचिका</span>) &middot; 2026 &ndash; 2027
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onOpenCurator}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-rule px-3.5 py-1.5 text-xs font-medium text-sepia-light transition-colors hover:border-teal/50 hover:text-teal-deep"
        >
          <Lock className="h-3 w-3" aria-hidden="true" />
          <span>Curator</span>
        </button>
      </div>
    </footer>
  );
}
