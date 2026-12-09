import { randomUUID } from 'node:crypto'
import { headers } from 'next/headers'
import Link from 'next/link'
import { activitiesFor, profilesFor, session, torontoToday, weeklyAP } from '../lib/store'
import { ancestries, classes, portraits } from '../lib/characters'
import {
  approveActivity, issueInvite, logActivity, register, revokeAccess, saveHero, signIn, signOut
} from './actions'

const notices: Record<string, string> = {
  setup: 'Check the family details and use a password of at least 12 characters.',
  account: 'An account already uses that email address.',
  signin: 'The email or password did not match.',
  invite: 'This invitation has expired or already been used. Ask your parent for a new one.',
  hero: 'Check your hero name and choices.',
  'hero-saved': 'Hero saved.',
  activity: 'Check the date and session details.',
  logged: 'Session saved for parent approval.',
  approved: 'Session approved.',
  revoked: 'Invites and member sessions for this profile were revoked.'
}

function Access({ notice }: { notice?: string }) {
  return (
    <main className="auth">
      <h1>Dungeons &amp;<br />Treadmills</h1>
      <p>Create your family guild and build four heroes for Sunday adventures.</p>
      {notice && <p role="status" className="notice">{notice}</p>}
      <section className="panel">
        <h2>Create a family</h2>
        <form action={register} className="fields">
          <label>Family name<input name="family" maxLength={48} required /></label>
          <label>Parent email<input type="email" name="email" autoComplete="email" required /></label>
          <label>Parent password<input type="password" name="password" minLength={12} maxLength={128} autoComplete="new-password" required /></label>
          <div className="grid">
            <label>First adult<input name="adult1" maxLength={48} required /></label>
            <label>Second adult<input name="adult2" maxLength={48} required /></label>
            <label>Younger child<input name="younger" maxLength={48} required /></label>
            <label>Older child<input name="older" maxLength={48} required /></label>
          </div>
          <button>Create family</button>
        </form>
      </section>
      <section className="panel">
        <h2>Parent sign-in</h2>
        <form action={signIn} className="fields">
          <label>Email<input type="email" name="email" autoComplete="email" required /></label>
          <label>Password<input type="password" name="password" autoComplete="current-password" required /></label>
          <button className="secondary">Sign in</button>
        </form>
      </section>
    </main>
  )
}

export default async function Home({ searchParams }: {
  searchParams: Promise<{ profile?: string; notice?: string; invite?: string }>
}) {
  const query = await searchParams
  const notice = typeof query.notice === 'string' && Object.hasOwn(notices, query.notice)
    ? notices[query.notice] : undefined
  const viewer = await session()
  if (!viewer) return <Access notice={notice} />
  const profiles = profilesFor(viewer)
  const profile = profiles.find(item => item.id === query.profile) ?? profiles[0]
  if (!profile) return <main className="auth"><p>This profile is unavailable.</p><form action={signOut}><button>Sign out</button></form></main>

  const parent = viewer.profile_id === null
  const activities = activitiesFor(profile.id)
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
      {notice && <p role="status" className="notice">{notice}</p>}
      {parent && <nav aria-label="Family profiles" className="roster">
        {profiles.map(item => (
          <Link key={item.id} href={'/?profile=' + item.id} aria-current={item.id === profile.id ? 'page' : undefined}>
            <strong>{item.name}</strong><span>{item.hero ?? 'Create hero'}</span>
          </Link>
        ))}
      </nav>}

      <div className="dashboard" key={profile.id}>
        <section className="panel">
          <h2>{profile.hero ? 'Edit hero' : 'Create hero'}</h2>
          <p>{profile.name}</p>
          <form action={saveHero} className="fields">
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
