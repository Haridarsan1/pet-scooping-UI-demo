import React from 'react';
import { createRoot } from 'react-dom/client';
import { inject } from '@vercel/analytics';
import PawKeepLanding from './PawKeepLanding.jsx';
import WaitlistPage from './pages/WaitlistPage.jsx';

// Page views for the demand test (sign-ups ÷ visits). Free in Vercel: Project > Analytics > Enable.
inject();

// Two pages: the brand site at "/" and the Austin waitlist for ad traffic at "/austin".
const path = window.location.pathname.replace(/\/+$/, '').toLowerCase();
const isWaitlist = path === '/austin';

if (isWaitlist) {
  document.title = 'PawKeep Austin | Free pet-care app + weekly yard care';
  document.querySelector('meta[name="description"]')?.setAttribute(
    'content',
    'Your pet’s whole life in one free app: records, vaccine reminders and a care plan. Weekly yard care with photo proof is coming to North Austin, Round Rock, Cedar Park and Leander. Join the waitlist.'
  );
}

createRoot(document.getElementById('root')).render(
  <React.StrictMode>{isWaitlist ? <WaitlistPage /> : <PawKeepLanding />}</React.StrictMode>
);
