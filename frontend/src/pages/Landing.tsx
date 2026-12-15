import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, Check } from 'lucide-react';
import { BRAND, Logo } from '../components/ui';
import { ProductPreview } from '../components/marketing/ProductPreview';
import { LANGUAGES } from '../lib/languages';
import { useAuth } from '../store';
import { cn } from '../lib/utils';

const REPO_URL = 'https://github.com/Keshavvw52/ai-powered-code-assistant';

const TOOLS = [
  { name: 'Review', body: 'A letter grade, a score out of 100 and findings for bugs, security, performance and style, each pinned to a line.' },
  { name: 'Explain', body: 'Pick beginner, intermediate or expert. You get an overview, line notes, parameters and time and space complexity.' },
  { name: 'Generate', body: 'Describe a snippet, a function, a module or a whole starter scaffold. Then refine it with follow-up instructions.' },
  { name: 'Tests', body: 'A full test file in the framework your language already uses, covering edge cases and error paths.' },
  { name: 'Docs', body: 'Doc comments in the native format: docstrings, JSDoc, GoDoc, Javadoc, Doxygen, rustdoc.' },
  { name: 'Translate', body: 'Port a file between any two of seven languages, with idiomatic output and notes on choices that don’t map 1:1.' },
  { name: 'Refactor', body: 'Concrete before and after suggestions with complexity, length and nesting metrics. Apply the ones you agree with.' },
];

const FAQ = [
  {
    q: 'Is my code stored?',
    a: 'Only if you are signed in, and only so it shows up in your Activity log: the first 500 characters of what you sent and the response you got back. You can clear it at any time. Nothing is shared or used for anything else.',
  },
  {
    q: 'Does it run my code?',
    a: 'No. Everything is static analysis by the model. Tests are generated for you to run locally with your own toolchain.',
  },
  {
    q: 'Which model is behind it?',
    a: 'Google Gemini 2.5 Flash. It is fast enough that streamed tools start writing within a second or two, and good enough at structured output for the review and refactor reports.',
  },
  {
    q: 'Are there limits?',
    a: 'Up to 20 AI requests a minute per person and 50,000 characters per file. That covers normal use; the limit is there so one tab left on a loop can’t starve everyone else.',
  },
  {
    q: 'Can I trust the review?',
    a: 'Treat it like a sharp colleague who skimmed the file: often right, occasionally confidently wrong. It is a fast first pass, not a replacement for your own reading or your test suite.',
  },
];

export default function Landing() {
  const user = useAuth((s) => s.user);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <div className="min-h-full bg-paper text-ink">
      {/* ── Header ───────────────────────────────────────────────── */}
      <header className={cn('sticky top-0 z-30 border-b bg-paper/90 backdrop-blur transition-colors', scrolled ? 'border-rule' : 'border-transparent')}>
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-5 sm:px-8">
          <Link to="/" aria-label={`${BRAND} home`}><Logo /></Link>
          <nav className="hidden items-center gap-7 text-sm text-ink-muted md:flex">
            <a href="#tools" className="hover:text-ink">Tools</a>
            <a href="#languages" className="hover:text-ink">Languages</a>
            <a href="#faq" className="hover:text-ink">FAQ</a>
            <a href={REPO_URL} target="_blank" rel="noreferrer" className="inline-flex items-center gap-0.5 hover:text-ink">
              GitHub <ArrowUpRight size={13} />
            </a>
          </nav>
          <div className="flex items-center gap-2">
            {user ? (
              <Link to="/app" className="inline-flex h-8 items-center gap-1.5 rounded-md bg-ink px-3 text-sm font-medium text-paper hover:bg-ink-soft">
                Open workspace <ArrowRight size={14} />
              </Link>
            ) : (
              <>
                <Link to="/login" className="hidden h-8 items-center rounded-md px-3 text-sm text-ink-soft hover:text-ink sm:inline-flex">Sign in</Link>
                <Link to="/signup" className="inline-flex h-8 items-center rounded-md bg-ink px-3 text-sm font-medium text-paper hover:bg-ink-soft">Get started</Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* ── Hero ─────────────────────────────────────────────────── */}
      <section className="mx-auto max-w-6xl px-5 pb-16 pt-16 sm:px-8 sm:pt-24">
        <div className="max-w-3xl">
          <p className="mb-5 text-sm text-ink-muted">
            Seven tools, seven languages, one editor in the browser.
          </p>
          <h1 className="text-[40px] font-semibold leading-[1.05] tracking-[-0.035em] sm:text-[58px]">
            A second opinion on your code, before anyone else reads it.
          </h1>
          <p className="mt-6 max-w-2xl text-lg leading-relaxed text-ink-muted">
            Paste a file and run a review, an explanation, a test suite or a translation.
            Results stream in next to your code, and every finding is pinned to the line it&rsquo;s about.
          </p>
          <div className="mt-9 flex flex-wrap items-center gap-3">
            <Link to={user ? '/app' : '/signup'} className="inline-flex h-11 items-center gap-2 rounded-md bg-ink px-5 text-[15px] font-medium text-paper hover:bg-ink-soft">
              {user ? 'Open workspace' : 'Create a free account'} <ArrowRight size={16} />
            </Link>
            {!user && (
              <Link to="/login?demo=1" className="inline-flex h-11 items-center rounded-md border border-rule bg-white px-5 text-[15px] font-medium text-ink-soft hover:border-ink-faint hover:text-ink">
                Try the demo account
              </Link>
            )}
          </div>
          <p className="mt-4 text-xs text-ink-faint">No card, no install. Works with Python, JS, TS, Go, Java, Rust and C++.</p>
        </div>

        <div className="mt-16 sm:mt-20">
          <ProductPreview />
        </div>
      </section>

      {/* ── Tools ────────────────────────────────────────────────── */}
      <section id="tools" className="border-t border-rule">
        <div className="mx-auto max-w-6xl px-5 py-20 sm:px-8 sm:py-24">
          <div className="grid gap-12 lg:grid-cols-[320px_1fr]">
            <div>
              <h2 className="text-3xl font-semibold tracking-[-0.025em]">What&rsquo;s in the workspace</h2>
              <p className="mt-4 leading-relaxed text-ink-muted">
                Each tool works on whatever file is open. Switch between them without losing results,
                and send anything they produce straight into a new tab.
              </p>
            </div>
            <ol className="grid gap-x-10 sm:grid-cols-2">
              {TOOLS.map((tool, i) => (
                <li key={tool.name} className="border-t border-rule py-6">
                  <div className="flex items-baseline gap-3">
                    <span className="font-mono text-xs text-ink-faint">{String(i + 1).padStart(2, '0')}</span>
                    <h3 className="text-[17px] font-semibold tracking-tightish">{tool.name}</h3>
                  </div>
                  <p className="mt-2 pl-8 text-[15px] leading-relaxed text-ink-muted">{tool.body}</p>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      {/* ── Review detail ────────────────────────────────────────── */}
      <section className="border-t border-rule bg-white">
        <div className="mx-auto grid max-w-6xl items-center gap-14 px-5 py-20 sm:px-8 sm:py-24 lg:grid-cols-2">
          <div>
            <h2 className="text-3xl font-semibold tracking-[-0.025em]">Findings you can act on, not an essay.</h2>
            <p className="mt-4 leading-relaxed text-ink-muted">
              Reviews come back as structured data, not a wall of prose. Click a finding and the editor jumps to it.
              Open it up to see why it matters and a suggested fix.
            </p>
            <ul className="mt-8 space-y-3 text-[15px] text-ink-soft">
              {[
                'Severity and category on every finding',
                'Line markers in the editor gutter',
                'Suggested replacement code you can copy',
                'A score to track as you fix things',
              ].map((t) => (
                <li key={t} className="flex items-start gap-3">
                  <Check size={17} className="mt-0.5 shrink-0 text-accent" /> {t}
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-xl border border-rule bg-paper p-5 sm:p-6">
            <div className="flex items-center gap-2 text-xs">
              <span className="rounded bg-sev-error/10 px-1.5 py-0.5 font-medium text-sev-error">Error</span>
              <span className="rounded bg-black/[0.04] px-1.5 py-0.5 text-ink-muted">bug</span>
              <span className="ml-auto font-mono text-ink-faint">utils.py:12</span>
            </div>
            <p className="mt-4 font-medium">average() divides by zero on an empty list</p>
            <p className="mt-2 text-sm leading-relaxed text-ink-muted">
              <code className="rounded bg-black/[0.05] px-1 font-mono text-[13px]">len(values)</code> is 0 for an empty input,
              so the function raises <code className="rounded bg-black/[0.05] px-1 font-mono text-[13px]">ZeroDivisionError</code>.
              Decide what an empty average means for callers and handle it explicitly.
            </p>
            <pre className="mt-4 overflow-x-auto rounded-lg bg-app-bg p-4 font-mono text-[12.5px] leading-relaxed text-[#D6D3CA]">
{`def average(values):
    if not values:
        return 0.0
    return sum(values) / len(values)`}
            </pre>
          </div>
        </div>
      </section>

      {/* ── Languages ────────────────────────────────────────────── */}
      <section id="languages" className="border-t border-rule">
        <div className="mx-auto max-w-6xl px-5 py-20 sm:px-8 sm:py-24">
          <div className="max-w-2xl">
            <h2 className="text-3xl font-semibold tracking-[-0.025em]">Speaks the conventions of each language</h2>
            <p className="mt-4 leading-relaxed text-ink-muted">
              Tests and docs follow what each ecosystem already uses, so the output drops into a real project without rework.
            </p>
          </div>
          <div className="mt-10 overflow-hidden rounded-xl border border-rule bg-white">
            <table className="w-full text-left text-[15px]">
              <thead>
                <tr className="border-b border-rule text-xs text-ink-faint">
                  <th className="px-5 py-3 font-medium">Language</th>
                  <th className="px-5 py-3 font-medium">Tests written with</th>
                  <th className="hidden px-5 py-3 font-medium sm:table-cell">Docs written as</th>
                </tr>
              </thead>
              <tbody>
                {LANGUAGES.map((l) => (
                  <tr key={l.id} className="border-b border-rule last:border-0">
                    <td className="px-5 py-3.5">
                      <span className="inline-flex items-center gap-2.5 font-medium">
                        <span className="h-2 w-2 rounded-full" style={{ background: l.color }} /> {l.label}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 font-mono text-[13px] text-ink-soft">{l.testFramework}</td>
                    <td className="hidden px-5 py-3.5 text-ink-muted sm:table-cell">{l.docFormat}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* ── FAQ ──────────────────────────────────────────────────── */}
      <section id="faq" className="border-t border-rule">
        <div className="mx-auto grid max-w-6xl gap-12 px-5 py-20 sm:px-8 sm:py-24 lg:grid-cols-[320px_1fr]">
          <h2 className="text-3xl font-semibold tracking-[-0.025em]">Questions</h2>
          <div className="divide-y divide-rule border-y border-rule">
            {FAQ.map((item) => (
              <details key={item.q} className="group py-5">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-6 text-[17px] font-medium [&::-webkit-details-marker]:hidden">
                  {item.q}
                  <span className="text-xl font-normal leading-none text-ink-faint transition-transform group-open:rotate-45">+</span>
                </summary>
                <p className="mt-3 max-w-2xl leading-relaxed text-ink-muted">{item.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* ── CTA ──────────────────────────────────────────────────── */}
      <section className="bg-ink text-paper">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-8 px-5 py-16 sm:px-8 md:flex-row md:items-center">
          <div>
            <h2 className="text-3xl font-semibold tracking-[-0.025em]">Paste in something you wrote last week.</h2>
            <p className="mt-2 text-[#B5B1A6]">You&rsquo;ll know within a minute whether it was worth it.</p>
          </div>
          <Link to={user ? '/app' : '/signup'} className="inline-flex h-11 shrink-0 items-center gap-2 rounded-md bg-paper px-5 text-[15px] font-medium text-ink hover:bg-white">
            {user ? 'Open workspace' : 'Get started free'} <ArrowRight size={16} />
          </Link>
        </div>
      </section>

      {/* ── Footer ───────────────────────────────────────────────── */}
      <footer className="border-t border-rule">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-5 py-8 text-sm text-ink-muted sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <Logo className="opacity-80" />
          <div className="flex gap-6">
            <a href="#tools" className="hover:text-ink">Tools</a>
            <a href="#faq" className="hover:text-ink">FAQ</a>
            <a href={REPO_URL} target="_blank" rel="noreferrer" className="hover:text-ink">Source</a>
          </div>
          <span className="text-ink-faint">&copy; {new Date().getFullYear()}</span>
        </div>
      </footer>
    </div>
  );
}
