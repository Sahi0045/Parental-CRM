import { Link } from 'react-router-dom'

/* ONE OS privacy notice and terms. Public pages, linked from sign-in, sign-up, invitations and Settings.
   ONE OS serves four businesses (NivixPe, Jetsetterss, Vimex, Dine Space), so the organisation that runs it and the
   mailbox for privacy requests (required by India's DPDP Act 2023) must be filled in by the owner. Until then the
   pages say so plainly instead of naming a made-up company or address. */
export const OPERATOR = ''        // TODO(owner): legal entity that runs ONE OS, e.g. "NivixPe Technologies Pvt Ltd"
export const PRIVACY_CONTACT = '' // TODO(owner): mailbox that answers privacy questions and data requests
const UPDATED = '24 December 2026'

const Todo = ({ children }: { children: string }) => <mark className="legal-todo">[{children}]</mark>
const Operator = () => (OPERATOR ? <>{OPERATOR}</> : <Todo>company that runs ONE OS — to be added</Todo>)
const Contact = () => (PRIVACY_CONTACT ? <a href={`mailto:${PRIVACY_CONTACT}`}>{PRIVACY_CONTACT}</a> : <Todo>privacy contact email — to be added</Todo>)

function Shell({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="legal">
      <header className="legal-head">
        <Link to="/welcome" className="legal-brand" aria-label="ONE OS"><span className="legal-mark">1</span>ONE OS</Link>
        <nav className="t-cap"><Link to="/privacy">Privacy</Link> · <Link to="/terms">Terms</Link></nav>
      </header>
      <main className="legal-body">
        <h1 className="t-heading">{title}</h1>
        <p className="t-cap muted">Last updated {UPDATED}</p>
        {children}
      </main>
    </div>
  )
}

export function Privacy() {
  return (
    <Shell title="Privacy notice">
      <p>ONE OS is the shared workspace for NivixPe, Jetsetterss, Vimex and Dine Space, run by <Operator />. This notice
        explains what personal data the ONE OS website and Android app collect, why, who handles it for us, and your rights
        under India’s Digital Personal Data Protection Act, 2023.</p>

      <h2>What we collect</h2>
      <ul>
        <li><b>Your account:</b> name, email address and password. Passwords are stored only as a secure hash by our
          sign-in provider. The same account also works in the Jetsetterss studio.</li>
        <li><b>Your profile, if you fill it in:</b> job title, phone number, city, a short bio, and your settings (theme,
          start page, which emails you want).</li>
        <li><b>Your access:</b> which businesses you belong to and your role in each, and invitations sent to your email.</li>
        <li><b>Work you and your team add:</b> tasks, approvals, calendar events, inbox threads and messages, contacts,
          projects, document names, and each business’s records (for example investors, partners, drivers, customers,
          restaurants and invoices). These can include names, email addresses and phone numbers of people outside ONE OS.</li>
        <li><b>Your personal space:</b> goals, journal entries, trips and personal contacts. Only you can see these.</li>
        <li><b>ONE AI:</b> the questions you type and the answers shown, saved so you can see them again. They are not sent
          to an outside AI service.</li>
        <li><b>Security and email records:</b> when you sign in, the kind of device (for the sign-in alert email), an audit
          trail of approvals and access changes, and which emails ONE OS sent and whether they were delivered.</li>
      </ul>

      <h2>Why we use it</h2>
      <ul>
        <li>To run ONE OS for your team: show each person the businesses they belong to, route approvals and tasks, and
          keep the calendar and inbox in step.</li>
        <li>To send the emails ONE OS needs: sign-in codes, sign-in alerts, invitations, approval and task emails,
          reminders, replies you send from the inbox, and notices about new app versions. You can turn most of these off in
          Settings → Notifications.</li>
        <li>To keep accounts secure and keep a record of who approved or changed what.</li>
      </ul>
      <p>We use your data to provide the service you or your organisation asked for, and with the consent you give when
        you create an account. We don’t sell personal data and don’t use it for advertising.</p>

      <h2>Who can see it</h2>
      <p>People see only the businesses they were added to. The founder can see every business and manages who has access.
        Owners and admins of a business can approve requests there. Personal-space data and ONE AI history are visible only
        to you.</p>

      <h2>Who handles it for us</h2>
      <ul>
        <li><b>Supabase</b> stores the data and runs sign-in. Our database is hosted in Mumbai, India.</li>
        <li><b>Resend</b> delivers ONE OS emails. Email addresses and message content pass through its servers outside India.</li>
        <li><b>Vercel</b> hosts the website and the Android app download.</li>
      </ul>
      <p>Each processes data only to provide its service to us.</p>

      <h2>How long we keep it</h2>
      <p>We keep account data while you have access to ONE OS, and business records for as long as the business needs them
        and our legal and tax obligations require. Removing someone from a business ends their access straight away. To
        have your account deleted, write to <Contact />.</p>

      <h2>Your rights</h2>
      <p>You can ask to see the personal data we hold about you, correct or update it, have it erased, withdraw your consent,
        or nominate someone to act for you. You can update your profile and email settings yourself. For anything else, or
        to raise a grievance, write to <Contact />. We reply within 30 days. If you’re not satisfied, you can complain to
        the Data Protection Board of India.</p>

      <h2>Age</h2>
      <p>ONE OS is for people aged 18 or over.</p>

      <h2>Changes</h2>
      <p>If we change this notice in a way that matters, we’ll tell you by email or in the app before it takes effect.</p>
    </Shell>
  )
}

export function Terms() {
  return (
    <Shell title="Terms of use">
      <p>These terms apply to the ONE OS website and Android app, run by <Operator />. By creating an account or accepting
        an invitation you agree to them and to our <Link to="/privacy">privacy notice</Link>.</p>

      <h2>Accounts</h2>
      <ul>
        <li>You must be 18 or over to have an account.</li>
        <li>Access is by invitation from the founder. Give accurate details and keep your sign-in to yourself; you’re
          responsible for what happens on your account.</li>
        <li>The founder can change your role or remove your access at any time.</li>
      </ul>

      <h2>Using ONE OS</h2>
      <ul>
        <li>Use the information in ONE OS only for your work for the business it belongs to, and keep it confidential.</li>
        <li>Add other people’s details (contacts, customers, investors) only when you have a proper reason to, and email
          people from the inbox only about genuine business.</li>
        <li>Don’t misuse the service: no spam, no attempts to reach data or businesses you weren’t given, nothing unlawful.
          We may suspend accounts that break these terms. ONE OS limits how much one person can send in an hour.</li>
      </ul>

      <h2>The Android app</h2>
      <p>The app is downloaded from the ONE OS website, not an app store. Install updates only from the ONE OS download
        page or the link in our update email.</p>

      <h2>Liability</h2>
      <p>We work to keep ONE OS available and accurate but provide it as it is. To the extent the law allows, we aren’t
        liable for indirect losses. Nothing here limits rights you have by law.</p>

      <h2>Law and contact</h2>
      <p>These terms are governed by the laws of India. For questions, write to <Contact />.</p>
    </Shell>
  )
}

/** One line under sign-up forms. */
export function Consent({ action }: { action: string }) {
  return <p className="t-cap muted" style={{ margin: 0 }}>By {action} you confirm you’re 18 or over and agree to the <Link to="/terms">terms</Link> and <Link to="/privacy">privacy notice</Link>.</p>
}
