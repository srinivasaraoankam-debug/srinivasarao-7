import { useState } from 'react';
import { Menu, X } from 'lucide-react';

interface NavbarProps {
  name: string;
  onOpenStudio: () => void;
}

const NAV_LINKS = [
  { label: 'About', href: '#about' },
  { label: 'Experience', href: '#experience' },
  { label: 'Projects', href: '#projects' },
  { label: 'Endorsements', href: '#testimonials' },
  { label: 'Gallery', href: '#gallery' },
];

export function Navbar({ name, onOpenStudio }: NavbarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-[#090B10]/80 backdrop-blur-md">
      <div className="mx-auto flex h-14 md:h-16 max-w-[1180px] items-center justify-between gap-8 px-6">
        <a
          href="#top"
          className="font-editorial text-xl font-semibold tracking-tight text-white whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-amber-300"
        >
          {name}
        </a>

        <nav aria-label="Primary" className="hidden md:flex items-center gap-7 text-sm font-medium text-zinc-300">
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="whitespace-nowrap shrink-0 underline-offset-4 transition-colors duration-150 hover:text-white hover:underline focus-visible:outline-2 focus-visible:outline-amber-300"
            >
              {link.label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onOpenStudio}
            className="hidden sm:inline-flex items-center justify-center rounded-md bg-amber-400 px-4 py-2 text-xs font-semibold text-zinc-950 whitespace-nowrap shrink-0 transition-colors duration-150 hover:bg-amber-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300 cursor-pointer"
          >
            Drive &amp; Studio
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={mobileMenuOpen}
            className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-white/15 bg-zinc-900/80 text-zinc-100 md:hidden focus-visible:outline-2 focus-visible:outline-amber-300 cursor-pointer"
          >
            {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <div className="border-t border-white/10 bg-[#090B10]/95 px-6 py-4 backdrop-blur-md md:hidden">
          <nav aria-label="Mobile" className="flex flex-col gap-3 text-sm font-medium text-zinc-200">
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={() => setMobileMenuOpen(false)}
                className="py-1.5 hover:text-white"
              >
                {link.label}
              </a>
            ))}
            <a
              href="#contact"
              onClick={() => setMobileMenuOpen(false)}
              className="py-1.5 hover:text-white"
            >
              Contact
            </a>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenStudio();
              }}
              className="mt-2 inline-flex w-full items-center justify-center rounded-md bg-amber-400 px-4 py-2.5 text-xs font-semibold text-zinc-950"
            >
              Google Drive &amp; PDF Studio
            </button>
          </nav>
        </div>
      )}
    </header>
  );
}
