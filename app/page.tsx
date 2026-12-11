import { randomUUID } from 'node:crypto'
import { headers } from 'next/headers'
import Link from 'next/link'
import FamilySetup from './family-setup'
import { activitiesFor, profilesFor, session, torontoToday, weeklyAP } from '../lib/store'
import { ancestries, classes, portraits } from '../lib/characters'
import {
  approveActivity, issueInvite, logActivity, revokeAccess, saveHero, signIn, signOut
} from './actions'

const notices: Record<string, string> = {
  setup: 'Family setup wasn’t saved. Enter a family name, every member’s name, a valid parent email, and a password of 12–128 characters.',
  account: 'An account already uses that email address.',
  signin: 'We couldn’t sign you in. Use the email and password you entered when you created your family on staging.',
  invite: 'This invitation has expired or already been used. Ask your parent for a new one.',
  hero: 'Check your hero name and choices.',
  'hero-saved': 'Hero saved.',
  activity: 'Check the date and session details.',
  logged: 'Session saved for parent approval.',
  approved: 'Session approved.',
  revoked: 'Invites and member sessions for this profile were revoked.'
}

function Access({ notice, formNotice }: { notice?: string; formNotice?: string }) {
  const setupNotice = formNotice === 'setup' || formNotice === 'account'
  const signInNotice = formNotice === 'signin'
  return (
    <main className="auth">
      <h1>Dungeons &amp;<br />Treadmills</h1>
      <p>Create your family guild and build your party for Sunday adventures.</p>
      {notice && !setupNotice && !signInNotice && <p role="status" className="notice">{notice}</p>}
      <section className="panel" id="create-family">
        <h2>Create a family</h2>
        <p>New here? Fill out this form, including a name for each party member. Creating your family signs you in automatically.</p>
        {setupNotice && <p role="alert" className="notice">{notice}{formNotice === 'account' && <> <a href="#parent-sign-in">Go to parent sign-in</a>.</>}</p>}
        <FamilySetup />
      </section>
      <section className="panel" id="parent-sign-in">
        <h2>Parent sign-in</h2>
        <p>Returning to a family you already created? Sign in here.</p>
        {signInNotice && <p role="alert" className="notice">{notice} <a href="#create-family">Create a family</a> if this is your first time.</p>}
        <form action={signIn} className="fields">
          <label>Email<input type="email" name="email" autoComplete="section-signin username" required /></label>
          <label>Password<input type="password" name="password" autoComplete="section-signin current-password" required /></label>
          <button className="secondary">Sign in</button>
        </form>
      </section>
    </main>
  )
}

export default async function Home({ searchParams }: {
  searchParams: Promise<{ profile?: string; notice?: string; invite?: string; council?: string }>
}) {
  const query = await searchParams
  const notice = typeof query.notice === 'string' && Object.hasOwn(notices, query.notice)
    ? notices[query.notice] : undefined
  const viewer = await session()
  if (!viewer) return <Access notice={notice} formNotice={typeof query.notice === 'string' ? query.notice : undefined} />
  const profiles = await profilesFor(viewer)
  const profile = profiles.find(item => item.id === query.profile) ?? profiles[0]
  if (!profile) return <main className="auth"><p>This profile is unavailable.</p><form action={signOut}><button>Sign out</button></form></main>

  const parent = viewer.profile_id === null
  const activities = await activitiesFor(profile.id)
  const day = torontoToday()
  const ap = weeklyAP(activities, profile.tier, day)
  const inviteToken = typeof query.invite === 'string' && /^[\w-]{43}$/.test(query.invite) ? query.invite : ''
  const request = await headers()
  const host = request.get('x-forwarded-host') ?? request.get('host')
  const protocol = request.get('x-forwarded-proto') === 'https' ? 'https' : 'http'
  const invite = parent && inviteToken && host ? protocol + '://' + host + '/join/' + inviteToken : ''

  return (
    <main className="guild">
      <header className="top">
        <span>Dungeons &amp; Treadmills</span>
        <form action={signOut}><button className="secondary compact">Sign out</button></form>
      </header>
      <h1>{viewer.name}</h1>
      <p><Link href={query.council === 'practice' ? '/battle?practice=1' : '/battle'}>{query.council === 'practice' ? 'Return to practice lobby' : query.council === 'sunday' ? 'Return to War Council' : 'Sunday battle'}</Link></p>
      {notice && <p role="status" className="notice">{notice}</p>}
      {parent && <nav aria-label="Family profiles" className="roster">
        {profiles.map(item => (
          <Link key={item.id} href={'/?profile=' + item.id} aria-current={item.id === profile.id ? 'page' : undefined}>
            <strong>{item.name}</strong><span>{item.hero ?? 'Create character'}</span>
          </Link>
        ))}
      </nav>}

      <div className="dashboard" key={profile.id}>
        <section className="panel" id="hero-builder">
          <h2>{profile.hero ? 'Edit hero' : parent ? 'Create character ' + (profiles.indexOf(profile) + 1) : 'Create hero'}</h2>
          <p>{profile.name}</p>
          <form action={saveHero} className="fields">
            {(query.council === 'practice' || query.council === 'sunday') &&
              <input type="hidden" name="council" value={query.council} />}
            <input type="hidden" name="profile" value={profile.id} />
            <label>Hero name<input name="hero" defaultValue={profile.hero ?? ''} maxLength={48} required /></label>
            <label>Class<select name="class" defaultValue={profile.class ?? 'Warrior'}>
              {Object.keys(classes).map(name => <option key={name}>{name}</option>)}
            </select></label>
            <div className="grid">
              <label>Ancestry<select name="ancestry" defaultValue={profile.ancestry ?? ancestries[0]}>
                {ancestries.map(name => <option key={name}>{name}</option>)}
              </select></label>
              <label>Portrait emblem<select name="portrait" defaultValue={profile.portrait ?? portraits[0]}>
                {portraits.map(name => <option key={name}>{name}</option>)}
              </select></label>
            </div>
            <button>Save hero</button>
          </form>
          {parent && <div className="access">
            <h3>Member access</h3>
            {invite && <label>Share this link within 24 hours<input readOnly value={invite} /></label>}
            <div className="buttons">
              <form action={issueInvite}>
                <input type="hidden" name="profile" value={profile.id} />
                <button className="secondary">Create invite link</button>
              </form>
              <form action={revokeAccess}>
                <input type="hidden" name="profile" value={profile.id} />
                <button className="secondary">Revoke access</button>
              </form>
            </div>
          </div>}
        </section>

        <section className="panel">
          <div className="section-title"><h2>Log a session</h2><span className="ap">{ap} AP this week</span></div>
          <form action={logActivity} className="fields">
            <input type="hidden" name="profile" value={profile.id} />
            <input type="hidden" name="key" value={randomUUID()} />
            <label>Date<input type="date" name="day" defaultValue={day} max={day} required /></label>
            <label>Duration (minutes)<input type="number" name="minutes" min="0.01" step="any" required /></label>
            <div className="grid">
              <label>Average speed<input type="number" name="speed" min="0" step="any" required /></label>
              <label>Speed unit<select name="unit"><option>km/h</option><option>mph</option></select></label>
            </div>
            <label>Average incline (%)<input type="number" name="incline" min="0" step="any" required /></label>
            <button>Save session</button>
          </form>
        </section>
      </div>

      <section className="panel">
        <h2>Session history</h2>
        {activities.length === 0 && <p>No sessions logged yet.</p>}
        {activities.length > 0 && <ul className="history">
          {activities.map(entry => <li key={entry.id}>
            <div><strong>{entry.day}</strong><span>{entry.minutes} min · {entry.speed} {entry.unit} · {entry.incline}% incline</span></div>
            {parent && !entry.approved ? <form action={approveActivity}>
              <input type="hidden" name="profile" value={profile.id} />
              <input type="hidden" name="activity" value={entry.id} />
              <button className="secondary compact">Approve</button>
            </form> : <span>{entry.approved ? 'Approved' : 'Pending approval'}</span>}
          </li>)}
        </ul>}
      </section>
    </main>
  )
}
