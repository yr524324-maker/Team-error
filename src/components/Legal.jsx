import { useEffect, useRef, useState } from 'react';
import { resetState } from '../services/api.js';
import { isBackendConfigured } from '../services/supabaseClient.js';

const OWNER = { name: 'YASH RAJPUT', email: 'yashrajput6989@gmail.com' };
const KEY = 'errorhere-notice-v1';
const where = isBackendConfigured ? 'in this browser and in the guild database (Supabase)' : 'only in this browser';

const PAGES = {
  Privacy: [
    `What we store: in-game name, game UID, role, rank, join date, and the reports, wishes, votes and replies you post. It is kept ${where}.`,
    'Why: to run the guild roster and answer member requests. We don’t sell it or use it for ads.',
    'Anonymous reports hide your name in the app. The report is still linked to your member record, and the Guild Leader can see who sent it.',
    'It stays until you or the Leader delete it. Ask us to see, correct or delete your data.',
  ],
  Terms: [
    'Be respectful. No abuse, fake reports, or other people’s private details.',
    'The Guild Leader may remove content or members that break these rules.',
    'This is a volunteer guild tool, offered as is. It is not affiliated with or endorsed by any game publisher.',
  ],
  'Fees and refunds': ['Using this site is free. It takes no payments, so there is nothing to refund.'],
  Cookies: [
    'We set no advertising or analytics cookies. Browser storage keeps your guild data and remembers that you read the notice. The site needs both to work.',
  ],
  Contact: [`Developed by ${OWNER.name}. Ye app Yash Rajput ne banayi hai. Email ${OWNER.email} for privacy requests and complaints.`],
};

export default function Legal() {
  const [page, setPage] = useState(null);
  const [seen, setSeen] = useState(() => {
    try { return localStorage.getItem(KEY) === '1'; } catch { return false; }
  });
  const [ok, setOk] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    if (page && !ref.current.open) ref.current.showModal();
  }, [page]);

  const accept = () => {
    try { localStorage.setItem(KEY, '1'); } catch { /* storage blocked */ }
    setSeen(true);
  };
  const [confirming, setConfirming] = useState(false);
  const erase = () => {
    if (!confirming) return setConfirming(true);
    resetState();
    try { localStorage.removeItem(KEY); } catch { /* storage blocked */ }
    window.location.reload();
  };
  const link = 'underline underline-offset-4 hover:text-white';

  return (
    <>
      <nav aria-label="Legal" className="mt-4 flex flex-wrap justify-center gap-4 text-sm text-zinc-300">
        {Object.keys(PAGES).map((p) => (
          <button key={p} type="button" className={link} onClick={() => setPage(p)}>{p}</button>
        ))}
      </nav>

      <dialog ref={ref} onClose={() => { setPage(null); setConfirming(false); }} aria-labelledby="legal-title"
        className="w-[min(34rem,92vw)] rounded-2xl border border-white/20 bg-panel p-6 text-zinc-200 backdrop:bg-black/70">
        <h2 id="legal-title" className="font-display text-xl font-bold">{page}</h2>
        {(PAGES[page] || []).map((t) => <p key={t} className="mt-3 text-sm leading-relaxed">{t}</p>)}
        {page === 'Privacy' && (
          <div className="mt-4 flex flex-wrap gap-2">
            <button type="button" className="btn-ghost" onClick={erase}>
              {confirming ? 'Press again to erase' : 'Erase data on this device'}
            </button>
          </div>
        )}
        <button type="button" className="btn-ghost mt-5" onClick={() => ref.current.close()}>Close</button>
      </dialog>

      {!seen && (
        <section aria-label="Before you start"
          className="fixed inset-x-3 bottom-20 z-50 mx-auto max-w-xl rounded-2xl border border-white/20 bg-panel p-4 text-sm text-zinc-200 shadow-2xl md:bottom-4">
          <p>
            This site stores guild data {where}. No ads or tracking.{' '}
            <button type="button" className={link} onClick={() => setPage('Privacy')}>Read the privacy policy</button>
          </p>
          <label className="mt-3 flex gap-2">
            <input type="checkbox" checked={ok} onChange={(e) => setOk(e.target.checked)} />
            I am 18 or older, or my parent or guardian agrees to my using this.
          </label>
          <button type="button" className="btn-primary mt-3" disabled={!ok} onClick={accept}>Continue</button>
        </section>
      )}
    </>
  );
}
