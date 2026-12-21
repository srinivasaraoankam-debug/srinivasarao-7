import { useMemo, useState, type FormEvent } from 'react';
import { MessageSquareQuote, Plus, X } from 'lucide-react';
import { useRevealOnScroll } from '../hooks/useRevealOnScroll';
import type { TestimonialItem, TestimonialRelationship } from '../types/portfolio';
import { SectionBackdrop } from './SectionBackdrop';

interface TestimonialsSectionProps {
  testimonials: TestimonialItem[];
  backgroundSrc: string;
  onAddTestimonial: (item: TestimonialItem) => void;
}

const FILTER_OPTIONS: Array<'All' | TestimonialRelationship> = [
  'All',
  'Manager',
  'Colleague',
  'Program Partner',
];

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'EN';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function TestimonialsSection({
  testimonials,
  backgroundSrc,
  onAddTestimonial,
}: TestimonialsSectionProps) {
  const { ref, isVisible } = useRevealOnScroll<HTMLElement>();
  const [selectedFilter, setSelectedFilter] = useState<'All' | TestimonialRelationship>('All');
  const [isFormOpen, setIsFormOpen] = useState(false);

  const [author, setAuthor] = useState('');
  const [role, setRole] = useState('');
  const [organization, setOrganization] = useState('');
  const [relationship, setRelationship] = useState<TestimonialRelationship>('Manager');
  const [period, setPeriod] = useState('2026');
  const [quote, setQuote] = useState('');
  const [outcome, setOutcome] = useState('');
  const [formError, setFormError] = useState('');

  const filtered = useMemo(() => {
    if (selectedFilter === 'All') return testimonials;
    return testimonials.filter((item) => item.relationship === selectedFilter);
  }, [testimonials, selectedFilter]);

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!author.trim() || !role.trim() || !organization.trim() || !quote.trim()) {
      setFormError('Please provide name, role, organization, and recommendation quote.');
      return;
    }

    onAddTestimonial({
      id: `rec-${Date.now()}`,
      author: author.trim(),
      role: role.trim(),
      organization: organization.trim(),
      relationship,
      period: period.trim() || '2026',
      quote: quote.trim(),
      outcome: outcome.trim() || 'Verified peer endorsement.',
    });

    setAuthor('');
    setRole('');
    setOrganization('');
    setRelationship('Manager');
    setPeriod('2026');
    setQuote('');
    setOutcome('');
    setFormError('');
    setSelectedFilter('All');
    setIsFormOpen(false);
  }

  return (
    <section
      id="testimonials"
      ref={ref}
      className={`relative overflow-hidden border-b border-white/10 py-20 reveal-section ${
        isVisible ? 'is-visible' : ''
      }`}
    >
      <SectionBackdrop imageSrc={backgroundSrc} opacityClass="opacity-40" />

      <div className="relative mx-auto max-w-[1180px] px-6">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div className="lg:max-w-[540px]">
            <div className="flex items-center gap-2 text-xs font-medium text-zinc-400">
              <MessageSquareQuote className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
              <span>04. Testimonials &amp; Endorsements</span>
            </div>
            <h2 className="mt-2 font-editorial text-3xl font-semibold tracking-tight text-white sm:text-4xl [text-wrap:balance]">
              Recommendations from Colleagues &amp; Managers
            </h2>
            <p className="mt-3 max-w-[56ch] text-[15px] leading-relaxed text-zinc-300">
              Direct perspectives from program leads, volunteer directors, and cross-functional
              collaborators on field reliability, visual craft, and operational follow-through.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 self-start lg:flex-nowrap lg:self-auto shrink-0">
            <div
              role="tablist"
              aria-label="Filter endorsements by relationship"
              className="inline-flex flex-wrap items-center gap-1 rounded-lg border border-white/12 bg-zinc-950/75 p-1 backdrop-blur-md"
            >
              {FILTER_OPTIONS.map((option) => {
                const isActive = selectedFilter === option;
                return (
                  <button
                    key={option}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setSelectedFilter(option)}
                    className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-amber-300 cursor-pointer ${
                      isActive
                        ? 'bg-amber-400 text-zinc-950'
                        : 'text-zinc-300 hover:text-white'
                    }`}
                  >
                    {option === 'All' ? 'All Voices' : option}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => setIsFormOpen((prev) => !prev)}
              aria-expanded={isFormOpen}
              className="inline-flex items-center gap-1.5 rounded-md border border-white/20 bg-zinc-950/80 px-3.5 py-2 text-xs font-medium text-white whitespace-nowrap shrink-0 backdrop-blur-md transition-colors hover:border-amber-300 hover:text-amber-200 focus-visible:outline-2 focus-visible:outline-amber-300 cursor-pointer"
            >
              {isFormOpen ? (
                <>
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Close Form</span>
                </>
              ) : (
                <>
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Add Endorsement</span>
                </>
              )}
            </button>
          </div>
        </div>

        {isFormOpen && (
          <form
            onSubmit={handleSubmit}
            className="mt-8 rounded-lg border border-white/15 bg-zinc-950/85 p-6 backdrop-blur-md"
          >
            <div className="flex items-center justify-between gap-4 border-b border-white/10 pb-4">
              <h3 className="text-sm font-semibold text-white">Add Colleague or Manager Endorsement</h3>
              <span className="text-xs text-zinc-400">Saved locally to your portfolio</span>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
              <div>
                <label htmlFor="rec-author" className="block text-xs font-medium text-zinc-300">
                  Full Name
                </label>
                <input
                  id="rec-author"
                  type="text"
                  required
                  value={author}
                  onChange={(e) => setAuthor(e.target.value)}
                  placeholder="Kavita Menon"
                  className="mt-1.5 w-full rounded-md border border-white/15 bg-zinc-900/90 px-3 py-2 text-sm text-white placeholder:text-zinc-500 focus:border-amber-400 focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="rec-role" className="block text-xs font-medium text-zinc-300">
                  Role / Title
                </label>
                <input
                  id="rec-role"
                  type="text"
                  required
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  placeholder="Engineering Manager"
                  className="mt-1.5 w-full rounded-md border border-white/15 bg-zinc-900/90 px-3 py-2 text-sm text-white placeholder:text-zinc-500 focus:border-amber-400 focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="rec-org" className="block text-xs font-medium text-zinc-300">
                  Organization
                </label>
                <input
                  id="rec-org"
                  type="text"
                  required
                  value={organization}
                  onChange={(e) => setOrganization(e.target.value)}
                  placeholder="Ashray Akruti"
                  className="mt-1.5 w-full rounded-md border border-white/15 bg-zinc-900/90 px-3 py-2 text-sm text-white placeholder:text-zinc-500 focus:border-amber-400 focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="rec-rel" className="block text-xs font-medium text-zinc-300">
                  Relationship
                </label>
                <select
                  id="rec-rel"
                  value={relationship}
                  onChange={(e) => setRelationship(e.target.value as TestimonialRelationship)}
                  className="mt-1.5 w-full rounded-md border border-white/15 bg-zinc-900/90 px-3 py-2 text-sm text-white focus:border-amber-400 focus:outline-none"
                >
                  <option value="Manager">Manager</option>
                  <option value="Colleague">Colleague</option>
                  <option value="Program Partner">Program Partner</option>
                </select>
              </div>

              <div>
                <label htmlFor="rec-period" className="block text-xs font-medium text-zinc-300">
                  Year
                </label>
                <input
                  id="rec-period"
                  type="text"
                  value={period}
                  onChange={(e) => setPeriod(e.target.value)}
                  placeholder="2026"
                  className="mt-1.5 w-full rounded-md border border-white/15 bg-zinc-900/90 px-3 py-2 text-sm text-white placeholder:text-zinc-500 focus:border-amber-400 focus:outline-none"
                />
              </div>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-12">
              <div className="lg:col-span-7">
                <label htmlFor="rec-quote" className="block text-xs font-medium text-zinc-300">
                  Recommendation Statement
                </label>
                <textarea
                  id="rec-quote"
                  rows={3}
                  required
                  value={quote}
                  onChange={(e) => setQuote(e.target.value)}
                  placeholder="Describe the context, collaboration, and observable impact..."
                  className="mt-1.5 w-full rounded-md border border-white/15 bg-zinc-900/90 px-3 py-2 text-sm text-white placeholder:text-zinc-500 focus:border-amber-400 focus:outline-none"
                />
              </div>

              <div className="lg:col-span-5">
                <label htmlFor="rec-outcome" className="block text-xs font-medium text-zinc-300">
                  Concrete Outcome
                </label>
                <textarea
                  id="rec-outcome"
                  rows={3}
                  value={outcome}
                  onChange={(e) => setOutcome(e.target.value)}
                  placeholder="e.g., Delivered 150+ press-ready photos in 24h"
                  className="mt-1.5 w-full rounded-md border border-white/15 bg-zinc-900/90 px-3 py-2 text-sm text-white placeholder:text-zinc-500 focus:border-amber-400 focus:outline-none"
                />
              </div>
            </div>

            {formError && (
              <p className="mt-3 text-xs font-medium text-rose-400">{formError}</p>
            )}

            <div className="mt-5 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setIsFormOpen(false)}
                className="rounded-md border border-white/15 px-4 py-2 text-xs font-medium text-zinc-300 hover:text-white cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-md bg-amber-400 px-4 py-2 text-xs font-semibold text-zinc-950 hover:bg-amber-300 cursor-pointer"
              >
                Save Endorsement
              </button>
            </div>
          </form>
        )}

        <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2">
          {filtered.map((item) => (
            <article
              key={item.id}
              data-testid="testimonial-card"
              className="flex flex-col justify-between rounded-lg border border-white/12 bg-zinc-950/75 p-6 backdrop-blur-md transition-colors duration-200 hover:border-white/25 sm:p-7"
            >
              <div>
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-zinc-400">
                  <span className="font-medium text-amber-300">{item.relationship}</span>
                  <span aria-hidden="true">·</span>
                  <span>{item.organization}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">{item.period}</span>
                </div>

                <blockquote className="mt-4 text-[15px] leading-[1.7] text-zinc-200">
                  &ldquo;{item.quote}&rdquo;
                </blockquote>

                {item.outcome && (
                  <p className="mt-4 border-t border-white/10 pt-3.5 text-xs leading-relaxed text-zinc-400">
                    <span className="font-semibold text-zinc-200">Outcome: </span>
                    {item.outcome}
                  </p>
                )}
              </div>

              <div className="mt-6 flex items-center gap-3.5 border-t border-white/10 pt-4">
                <div
                  aria-hidden="true"
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-white/15 bg-white/8 font-editorial text-sm font-semibold text-amber-200"
                >
                  {getInitials(item.author)}
                </div>
                <div className="min-w-0">
                  <div className="truncate text-sm font-semibold text-white">{item.author}</div>
                  <div className="truncate text-xs text-zinc-400">
                    {item.role} · {item.organization}
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
