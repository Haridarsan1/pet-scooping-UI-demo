// POST /api/waitlist — saves one Austin waitlist sign-up to Supabase.
// Runs on Vercel as a serverless function. Needs two environment variables in Vercel:
//   SUPABASE_URL               e.g. https://abcd1234.supabase.co
//   SUPABASE_SERVICE_ROLE_KEY  Supabase > Project Settings > API > service_role (keep secret)
// The key never reaches the browser: the page posts here, and only this function talks to the database.

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const ZIP = /^\d{5}$/;
const PETS = new Set(['dog', 'cat', 'both']);

const clip = (v, n) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, n) : null);

/** Checks and cleans the posted fields. Returns { row } or { error }. Exported for tests. */
export function validate(body) {
  const b = body && typeof body === 'object' ? body : {};
  const email = clip(b.email, 254)?.toLowerCase();
  const zip = clip(b.zip, 5);
  const pets = clip(b.pets, 4);
  if (!email || !EMAIL.test(email)) return { error: 'Please enter a valid email address.' };
  if (!zip || !ZIP.test(zip)) return { error: 'Please enter a 5-digit ZIP code.' };
  if (!pets || !PETS.has(pets)) return { error: 'Please tell us if you have a dog, a cat or both.' };
  return {
    row: {
      email,
      zip,
      pets,
      yard_interest: b.yardInterest === true,
      utm_source: clip(b.utm_source, 100),
      utm_medium: clip(b.utm_medium, 100),
      utm_campaign: clip(b.utm_campaign, 150),
      utm_content: clip(b.utm_content, 150),
      referrer: clip(b.referrer, 500),
      landing_path: clip(b.landing_path, 200),
    },
  };
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }

  let body = req.body;
  if (typeof body === 'string') {
    try { body = JSON.parse(body); } catch { body = {}; }
  }

  // Honeypot: a hidden field people never fill. Bots do; pretend it worked and save nothing.
  if (body && typeof body.company === 'string' && body.company.trim() !== '') {
    return res.status(200).json({ ok: true });
  }

  const { row, error } = validate(body);
  if (error) return res.status(400).json({ ok: false, error });

  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    console.error('waitlist: SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY is not set');
    return res.status(500).json({ ok: false, error: 'Sign-up is not available right now. Please try again later.' });
  }

  row.user_agent = clip(req.headers?.['user-agent'], 300);

  try {
    const r = await fetch(`${url.replace(/\/$/, '')}/rest/v1/waitlist`, {
      method: 'POST',
      headers: {
        apikey: key,
        Authorization: `Bearer ${key}`,
        'Content-Type': 'application/json',
        Prefer: 'return=minimal',
      },
      body: JSON.stringify(row),
    });
    // 409 = this email is already on the list. That is fine for the person signing up.
    if (r.ok || r.status === 409) return res.status(200).json({ ok: true });
    console.error('waitlist: Supabase insert failed', r.status, await r.text());
    return res.status(502).json({ ok: false, error: 'Something went wrong. Please try again.' });
  } catch (e) {
    console.error('waitlist: Supabase request error', e);
    return res.status(502).json({ ok: false, error: 'Something went wrong. Please try again.' });
  }
}
