'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';

const btn = 'rounded-xl border px-4 py-2 text-sm transition disabled:opacity-40';

async function post(url: string, body: unknown) {
  await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
}

export function FlagActions({ ids }: { ids: number[] }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  return (
    <div className="mt-3 flex flex-wrap gap-2">
      <button
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          await post('/api/admin/flags', { ids, status: 'done' });
          router.refresh();
        }}
        className={`${btn} home-gold-fill font-bold`}
      >
        Handled
      </button>
      <span className="self-center text-xs text-[#a99a92]">To change the question itself, tell Claude in the project chat.</span>
    </div>
  );
}

export function DraftActions({ id }: { id: number }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const set = async (status: string) => {
    setBusy(true);
    await post('/api/admin/drafts', { id, status });
    router.refresh();
  };
  return (
    <div className="mt-3 flex gap-2">
      <button disabled={busy} onClick={() => set('approved')} className={`${btn} home-gold-fill font-bold`}>Approve</button>
      <button disabled={busy} onClick={() => set('rejected')} className={`${btn} border-[#33252c] text-[#a99a92]`}>Reject</button>
    </div>
  );
}

// Paste a batch Claude wrote (a JSON list) to queue it for review.
export function ImportBatch() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');
  const [error, setError] = useState<string | null>(null);
  if (!open)
    return (
      <button onClick={() => setOpen(true)} className={`${btn} mt-3 border-[var(--home-gold)] text-[#fff3d0]`}>
        + Paste a batch
      </button>
    );
  return (
    <div className="mt-3">
      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        rows={6}
        placeholder='[{"pack":"Food","prompt":"Which has more calories?","a":"Avocado","b":"Banana","answer":"a","source":"https://…"}]'
        className="w-full rounded-xl border border-[#33252c] bg-transparent p-3 font-mono text-sm outline-none focus:border-[var(--home-gold)]"
      />
      {error && <p className="text-sm text-[#ff8a7a]">{error}</p>}
      <button
        onClick={async () => {
          try {
            const drafts = JSON.parse(text);
            if (!Array.isArray(drafts)) throw new Error();
            await post('/api/admin/drafts', { drafts });
            setText('');
            setOpen(false);
            router.refresh();
          } catch {
            setError('That isn’t a JSON list of questions.');
          }
        }}
        className={`${btn} home-gold-fill mt-2 font-bold`}
      >
        Add for review
      </button>
    </div>
  );
}

export function RevertActions({ id, done }: { id: number; done: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const go = async (since: boolean) => {
    if (since && !confirm('Undo this change and every change after it?')) return;
    setBusy(true);
    await post('/api/admin/history', { id, since });
    router.refresh();
  };
  if (done) return <span className="text-xs text-[#a99a92]">Undone</span>;
  return (
    <div className="flex shrink-0 gap-2">
      <button disabled={busy} onClick={() => go(false)} className={`${btn} border-[#33252c] text-[#f6eee6]`}>Undo</button>
      <button disabled={busy} onClick={() => go(true)} className={`${btn} border-[#ff8a7a66] text-[#ff8a7a]`}>Undo this and everything after</button>
    </div>
  );
}
