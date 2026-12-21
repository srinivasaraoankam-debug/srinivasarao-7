import { useState, type FormEvent } from 'react';
import { ArrowUpRight, CheckCircle2, Mail } from 'lucide-react';
import { useRevealOnScroll } from '../hooks/useRevealOnScroll';
import { SectionBackdrop } from './SectionBackdrop';

interface ContactSectionProps {
  name: string;
  email: string;
  linkedinUrl: string;
  backgroundSrc: string;
  onDownloadStatic: () => void;
  isExporting: boolean;
}

export function ContactSection({
  name,
  email,
  linkedinUrl,
  backgroundSrc,
  onDownloadStatic,
  isExporting,
}: ContactSectionProps) {
  const { ref, isVisible } = useRevealOnScroll<HTMLElement>();
  const [senderName, setSenderName] = useState('');
  const [senderEmail, setSenderEmail] = useState('');
  const [message, setMessage] = useState('');
  const [status, setStatus] = useState<'idle' | 'submitting' | 'sent' | 'error'>('idle');
  const [errorMessage, setErrorMessage] = useState('');

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setStatus('submitting');
    setErrorMessage('');

    try {
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: senderName,
          email: senderEmail,
          message,
        }),
      });

      const data = (await response.json()) as { ok?: boolean; error?: string };
      if (!response.ok || !data.ok) {
        throw new Error(data.error || 'Could not send your message.');
      }

      setStatus('sent');
      setSenderName('');
      setSenderEmail('');
      setMessage('');
    } catch (err) {
      setStatus('error');
      setErrorMessage(err instanceof Error ? err.message : 'Something went wrong.');
    }
  }

  return (
    <section
      id="contact"
      ref={ref}
      className={`relative overflow-hidden py-20 reveal-section ${isVisible ? 'is-visible' : ''}`}
    >
      <SectionBackdrop imageSrc={backgroundSrc} opacityClass="opacity-45" positionClass="object-bottom" />

      <div className="relative mx-auto max-w-[1180px] px-6">
        <div className="flex items-center gap-2 text-xs font-medium text-zinc-400">
          <Mail className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
          <span>08. Contact</span>
        </div>
        <h2 className="mt-2 font-editorial text-3xl font-semibold tracking-tight text-white sm:text-4xl [text-wrap:balance]">
          Let’s Work Together
        </h2>

        <div className="mt-10 grid grid-cols-1 gap-12 lg:grid-cols-12">
          <div className="space-y-6 rounded-lg border border-white/12 bg-zinc-950/75 p-6 backdrop-blur-md lg:col-span-5">
            <p className="max-w-[44ch] text-[15.5px] leading-relaxed text-zinc-200">
              Available for full-time opportunities, documentary photography assignments, and
              digital communications projects. Reach out directly or connect on LinkedIn.
            </p>

            <div className="space-y-3 border-t border-white/10 pt-6 text-sm">
              {email && (
                <div className="flex items-center justify-between gap-4">
                  <span className="text-zinc-400">Direct Email</span>
                  <a
                    href={`mailto:${email}`}
                    className="font-medium text-white underline-offset-4 hover:text-amber-300 hover:underline"
                  >
                    {email}
                  </a>
                </div>
              )}

              {linkedinUrl && (
                <div className="flex items-center justify-between gap-4">
                  <span className="text-zinc-400">LinkedIn</span>
                  <a
                    href={linkedinUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 font-medium text-white underline-offset-4 hover:text-amber-300 hover:underline"
                  >
                    <span>Profile</span>
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                </div>
              )}

              <div className="flex items-center justify-between gap-4">
                <span className="text-zinc-400">Portable Site</span>
                <button
                  type="button"
                  onClick={onDownloadStatic}
                  disabled={isExporting}
                  className="font-medium text-amber-300 underline-offset-4 hover:underline cursor-pointer disabled:opacity-50"
                >
                  {isExporting ? 'Generating...' : 'Download Static HTML'}
                </button>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7">
            <form
              onSubmit={handleSubmit}
              className="rounded-lg border border-white/12 bg-zinc-950/80 p-6 backdrop-blur-md sm:p-8"
            >
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <div>
                  <label htmlFor="contact-name" className="block text-xs font-medium text-zinc-300">
                    Your Name
                  </label>
                  <input
                    id="contact-name"
                    type="text"
                    required
                    value={senderName}
                    onChange={(e) => setSenderName(e.target.value)}
                    placeholder="Priya Sharma"
                    className="mt-1.5 w-full rounded-md border border-white/15 bg-zinc-900/90 px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:border-amber-400 focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="contact-email" className="block text-xs font-medium text-zinc-300">
                    Email Address
                  </label>
                  <input
                    id="contact-email"
                    type="email"
                    required
                    value={senderEmail}
                    onChange={(e) => setSenderEmail(e.target.value)}
                    placeholder="priya@company.com"
                    className="mt-1.5 w-full rounded-md border border-white/15 bg-zinc-900/90 px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:border-amber-400 focus:outline-none"
                  />
                </div>
              </div>

              <div className="mt-5">
                <label htmlFor="contact-message" className="block text-xs font-medium text-zinc-300">
                  Message
                </label>
                <textarea
                  id="contact-message"
                  rows={4}
                  required
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder={`Write a brief note to ${name}...`}
                  className="mt-1.5 w-full rounded-md border border-white/15 bg-zinc-900/90 px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:border-amber-400 focus:outline-none"
                />
              </div>

              <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
                <button
                  type="submit"
                  disabled={status === 'submitting'}
                  className="inline-flex items-center justify-center rounded-md bg-amber-400 px-5 py-2.5 text-sm font-semibold text-zinc-950 whitespace-nowrap transition-colors duration-150 hover:bg-amber-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300 disabled:opacity-60 cursor-pointer"
                >
                  {status === 'submitting' ? 'Sending...' : 'Send Message'}
                </button>

                {status === 'sent' && (
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-400">
                    <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                    Inquiry received. Thank you for reaching out.
                  </span>
                )}

                {status === 'error' && (
                  <span className="text-xs font-medium text-rose-400">{errorMessage}</span>
                )}
              </div>
            </form>
          </div>
        </div>
      </div>
    </section>
  );
}
