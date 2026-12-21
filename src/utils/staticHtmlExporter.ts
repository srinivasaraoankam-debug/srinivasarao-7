import { DEFAULT_BACKGROUND_IMAGES, PHOTO_CATALOG } from '../data/defaultPortfolio';
import type { PortfolioProfile } from '../types/portfolio';
import { toDriveDirectThumbnailUrl } from './googleDriveLinks';

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

async function resolveImageAsDataUrl(src: string, driveId?: string): Promise<string> {
  if (src.startsWith('data:')) return src;
  try {
    const response = await fetch(src);
    if (!response.ok) {
      return driveId ? toDriveDirectThumbnailUrl(driveId) : src;
    }
    const blob = await response.blob();
    return await new Promise<string>((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(typeof reader.result === 'string' ? reader.result : src);
      reader.onerror = () => resolve(driveId ? toDriveDirectThumbnailUrl(driveId) : src);
      reader.readAsDataURL(blob);
    });
  } catch {
    return driveId ? toDriveDirectThumbnailUrl(driveId) : src;
  }
}

export async function generateStandaloneHtml(profile: PortfolioProfile): Promise<string> {
  const galleryList =
    profile.galleryImages && profile.galleryImages.length > 0
      ? profile.galleryImages
      : PHOTO_CATALOG;
  const bgList =
    profile.backgroundImages && profile.backgroundImages.length > 0
      ? profile.backgroundImages
      : DEFAULT_BACKGROUND_IMAGES;

  const [heroSrc, aboutSrcs, projectSrcs, gallerySrcs, bgSrcs] = await Promise.all([
    resolveImageAsDataUrl(profile.heroImage.src, profile.heroImage.driveId),
    Promise.all(
      profile.aboutImages
        .slice(0, 2)
        .map((img) => resolveImageAsDataUrl(img.src, img.driveId)),
    ),
    Promise.all(
      (profile.projects || []).map((project) =>
        project.image
          ? resolveImageAsDataUrl(project.image.src, project.image.driveId)
          : Promise.resolve(''),
      ),
    ),
    Promise.all(galleryList.map((img) => resolveImageAsDataUrl(img.src, img.driveId))),
    Promise.all(bgList.map((src) => resolveImageAsDataUrl(src))),
  ]);

  const pickBg = (index: number) => bgSrcs[index % bgSrcs.length] || heroSrc;

  const experienceHtml = profile.experience
    .map(
      (item) => `
      <article class="timeline-row reveal">
        <div class="timeline-meta">
          <div class="mono">${escapeHtml(item.period)}</div>
          ${item.location ? `<div class="muted-sm">${escapeHtml(item.location)}</div>` : ''}
        </div>
        <div class="timeline-body">
          <h3>${escapeHtml(item.role)}</h3>
          <div class="company">${escapeHtml(item.company)}</div>
          <ul>
            ${item.highlights.map((h) => `<li>${escapeHtml(h)}</li>`).join('')}
          </ul>
        </div>
      </article>`,
    )
    .join('');

  const projectsHtml = (profile.projects || [])
    .map((project, idx) => {
      const imgSrc = projectSrcs[idx];
      const liveHref = project.liveUrl === '#studio' ? '#contact' : project.liveUrl || '';
      return `
      <article class="project-card reveal">
        ${
          project.image && imgSrc
            ? `<div class="project-media"><img src="${escapeHtml(imgSrc)}" alt="${escapeHtml(project.image.alt)}" loading="lazy" referrerpolicy="no-referrer" /></div>`
            : ''
        }
        <div class="project-body">
          <div class="project-meta">
            <span class="project-cat">${escapeHtml(project.category)}</span>
            <span aria-hidden="true">&middot;</span>
            <span class="mono">${escapeHtml(project.period)}</span>
          </div>
          <h3>${escapeHtml(project.title)}</h3>
          <p class="project-desc">${escapeHtml(project.description)}</p>
          ${
            project.achievements.length > 0
              ? `<div class="project-achievements">
                  <div class="ach-title">Key Achievements</div>
                  <ul>${project.achievements.map((a) => `<li>${escapeHtml(a)}</li>`).join('')}</ul>
                </div>`
              : ''
          }
          ${
            project.stack.length > 0
              ? `<div class="project-stack">${escapeHtml(project.stack.join(' · '))}</div>`
              : ''
          }
        </div>
        <div class="project-footer">
          ${
            liveHref
              ? `<a href="${escapeHtml(liveHref)}"${liveHref.startsWith('#') ? '' : ' target="_blank" rel="noreferrer"'} class="secondary-link">Live Demo &nearr;</a>`
              : ''
          }
          ${
            project.repoUrl
              ? `<a href="${escapeHtml(project.repoUrl)}" target="_blank" rel="noreferrer" class="secondary-link">Repository &nearr;</a>`
              : ''
          }
        </div>
      </article>`;
    })
    .join('');

  const testimonialsHtml = (profile.testimonials || [])
    .map(
      (item) => `
      <article class="testimonial-card reveal">
        <div class="testimonial-meta">
          <span class="project-cat">${escapeHtml(item.relationship)}</span>
          <span aria-hidden="true">&middot;</span>
          <span>${escapeHtml(item.organization)}</span>
          <span aria-hidden="true">&middot;</span>
          <span class="mono">${escapeHtml(item.period)}</span>
        </div>
        <blockquote>&ldquo;${escapeHtml(item.quote)}&rdquo;</blockquote>
        ${item.outcome ? `<p class="testimonial-outcome"><strong>Outcome:</strong> ${escapeHtml(item.outcome)}</p>` : ''}
        <div class="testimonial-author">
          <strong>${escapeHtml(item.author)}</strong>
          <span>${escapeHtml(item.role)} &middot; ${escapeHtml(item.organization)}</span>
        </div>
      </article>`,
    )
    .join('');

  const galleryHtml = galleryList
    .map(
      (img, idx) => `
      <figure class="gallery-tile reveal">
        <img src="${escapeHtml(gallerySrcs[idx] || img.src)}" alt="${escapeHtml(img.alt)}" loading="lazy" referrerpolicy="no-referrer" />
        <figcaption>
          <div class="gal-cat">${escapeHtml(img.category || 'Photography')}</div>
          <div class="gal-cap">${escapeHtml(img.caption)}</div>
        </figcaption>
      </figure>`,
    )
    .join('');

  const skillsHtml = profile.skillCategories
    .map(
      (cat) => `
      <div class="skill-col reveal">
        <h3>${escapeHtml(cat.category)}</h3>
        <ul>
          ${cat.items.map((skill) => `<li>${escapeHtml(skill)}</li>`).join('')}
        </ul>
      </div>`,
    )
    .join('');

  const educationHtml = profile.education
    .map(
      (edu) => `
      <div class="edu-card reveal">
        <div class="mono">${escapeHtml(edu.period)}</div>
        <h3>${escapeHtml(edu.institution)}</h3>
        <p>${escapeHtml(edu.degree)}${edu.field ? ` · ${escapeHtml(edu.field)}` : ''}</p>
      </div>`,
    )
    .join('');

  const certsHtml = (profile.certifications || [])
    .map(
      (cert) => `
      <div class="edu-card reveal">
        ${cert.year ? `<div class="mono">${escapeHtml(cert.year)}</div>` : ''}
        <h3>${escapeHtml(cert.title)}</h3>
        <p>${escapeHtml(cert.issuer)}</p>
      </div>`,
    )
    .join('');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(profile.name)} — Portfolio</title>
  <meta name="description" content="${escapeHtml(profile.headline)}" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@500;600;700&family=JetBrains+Mono:wght@400;500&family=Plus+Jakarta+Sans:wght@400;500;600&display=swap" rel="stylesheet" />
  <style>
    :root {
      --bg: #090b10;
      --surface: rgba(9, 11, 16, 0.76);
      --ink: #f4f4f5;
      --muted: #d4d4d8;
      --border: rgba(255, 255, 255, 0.12);
      --accent: #fbbf24;
    }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html { scroll-behavior: smooth; font-family: 'Plus Jakarta Sans', system-ui, sans-serif; background: var(--bg); color: var(--ink); }
    body { line-height: 1.65; -webkit-font-smoothing: antialiased; background: var(--bg); color: var(--ink); }
    a { color: inherit; text-decoration: none; }
    .container { max-width: 1160px; margin: 0 auto; padding: 0 24px; position: relative; z-index: 1; }
    header { position: sticky; top: 0; z-index: 40; background: rgba(9, 11, 16, 0.84); backdrop-filter: blur(12px); border-bottom: 1px solid var(--border); }
    .nav-bar { display: flex; align-items: center; justify-content: space-between; gap: 32px; height: 64px; }
    .brand { font-family: 'Cormorant Garamond', Georgia, serif; font-size: 1.35rem; font-weight: 600; white-space: nowrap; color: #fff; }
    nav { display: flex; gap: 28px; font-size: 0.875rem; color: var(--muted); }
    nav a:hover { color: #fff; }
    .cta-btn { display: inline-flex; align-items: center; padding: 9px 18px; background: var(--accent); color: #090b10; font-size: 0.8125rem; font-weight: 600; border-radius: 6px; white-space: nowrap; }
    section { padding: 88px 0; border-bottom: 1px solid var(--border); position: relative; overflow: hidden; }
    .backdrop-img { position: absolute; inset: 0; background-size: cover; background-position: center; opacity: 0.42; pointer-events: none; }
    .backdrop-scrim { position: absolute; inset: 0; background: linear-gradient(180deg, rgba(9,11,16,0.78), rgba(9,11,16,0.68), rgba(9,11,16,0.88)); pointer-events: none; }
    .hero-grid { display: grid; grid-template-columns: 1.05fr 0.95fr; gap: 48px; align-items: stretch; }
    .kicker { font-size: 0.8125rem; font-weight: 500; color: var(--accent); margin-bottom: 16px; }
    h1, h2 { font-family: 'Cormorant Garamond', Georgia, serif; font-weight: 600; line-height: 1.08; letter-spacing: -0.015em; text-wrap: balance; color: #fff; }
    h1 { font-size: clamp(2.5rem, 4.5vw, 3.85rem); margin-bottom: 20px; }
    h2 { font-size: clamp(1.85rem, 3vw, 2.5rem); margin-bottom: 32px; }
    .lead { font-size: 1.0625rem; color: var(--muted); max-width: 52ch; margin-bottom: 28px; }
    .actions { display: flex; flex-wrap: wrap; gap: 16px; align-items: center; margin-bottom: 32px; }
    .secondary-link { font-size: 0.8125rem; font-weight: 500; border-bottom: 1px solid var(--border); padding-bottom: 2px; color: #fff; }
    .meta-line { font-size: 0.8125rem; color: var(--muted); }
    .photo-frame { border: 1px solid var(--border); border-radius: 10px; overflow: hidden; background: var(--surface); display: flex; flex-direction: column; backdrop-filter: blur(10px); }
    .photo-frame img { width: 100%; height: 100%; min-height: 360px; object-fit: cover; display: block; }
    .caption { padding: 12px 16px; font-size: 0.78rem; color: var(--muted); border-top: 1px solid var(--border); }
    .metrics-strip { display: grid; grid-template-columns: repeat(4, 1fr); gap: 24px; margin-top: 48px; padding-top: 32px; border-top: 1px solid var(--border); }
    .metric-label { font-size: 0.75rem; color: #a1a1aa; margin-bottom: 4px; }
    .metric-value { font-size: 0.9375rem; font-weight: 600; color: #fff; }
    .about-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 48px; align-items: start; }
    .about-copy { background: var(--surface); border: 1px solid var(--border); border-radius: 10px; padding: 24px; backdrop-filter: blur(10px); }
    .about-copy p + p { margin-top: 18px; }
    .about-copy p { color: var(--muted); font-size: 1rem; }
    .about-photos { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
    .about-photos .photo-frame img { min-height: 240px; aspect-ratio: 4/3; }
    .timeline-box { background: var(--surface); border: 1px solid var(--border); border-radius: 10px; padding: 0 28px; backdrop-filter: blur(10px); }
    .timeline-row { display: grid; grid-template-columns: 220px 1fr; gap: 32px; padding: 28px 0; border-bottom: 1px solid var(--border); }
    .timeline-row:last-child { border-bottom: none; }
    .mono { font-family: 'JetBrains Mono', monospace; font-size: 0.8rem; color: var(--accent); font-variant-numeric: tabular-nums; }
    .muted-sm { font-size: 0.8rem; color: #a1a1aa; margin-top: 4px; }
    .timeline-body h3 { font-size: 1.125rem; font-weight: 600; margin-bottom: 4px; color: #fff; }
    .company { font-size: 0.9rem; color: #fde68a; font-weight: 500; margin-bottom: 12px; }
    .timeline-body ul { padding-left: 18px; color: var(--muted); font-size: 0.9375rem; }
    .projects-grid, .testimonials-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 28px; }
    .project-card, .testimonial-card { border: 1px solid var(--border); border-radius: 10px; background: var(--surface); overflow: hidden; display: flex; flex-direction: column; backdrop-filter: blur(10px); }
    .testimonial-card { padding: 24px; justify-content: space-between; }
    .testimonial-meta { display: flex; gap: 8px; align-items: center; font-size: 0.78rem; color: #a1a1aa; margin-bottom: 14px; }
    .testimonial-card blockquote { font-size: 0.95rem; color: var(--ink); line-height: 1.7; }
    .testimonial-outcome { margin-top: 14px; padding-top: 12px; border-top: 1px solid var(--border); font-size: 0.8rem; color: var(--muted); }
    .testimonial-author { margin-top: 18px; padding-top: 14px; border-top: 1px solid var(--border); display: flex; flex-direction: column; gap: 2px; font-size: 0.82rem; color: #a1a1aa; }
    .testimonial-author strong { color: #fff; font-size: 0.9rem; }
    .project-media { aspect-ratio: 16/10; overflow: hidden; border-bottom: 1px solid var(--border); }
    .project-media img { width: 100%; height: 100%; object-fit: cover; display: block; }
    .project-body { padding: 24px; flex: 1; display: flex; flex-direction: column; }
    .project-meta { display: flex; gap: 8px; align-items: center; font-size: 0.78rem; color: #a1a1aa; }
    .project-cat { color: var(--accent); font-weight: 500; }
    .project-body h3 { font-family: 'Cormorant Garamond', Georgia, serif; font-size: 1.5rem; font-weight: 600; margin-top: 8px; color: #fff; }
    .project-desc { margin-top: 10px; font-size: 0.9375rem; color: var(--muted); }
    .project-achievements { margin-top: 16px; padding-top: 14px; border-top: 1px solid var(--border); }
    .ach-title { font-size: 0.75rem; font-weight: 600; color: #a1a1aa; margin-bottom: 8px; }
    .project-achievements ul { padding-left: 16px; font-size: 0.875rem; color: var(--muted); }
    .project-stack { margin-top: auto; padding-top: 14px; font-size: 0.78rem; color: #a1a1aa; }
    .project-footer { border-top: 1px solid var(--border); padding: 12px 24px; display: flex; gap: 18px; }
    .gallery-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 16px; }
    .gallery-tile { position: relative; border-radius: 10px; overflow: hidden; border: 1px solid var(--border); aspect-ratio: 4/3; background: #18181b; }
    .gallery-tile img { width: 100%; height: 100%; object-fit: cover; display: block; }
    .gallery-tile figcaption { position: absolute; inset: auto 0 0 0; padding: 16px; background: linear-gradient(to top, rgba(0,0,0,0.88), rgba(0,0,0,0.35), transparent); }
    .gal-cat { font-size: 0.7rem; color: #fde68a; font-weight: 500; }
    .gal-cap { font-size: 0.82rem; color: #ffffff; font-weight: 500; margin-top: 2px; }
    .skills-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 24px; }
    .skill-col { border: 1px solid var(--border); border-radius: 10px; background: var(--surface); padding: 24px; backdrop-filter: blur(10px); }
    .skill-col h3 { font-size: 0.95rem; font-weight: 600; margin-bottom: 14px; color: #fde68a; }
    .skill-col ul { list-style: none; }
    .skill-col li { padding: 8px 0; border-bottom: 1px solid var(--border); font-size: 0.9rem; color: var(--muted); }
    .edu-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 24px; }
    .edu-card { border: 1px solid var(--border); background: var(--surface); border-radius: 8px; padding: 24px; backdrop-filter: blur(10px); }
    .edu-card h3 { font-size: 1.05rem; font-weight: 600; margin: 8px 0 6px; color: #fff; }
    .edu-card p { font-size: 0.9rem; color: var(--muted); }
    .contact-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 48px; }
    .contact-form { display: grid; gap: 16px; background: var(--surface); border: 1px solid var(--border); padding: 28px; border-radius: 10px; backdrop-filter: blur(10px); }
    label { display: block; font-size: 0.8125rem; font-weight: 500; margin-bottom: 6px; color: var(--muted); }
    input, textarea { width: 100%; padding: 10px 12px; border: 1px solid var(--border); border-radius: 6px; font: inherit; font-size: 0.9rem; background: rgba(24, 24, 27, 0.9); color: #fff; }
    footer { padding: 32px 0; font-size: 0.8125rem; color: #a1a1aa; background: #090b10; }
    .footer-inner { display: flex; justify-content: space-between; align-items: center; gap: 16px; flex-wrap: wrap; }
    .reveal { opacity: 0; transform: translateY(12px); transition: opacity 420ms ease, transform 420ms ease; }
    .reveal.visible { opacity: 1; transform: translateY(0); }
    @media (max-width: 900px) {
      .hero-grid, .about-grid, .contact-grid, .skills-grid, .edu-grid, .timeline-row, .projects-grid, .testimonials-grid { grid-template-columns: 1fr; }
      .gallery-grid { grid-template-columns: repeat(2, 1fr); }
      .metrics-strip { grid-template-columns: repeat(2, 1fr); }
      nav { display: none; }
    }
  </style>
</head>
<body>
  <header>
    <div class="container nav-bar">
      <a href="#top" class="brand">${escapeHtml(profile.name)}</a>
      <nav>
        <a href="#about">About</a>
        <a href="#experience">Experience</a>
        <a href="#projects">Projects</a>
        <a href="#testimonials">Endorsements</a>
        <a href="#gallery">Gallery</a>
      </nav>
      <a href="#contact" class="cta-btn">Get in Touch</a>
    </div>
  </header>

  <main id="top">
    <section>
      <div class="backdrop-img" style="background-image: url('${escapeHtml(pickBg(0))}');"></div>
      <div class="backdrop-scrim"></div>
      <div class="container">
        <div class="hero-grid">
          <div>
            <div class="kicker">${escapeHtml(profile.headline)}</div>
            <h1>${escapeHtml(profile.name)}</h1>
            <p class="lead">${escapeHtml(profile.tagline)}</p>
            <div class="actions">
              <a href="#contact" class="cta-btn">Start a Conversation</a>
              ${profile.linkedinUrl ? `<a href="${escapeHtml(profile.linkedinUrl)}" target="_blank" rel="noreferrer" class="secondary-link">LinkedIn Profile &nearr;</a>` : ''}
            </div>
            <div class="meta-line">${escapeHtml(profile.location)}${profile.email ? ` &middot; ${escapeHtml(profile.email)}` : ''}</div>
          </div>
          <div class="photo-frame">
            <img src="${escapeHtml(heroSrc)}" alt="${escapeHtml(profile.heroImage.alt)}" referrerpolicy="no-referrer" />
            <div class="caption">${escapeHtml(profile.heroImage.caption)}</div>
          </div>
        </div>
        <div class="metrics-strip">
          ${profile.summaryMetrics
            .map(
              (m) => `
            <div>
              <div class="metric-label">${escapeHtml(m.label)}</div>
              <div class="metric-value">${escapeHtml(m.value)}</div>
            </div>`,
            )
            .join('')}
        </div>
      </div>
    </section>

    <section id="about">
      <div class="backdrop-img" style="background-image: url('${escapeHtml(pickBg(1))}');"></div>
      <div class="backdrop-scrim"></div>
      <div class="container">
        <h2>About</h2>
        <div class="about-grid">
          <div class="about-copy reveal">
            ${profile.about.map((p) => `<p>${escapeHtml(p)}</p>`).join('')}
          </div>
          <div class="about-photos reveal">
            ${profile.aboutImages
              .slice(0, 2)
              .map(
                (img, idx) => `
              <div class="photo-frame">
                <img src="${escapeHtml(aboutSrcs[idx] || img.src)}" alt="${escapeHtml(img.alt)}" loading="lazy" referrerpolicy="no-referrer" />
                <div class="caption">${escapeHtml(img.caption)}</div>
              </div>`,
              )
              .join('')}
          </div>
        </div>
      </div>
    </section>

    <section id="experience">
      <div class="backdrop-img" style="background-image: url('${escapeHtml(pickBg(2))}');"></div>
      <div class="backdrop-scrim"></div>
      <div class="container">
        <h2>Experience</h2>
        <div class="timeline-box">${experienceHtml}</div>
      </div>
    </section>

    <section id="projects">
      <div class="backdrop-img" style="background-image: url('${escapeHtml(pickBg(3))}');"></div>
      <div class="backdrop-scrim"></div>
      <div class="container">
        <h2>Selected Projects &amp; Case Studies</h2>
        <div class="projects-grid">${projectsHtml}</div>
      </div>
    </section>

    <section id="testimonials">
      <div class="backdrop-img" style="background-image: url('${escapeHtml(pickBg(4))}');"></div>
      <div class="backdrop-scrim"></div>
      <div class="container">
        <h2>Testimonials &amp; Endorsements</h2>
        <div class="testimonials-grid">${testimonialsHtml}</div>
      </div>
    </section>

    <section id="gallery">
      <div class="backdrop-img" style="background-image: url('${escapeHtml(pickBg(5))}');"></div>
      <div class="backdrop-scrim"></div>
      <div class="container">
        <h2>Community Stories &amp; Small Animals</h2>
        <div class="gallery-grid">${galleryHtml}</div>
      </div>
    </section>

    <section id="skills">
      <div class="backdrop-img" style="background-image: url('${escapeHtml(pickBg(6))}');"></div>
      <div class="backdrop-scrim"></div>
      <div class="container">
        <h2>Capabilities &amp; Skills</h2>
        <div class="skills-grid">${skillsHtml}</div>
      </div>
    </section>

    <section id="education">
      <div class="backdrop-img" style="background-image: url('${escapeHtml(pickBg(1))}');"></div>
      <div class="backdrop-scrim"></div>
      <div class="container">
        <h2>Education &amp; Credentials</h2>
        <div class="edu-grid">${educationHtml}${certsHtml}</div>
      </div>
    </section>

    <section id="contact" style="border-bottom: none;">
      <div class="backdrop-img" style="background-image: url('${escapeHtml(pickBg(0))}');"></div>
      <div class="backdrop-scrim"></div>
      <div class="container">
        <h2>Contact</h2>
        <div class="contact-grid">
          <div class="reveal">
            <p class="lead">Open to thoughtful collaborations, documentary photography assignments, and digital product roles.</p>
            ${profile.email ? `<p style="margin-bottom: 10px;">Email: <a href="mailto:${escapeHtml(profile.email)}" class="secondary-link">${escapeHtml(profile.email)}</a></p>` : ''}
            ${profile.linkedinUrl ? `<p>LinkedIn: <a href="${escapeHtml(profile.linkedinUrl)}" target="_blank" rel="noreferrer" class="secondary-link">View Profile &nearr;</a></p>` : ''}
          </div>
          <form class="contact-form reveal" onsubmit="event.preventDefault(); const msg = document.getElementById('form-status'); msg.textContent = 'Thank you — opening your mail client.'; window.location.href = 'mailto:${escapeHtml(profile.email)}?subject=' + encodeURIComponent('Portfolio Inquiry from ' + this.name.value) + '&body=' + encodeURIComponent(this.message.value);">
            <div>
              <label for="c-name">Name</label>
              <input id="c-name" name="name" type="text" required placeholder="Your full name" />
            </div>
            <div>
              <label for="c-email">Email</label>
              <input id="c-email" name="email" type="email" required placeholder="you@company.com" />
            </div>
            <div>
              <label for="c-msg">Message</label>
              <textarea id="c-msg" name="message" rows="4" required placeholder="Share a brief note about your project or role..."></textarea>
            </div>
            <button type="submit" class="cta-btn" style="justify-content:center; cursor:pointer; border:none;">Send Message</button>
            <div id="form-status" class="muted-sm"></div>
          </form>
        </div>
      </div>
    </section>
  </main>

  <footer>
    <div class="container footer-inner">
      <span>&copy; ${new Date().getFullYear()} ${escapeHtml(profile.name)}</span>
      <span>${escapeHtml(profile.location)}</span>
    </div>
  </footer>

  <script>
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 });
    document.querySelectorAll('.reveal').forEach((el) => observer.observe(el));
  </script>
</body>
</html>`;
}
