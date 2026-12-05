import React, { useEffect, useMemo, useRef, useState } from 'react';
import '../styles/tokens.css';
import '../styles/global.css';
import '../styles/waitlist.css';

// PawKeep Austin waitlist (/austin). The page people reach from ads in the demand test.
// One message, one form, saved to Supabase through /api/waitlist with the ad's UTM tags.
// No reviews or testimonials until real customers exist.

const UTM_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content'];

function readTracking() {
  const p = new URLSearchParams(window.location.search);
  const t = {};
  for (const k of UTM_KEYS) t[k] = p.get(k) || undefined;
  t.referrer = document.referrer || undefined;
  t.landing_path = window.location.pathname + window.location.search;
  return t;
}

const STEPS = [
  { n: '1', title: 'Set up your pet in two minutes', body: 'Add vaccine records and your vet’s details. We build a care plan that fits your pet’s age.' },
  { n: '2', title: 'Never miss what’s due', body: 'Vaccines, flea and heartworm prevention, check-ups and grooming, each with a reminder before it’s late.' },
  { n: '3', title: 'Help at your door', body: 'Book a vetted scooper, groomer or trainer, or an independent licensed vet, at member prices.' },
];

const FAQS = [
  { q: 'When does PawKeep launch in Austin?', a: 'We’re opening in the northern suburbs first: Round Rock, Cedar Park, Leander and nearby. Waitlist members hear before anyone else.' },
  { q: 'Is the app really free?', a: 'Yes. Records, reminders and your pet’s care plan are free. You only pay for visits you book or a weekly plan you choose.' },
  { q: 'Do you care for cats too?', a: 'Yes. Cat owners get the free app, and litter care and at-home vet visits are planned for launch.' },
  { q: 'Who are the vets?', a: 'Home vet visits are done by independent, licensed veterinarians. PawKeep books and coordinates; the vet makes every medical decision.' },
  { q: 'Does joining the waitlist cost anything?', a: 'No. Joining is free and there’s no obligation to buy anything.' },
];

function Form() {
  const tracking = useMemo(readTracking, []);
  const [email, setEmail] = useState('');
  const [zip, setZip] = useState('');
  const [pets, setPets] = useState('');
  const [yard, setYard] = useState(false);
  const [company, setCompany] = useState(''); // honeypot
  const [state, setState] = useState('idle'); // idle | sending | done | error
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const doneRef = useRef(null);
  useEffect(() => {
    if (state === 'done') doneRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, [state]);
  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.origin + '/austin?utm_source=referral');
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (!/^\d{5}$/.test(zip)) return setError('Please enter a 5-digit ZIP code.');
    if (!pets) return setError('Please tell us if you have a dog, a cat or both.');
    setState('sending');
    try {
      const r = await fetch('/api/waitlist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, zip, pets, yardInterest: yard, company, ...tracking }),
      });
      const data = await r.json().catch(() => ({}));
      if (!r.ok || !data.ok) throw new Error(data.error || 'Something went wrong. Please try again.');
      setState('done');
    } catch (err) {
      setState('error');
      setError(err.message);
    }
  };

  if (state === 'done') {
    return (
      <div className="wl-card wl-done" role="status" ref={doneRef}>
        <div className="wl-done-icon" aria-hidden="true">✓</div>
        <h2>You’re on the list</h2>
        <p>We’ll email you before PawKeep opens near {zip}. {yard ? 'You’re down for the founding offer on weekly yard care.' : ''}</p>
        <button type="button" className="wl-btn wl-btn-outline" onClick={copyLink}>
          {copied ? 'Link copied. Thanks for sharing!' : 'Copy link for a neighbor'}
        </button>
      </div>
    );
  }

  return (
    <form className="wl-card" onSubmit={submit} noValidate>
      <h2 className="wl-form-title">Join the Austin waitlist</h2>
      <label className="wl-label" htmlFor="wl-email">Email</label>
      <input id="wl-email" className="wl-input" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />

      <label className="wl-label" htmlFor="wl-zip">ZIP code</label>
      <input id="wl-zip" className="wl-input" inputMode="numeric" autoComplete="postal-code" maxLength={5} required value={zip} onChange={(e) => setZip(e.target.value.replace(/\D/g, ''))} placeholder="78664" />

      <fieldset className="wl-fieldset">
        <legend className="wl-label">I have</legend>
        <div className="wl-pets">
          {[['dog', 'A dog'], ['cat', 'A cat'], ['both', 'Both']].map(([v, l]) => (
            <label key={v} className={`wl-pet ${pets === v ? 'is-on' : ''}`}>
              <input type="radio" name="pets" value={v} checked={pets === v} onChange={() => setPets(v)} />
              {l}
            </label>
          ))}
        </div>
      </fieldset>

      <label className="wl-check">
        <input type="checkbox" checked={yard} onChange={(e) => setYard(e.target.checked)} />
        <span>I’d like weekly yard care at the founding-member price</span>
      </label>

      <div className="wl-hp" aria-hidden="true">
        <label htmlFor="wl-company">Company</label>
        <input id="wl-company" tabIndex={-1} autoComplete="off" value={company} onChange={(e) => setCompany(e.target.value)} />
      </div>

      {error ? <p className="wl-error" role="alert">{error}</p> : null}

      <button type="submit" className="wl-btn" disabled={state === 'sending'}>
        {state === 'sending' ? 'Joining…' : 'Join the waitlist'}
      </button>
      <p className="wl-fine">Free to join. We’ll only email you about PawKeep in Austin. Unsubscribe anytime.</p>
    </form>
  );
}

function VisitReport() {
  return (
    <div className="wl-report" aria-label="Example of a PawKeep visit report">
      <div className="wl-report-head">
        <span className="wl-report-dot" aria-hidden="true" />
        <div>
          <strong>Yard care · done 10:42 AM</strong>
          <span>Biscuit · Tuesday weekly visit</span>
        </div>
      </div>
      <ul className="wl-report-list">
        <li><span>Gate closed and latched</span><em>photo</em></li>
        <li><span>Yard cleared, bags taken away</span><em>photo</em></li>
        <li><span>Health note: stool looks normal</span><em>✓</em></li>
      </ul>
      <p className="wl-report-foot">Example report. Sent to your phone after every visit.</p>
    </div>
  );
}

export function WaitlistPage() {
  const formRef = useRef(null);
  const toForm = () => {
    formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    setTimeout(() => document.getElementById('wl-email')?.focus({ preventScroll: true }), 500);
  };

  return (
    <div className="wl">
      <header className="wl-top">
        <a href="/" className="wl-logo">pawkeep</a>
        <button type="button" className="wl-top-cta" onClick={toForm}>Join the waitlist</button>
      </header>

      <section className="wl-hero">
        <div className="wl-hero-text">
          <p className="wl-eyebrow">Coming to North Austin · Round Rock · Cedar Park · Leander</p>
          <h1>Your pet’s whole life, in one free app.</h1>
          <p className="wl-lead">
            Records, vaccine reminders and a care plan for every dog and cat, free. Plus a vetted pro at your door when you want one,
            starting with weekly yard care.
          </p>
          <ul className="wl-ticks">
            <li>Free for every pet owner</li>
            <li>Background-checked pros, photo proof every visit</li>
            <li>Independent licensed vets for home visits</li>
          </ul>
          <img className="wl-hero-img" src="/images/story/dog-grooming.jpg" alt="Golden retriever puppy running across a backyard lawn" />
        </div>
        <div className="wl-hero-form" ref={formRef}>
          <Form />
        </div>
      </section>

      <section className="wl-section">
        <h2 className="wl-h2">How PawKeep works</h2>
        <div className="wl-steps">
          {STEPS.map((s) => (
            <div key={s.n} className="wl-step">
              <span className="wl-step-n">{s.n}</span>
              <h3>{s.title}</h3>
              <p>{s.body}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="wl-section wl-yard">
        <div className="wl-yard-text">
          <p className="wl-eyebrow">PawKeep Weekly</p>
          <h2 className="wl-h2 wl-left">A clean yard every week, with proof.</h2>
          <ul className="wl-bullets">
            <li><strong>The same vetted pro</strong> each week, background-checked before their first visit.</li>
            <li><strong>A photo of the closed gate</strong> after every visit, so you know your dog is safe.</li>
            <li><strong>A quick health note.</strong> Your pro flags anything unusual in your dog’s stool, so you can check with your vet early.</li>
            <li><strong>Skip, pause or cancel</strong> in two taps.</li>
          </ul>
          <p className="wl-price">Planned price from $79 a month for one dog.</p>
        </div>
        <VisitReport />
      </section>

      <section className="wl-section">
        <div className="wl-offer">
          <div>
            <p className="wl-eyebrow wl-eyebrow-light">Founding member offer</p>
            <h2>The first 100 Austin households get their first month half price.</h2>
            <p>Join the waitlist and tick “weekly yard care” to hold your place. No payment now.</p>
          </div>
          <button type="button" className="wl-btn wl-btn-light" onClick={toForm}>Hold my place</button>
        </div>
      </section>

      <section className="wl-section wl-faq">
        <h2 className="wl-h2">Questions</h2>
        {FAQS.map((f) => (
          <details key={f.q} className="wl-q">
            <summary>{f.q}</summary>
            <p>{f.a}</p>
          </details>
        ))}
      </section>

      <footer className="wl-foot">
        <span>© 2026 PawKeep. Prices shown are planned launch prices.</span>
        <a href="/">About PawKeep</a>
      </footer>
    </div>
  );
}

export default WaitlistPage;
