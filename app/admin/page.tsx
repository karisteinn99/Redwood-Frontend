import Link from 'next/link';

import { hasPassword, isAdmin } from '@/lib/admin/auth';
import { hasDb, listDrafts, listFlags, listLog, type FlagRow } from '@/lib/admin/store';
import { VERSUS_PACKS } from '@/games/party-night/content';

import { DraftActions, FlagActions, ImportBatch, RevertActions } from './actions';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Admin · go Home Games' };

const KIND: Record<string, string> = {
  flag: 'Flagged by a player',
  flip: 'Host flipped the answer',
  swap: 'Host swapped the question',
  replay: 'Host replayed the minigame',
  restart: 'Host restarted the minigame',
  places: 'Host set the places by hand',
};
const MINI: Record<string, string> = { versus: 'Two Doors', closest: 'Closest Guess', 'quick-tap': 'Quick Tap', 'same-pick': 'Same Pick' };

const shell = (children: React.ReactNode) => (
  <main className="min-h-screen bg-[#110b0e] px-5 py-8 font-[family-name:var(--font-read)] text-[#f6eee6]">
    <div className="mx-auto max-w-5xl">{children}</div>
  </main>
);
const H = ({ children }: { children: React.ReactNode }) => (
  <h1 className="neon-yellow font-[family-name:var(--font-roman)] text-3xl font-bold tracking-[0.15em]">{children}</h1>
);
const card = 'rounded-2xl border border-[#33252c] bg-[#1b1317] p-4';

// Flags about the same question (or the same kind of minigame fix) go together.
function group(flags: FlagRow[]) {
  const map = new Map<string, FlagRow[]>();
  for (const f of flags) {
    const key = f.question?.prompt ? `q:${f.question.prompt}` : `m:${f.mini}:${f.kind}:${f.room}:${f.round}`;
    map.set(key, [...(map.get(key) ?? []), f]);
  }
  // Fixes outrank plain flags, then the most flagged first.
  const weight = (fs: FlagRow[]) => fs.length + (fs.some((f) => f.kind !== 'flag') ? 100 : 0);
  return [...map.values()].sort((a, b) => weight(b) - weight(a));
}

export default async function Admin({ searchParams }: { searchParams: Promise<{ tab?: string; wrong?: string }> }) {
  const { tab = 'inbox', wrong } = await searchParams;
  if (!hasPassword())
    return shell(
      <>
        <H>Admin</H>
        <p className="mt-4 text-[#a99a92]">Set ADMIN_PASSWORD in Vercel (Settings → Environment Variables), redeploy, and come back.</p>
      </>
    );
  if (!(await isAdmin()))
    return shell(
      <form action="/api/admin/login" method="post" className="mx-auto mt-24 flex max-w-xs flex-col gap-3 text-center">
        <H>Admin</H>
        {/* Username field so password managers (Safari, Chrome, 1Password) offer to save it. */}
        <input name="username" type="text" autoComplete="username" defaultValue="admin" readOnly tabIndex={-1} aria-hidden className="sr-only" />
        <input name="password" type="password" autoComplete="current-password" required autoFocus placeholder="Password" className="rounded-xl border border-[#33252c] bg-transparent px-4 py-3 text-lg outline-none focus:border-[var(--home-gold)]" />
        {wrong && <p className="text-sm text-[#ff8a7a]">That’s not it.</p>}
        <button className="home-gold-fill rounded-xl py-3 text-lg font-bold">Sign in</button>
      </form>
    );
  if (!hasDb())
    return shell(
      <>
        <H>Admin</H>
        <p className="mt-4 text-[#a99a92]">DATABASE_URL isn’t set in Vercel, so there’s nowhere to keep flags yet.</p>
      </>
    );

  const [flags, drafts, history] = await Promise.all([listFlags('open'), listDrafts(), listLog()]);
  const review = drafts.filter((d) => d.status === 'review');
  const approved = drafts.filter((d) => d.status === 'approved');
  const groups = group(flags);
  const flagCount = (prompt: string) => flags.filter((f) => f.question?.prompt === prompt).length;
  const tabs = [
    ['inbox', `Needs you · ${groups.length}`],
    ['batch', `New batch · ${review.length}`],
    ['all', 'All questions'],
    ['history', 'History'],
  ];

  return shell(
    <>
      <div className="flex flex-wrap items-center gap-4">
        <H>Admin</H>
        <nav className="flex flex-wrap gap-2">
          {tabs.map(([id, label]) => (
            <Link
              key={id}
              href={`/admin?tab=${id}`}
              className={`rounded-xl border px-4 py-2 text-sm ${tab === id ? 'border-[var(--home-gold)] text-[#fff3d0] shadow-[0_0_10px_#ffc43d55]' : 'border-[#33252c] text-[#a99a92]'}`}
            >
              {label}
            </Link>
          ))}
        </nav>
      </div>

      {tab === 'inbox' && (
        <div className="mt-6 space-y-3">
          {groups.length === 0 && <p className="text-[#a99a92]">Nothing needs you. Fixes and flags from games land here.</p>}
          {groups.map((fs) => {
            const f = fs[0];
            const q = fs.find((x) => x.question)?.question;
            return (
              <div key={f.id} className={card}>
                <p className="text-sm text-[#a99a92]">
                  {MINI[f.mini ?? ''] ?? f.mini} · {fs.length > 1 ? `${fs.length} reports` : KIND[f.kind] ?? f.kind}
                  {f.room ? ` · room ${f.room}` : ''} · {new Date(f.created_at).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })}
                </p>
                {q ? (
                  <>
                    <p className="mt-1 text-lg font-bold">{q.prompt}</p>
                    <p className="text-sm text-[#a99a92]">
                      {q.a} / {q.b} · game now says <b className="text-[#f6eee6]">{q.answer}</b>
                      {q.pack ? ` · pack ${q.pack}` : ''}
                    </p>
                  </>
                ) : (
                  <p className="mt-1 text-lg font-bold">Round {f.round ?? '?'}</p>
                )}
                <ul className="mt-2 space-y-1">
                  {fs.map((x) => (
                    <li key={x.id} className="text-sm">
                      <span className="text-[#a99a92]">{KIND[x.kind] ?? x.kind}</span>
                      {x.reason && <span className="ml-2 rounded-full border border-[#ff8a7a66] px-2 text-[#ff8a7a]">{x.reason}</span>}
                      {x.note && <span className="ml-2 italic">“{x.note}”</span>}
                    </li>
                  ))}
                </ul>
                <FlagActions ids={fs.map((x) => x.id)} />
              </div>
            );
          })}
        </div>
      )}

      {tab === 'batch' && (
        <div className="mt-6 space-y-3">
          <div className={card}>
            <p className="font-[family-name:var(--font-roman)] text-lg font-bold text-[#fff3d0]">How to get a new batch</p>
            <p className="mt-1 text-sm text-[#a99a92]">
              Ask Claude in the project chat, e.g. “20 Two Doors questions about food, with sources”. They arrive here to approve or reject.
              Approved ones go into the game with the next update ({approved.length} waiting).
            </p>
            <ImportBatch />
          </div>
          {review.length === 0 && <p className="text-[#a99a92]">No questions waiting for review.</p>}
          {review.map((d) => (
            <div key={d.id} className={card}>
              <p className="text-sm text-[#a99a92]">
                {MINI[d.mini] ?? d.mini}
                {d.pack ? ` · ${d.pack}` : ''}
              </p>
              <p className="mt-1 text-lg font-bold">{d.prompt}</p>
              <p className="text-sm">
                <span className={d.answer === 'a' ? 'text-[#2fe0c0]' : 'text-[#a99a92]'}>I {d.a}{d.a_value ? ` (${d.a_value})` : ''}</span>
                {' · '}
                <span className={d.answer === 'b' ? 'text-[#2fe0c0]' : 'text-[#a99a92]'}>II {d.b}{d.b_value ? ` (${d.b_value})` : ''}</span>
              </p>
              {d.source && (
                <a href={d.source} target="_blank" rel="noreferrer" className="text-sm text-[#a99a92] underline decoration-dotted">
                  {d.source}
                </a>
              )}
              {d.note && <p className="mt-1 border-l-2 border-[var(--home-gold)] pl-2 text-sm italic">{d.note}</p>}
              <DraftActions id={d.id} />
            </div>
          ))}
        </div>
      )}

      {tab === 'history' && (
        <div className="mt-6 space-y-3">
          <p className="text-sm text-[#a99a92]">
            Every change made here is kept, and nothing is ever deleted. If someone gets in, find their first change and press
            “Undo this and everything after”. The questions in the game itself can only change through an update on GitHub.
          </p>
          {history.length === 0 && <p className="text-[#a99a92]">No changes yet.</p>}
          {history.map((h) => (
            <div key={h.id} className={`${card} flex flex-wrap items-center justify-between gap-3 ${h.reverted_at ? 'opacity-50' : ''}`}>
              <div className="min-w-0">
                <p className="text-sm text-[#a99a92]">{new Date(h.created_at).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })}</p>
                <p className="font-bold">{h.summary}</p>
              </div>
              <RevertActions id={h.id} done={!!h.reverted_at} />
            </div>
          ))}
        </div>
      )}

      {tab === 'all' && (
        <div className="mt-6 space-y-6">
          {VERSUS_PACKS.map((p) => (
            <section key={p.name}>
              <h2 className="font-[family-name:var(--font-roman)] text-xl font-bold text-[#fff3d0]">Two Doors · {p.name} · {p.questions.length}</h2>
              <div className="mt-2 overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="text-left text-[#a99a92]">
                    <tr><th className="p-2 font-normal">Question</th><th className="p-2 font-normal">Answer</th><th className="p-2 font-normal">Flags</th></tr>
                  </thead>
                  <tbody>
                    {[...p.questions]
                      .sort((x, y) => flagCount(y.prompt) - flagCount(x.prompt))
                      .map((q) => (
                        <tr key={q.prompt + q.a.label} className={`border-t border-[#22181d] ${flagCount(q.prompt) ? 'bg-[#2a1518]' : ''}`}>
                          <td className="p-2">{q.prompt} <span className="text-[#a99a92]">{q.a.label} / {q.b.label}</span></td>
                          <td className="p-2">{q[q.answer].label}{q[q.answer].value ? <span className="text-[#a99a92]"> · {q[q.answer].value}</span> : null}</td>
                          <td className="p-2">{flagCount(q.prompt) || ''}</td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </section>
          ))}
          <p className="text-sm text-[#a99a92]">Closest Guess uses dot fields made on the fly, and Quick Tap has no questions.</p>
        </div>
      )}
    </>
  );
}
