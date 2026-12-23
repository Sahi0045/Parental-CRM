import { Link } from 'react-router-dom'
import './Legal.css'

/* The privacy notice and terms. Public pages, linked from sign-up, the squad page and Become an advisor.
   PRIVACY_CONTACT is the address for privacy questions and data requests (required by India's DPDP Act 2023).
   Until it is filled in, the pages say so plainly instead of showing a made-up address. */
export const COMPANY = 'Jetsetterss'
export const PRIVACY_CONTACT = '' // TODO(owner): the mailbox that answers privacy questions, e.g. privacy@jetsetterss.com
const UPDATED = '24 December 2026'

function Contact() {
  return PRIVACY_CONTACT
    ? <a href={`mailto:${PRIVACY_CONTACT}`}>{PRIVACY_CONTACT}</a>
    : <span className="legal-todo">[privacy contact email to be added]</span>
}

function Shell({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="legal">
      <header className="legal-head">
        <Link to="/sign-in" className="legal-brand" aria-label="Jetsetterss"><span className="legal-mark">j</span>jetsetterss</Link>
        <nav className="t-caption"><Link to="/privacy">Privacy</Link> · <Link to="/terms">Terms</Link></nav>
      </header>
      <main className="legal-body">
        <h1 className="t-heading">{title}</h1>
        <p className="t-caption muted">Last updated {UPDATED}</p>
        {children}
      </main>
    </div>
  )
}

function Privacy() {
  return (
    <Shell title="Privacy notice">
      <p>{COMPANY} plans group trips (Squads) and works with travel advisors. This notice explains what personal data the
        Jetsetterss Advisor Studio website and Android app collect, why, who handles it for us, and your rights under
        India’s Digital Personal Data Protection Act, 2023.</p>

      <h2>What we collect</h2>
      <ul>
        <li><b>Your account:</b> name, email, WhatsApp number, city, the kind of groups you take, and for advisors the UPI ID
          you give us for payouts. Passwords are stored only as a secure hash by our sign-in provider.</li>
        <li><b>Seat holds on a squad page:</b> your name, WhatsApp number and how many people are travelling.</li>
        <li><b>Advisor applications:</b> name, WhatsApp number, city, Instagram handle and group size.</li>
        <li><b>Trip work:</b> enquiries (leads), clients and travellers that our team or advisors add, with names, phone
          numbers, emails, trip dates, quotes, deposit status, messages and tasks.</li>
        <li><b>Email records:</b> which service emails we sent you and whether they were delivered.</li>
      </ul>

      <h2>Why we use it</h2>
      <ul>
        <li>To plan and run trips: holding seats, quoting, collecting deposits and keeping in touch on WhatsApp.</li>
        <li>To run your account: sign-in codes, welcome emails, task and follow-up reminders, and daily summaries.</li>
        <li>To pay advisors their seat bonus.</li>
        <li>To send occasional updates to clients and advisors about trips and the app. You can stop these at any time.</li>
      </ul>
      <p>We use your data with your consent, which you give when you create an account, hold a seat or apply, and to
        provide the service you asked for. We don’t sell personal data and don’t use it for advertising.</p>

      <h2>Who handles it for us</h2>
      <ul>
        <li><b>Supabase</b> stores the data and runs sign-in. Our database is hosted in Mumbai, India.</li>
        <li><b>Resend</b> delivers our emails. Email addresses and message content pass through its servers outside India.</li>
        <li><b>Vercel</b> hosts the website.</li>
      </ul>
      <p>Each processes data only to provide its service to us. Inside Jetsetterss, our team sees trip data; an advisor
        sees only their own leads and the travellers on squads they host.</p>

      <h2>How long we keep it</h2>
      <p>We keep account data while your account is open, and trip records for as long as we need them for the trip,
        payouts and our legal and tax obligations. You can delete your account from your profile at any time; this removes
        your profile and sign-in.</p>

      <h2>Your rights</h2>
      <p>You can ask to see the personal data we hold about you, correct or update it, have it erased, withdraw your consent,
        or nominate someone to act for you. You can update most details yourself in your profile. For anything else, or to
        raise a grievance, write to <Contact />. We reply within 30 days. If you’re not satisfied, you can complain to the
        Data Protection Board of India.</p>

      <h2>Children</h2>
      <p>Accounts are for people aged 18 or over. A parent or guardian should hold seats on behalf of anyone younger.</p>

      <h2>Changes</h2>
      <p>If we change this notice in a way that matters, we’ll tell you by email or in the app before it takes effect.</p>
    </Shell>
  )
}

function Terms() {
  return (
    <Shell title="Terms of use">
      <p>These terms apply to the Jetsetterss Advisor Studio website and Android app, run by {COMPANY}. By creating an
        account or holding a seat you agree to them and to our <Link to="/privacy">privacy notice</Link>.</p>

      <h2>Accounts</h2>
      <ul>
        <li>Give accurate details and keep your sign-in to yourself. You’re responsible for what happens on your account.</li>
        <li>Team access is by invitation. Everyone else who signs up joins as an advisor.</li>
        <li>You must be 18 or over to have an account.</li>
      </ul>

      <h2>Seat holds and trips</h2>
      <ul>
        <li>Holding a seat on a squad page reserves it while we confirm details with you on WhatsApp. It isn’t a booking
          until you pay the deposit we quote.</li>
        <li>Prices, deposits, balance due dates and what each trip includes are set out in the quote for that trip.</li>
        <li>Cancellations and refunds follow the terms in your quote and those of the hotels and transport we book.</li>
      </ul>

      <h2>Advisors</h2>
      <ul>
        <li>Advisors introduce travellers to our squads. The seat bonus, payout day and other programme rules shown in the
          app apply, and we may update them with notice.</li>
        <li>Use travellers’ details only to help them with their trip, and keep them confidential.</li>
        <li>Don’t make promises about trips that their quote doesn’t cover.</li>
      </ul>

      <h2>Acceptable use</h2>
      <p>Don’t misuse the service: no fake seat holds or applications, no spam, no attempts to access data that isn’t
        yours, and nothing unlawful. We may suspend accounts that break these terms.</p>

      <h2>Liability</h2>
      <p>We work to keep the service available and accurate but provide it as it is. To the extent the law allows, we aren’t
        liable for indirect losses, and our liability for the service itself is limited to the amount you paid us for the
        trip concerned. Nothing here limits rights you have by law as a consumer.</p>

      <h2>Law and contact</h2>
      <p>These terms are governed by the laws of India. For questions, write to <Contact />.</p>
    </Shell>
  )
}

export default function Legal({ page }: { page: 'privacy' | 'terms' }) {
  return page === 'privacy' ? <Privacy /> : <Terms />
}
