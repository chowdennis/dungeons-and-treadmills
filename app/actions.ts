'use server'

import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { maxPartySize, participationTiers } from '../lib/party'
import { ancestries, classes, portraits } from '../lib/characters'
import {
  cookieName, createFamily, createSession, db, hash, passwordHash, passwordMatches,
  profilesFor, session, setSessionCookie, token, torontoToday, transaction
} from '../lib/store'

const dummyPassword = passwordHash('unused')
const text = (form: FormData, field: string) => String(form.get(field) ?? '').trim()
const validName = (input: string) => input.length > 0 && input.length <= 48

async function requireSession() {
  const viewer = await session()
  if (!viewer) redirect('/')
  return viewer
}

async function authorizedProfile(form: FormData, parentOnly = false) {
  const viewer = await requireSession()
  if (parentOnly && viewer.profile_id) redirect('/')
  const profile = profilesFor(viewer).find(item => item.id === text(form, 'profile'))
  if (!profile) redirect('/')
  return profile
}

export async function register(form: FormData) {
  const name = text(form, 'family')
  const email = text(form, 'email').toLowerCase()
  const password = String(form.get('password') ?? '')
  const size = Number(text(form, 'size'))
  if (!Number.isInteger(size) || size < 1 || size > maxPartySize || !validName(name) ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254 ||
      password.length < 12 || password.length > 128) redirect('/?notice=setup')
  const members = Array.from({ length: size }, (_, index) => ({
    name: text(form, 'member-' + index),
    tier: Number(text(form, 'tier-' + index) || NaN)
  }))
  if (members.some(member => !validName(member.name) ||
      !participationTiers.some(tier => tier.value === member.tier))) redirect('/?notice=setup')
  const family = createFamily(name, email, password, members)
  if (!family) redirect('/?notice=account')
  await setSessionCookie(createSession(family, null))
  redirect('/')
}

export async function signIn(form: FormData) {
  const email = text(form, 'email').toLowerCase()
  const password = String(form.get('password') ?? '')
  if (password.length > 128) redirect('/?notice=signin')
  const family = db.prepare('SELECT id, password FROM families WHERE email = ?').get(email) as
    { id: string; password: string } | undefined
  if (!passwordMatches(password, family?.password ?? dummyPassword) || !family) redirect('/?notice=signin')
  await setSessionCookie(createSession(family.id, null))
  redirect('/')
}

export async function signOut() {
  const jar = await cookies()
  const value = jar.get(cookieName)?.value
  if (value) db.prepare('DELETE FROM sessions WHERE token = ?').run(hash(value))
  jar.delete(cookieName)
  redirect('/')
}

export async function saveHero(form: FormData) {
  const profile = await authorizedProfile(form)
  const hero = text(form, 'hero')
  const heroClass = text(form, 'class')
  const ancestry = text(form, 'ancestry')
  const portrait = text(form, 'portrait')
  if (!validName(hero) || !Object.hasOwn(classes, heroClass) ||
      !ancestries.includes(ancestry) || !portraits.includes(portrait)) redirect('/?notice=hero')
  db.prepare('UPDATE profiles SET hero = ?, class = ?, ancestry = ?, portrait = ? WHERE id = ?')
    .run(hero, heroClass, ancestry, portrait, profile.id)
  redirect('/?profile=' + profile.id + '&notice=hero-saved')
}

export async function issueInvite(form: FormData) {
  const profile = await authorizedProfile(form, true)
  const value = token()
  transaction(() => {
    db.prepare('DELETE FROM invites WHERE profile_id = ?').run(profile.id)
    db.prepare('INSERT INTO invites VALUES (?, ?, ?)').run(hash(value), profile.id, Date.now() + 86400000)
  })
  redirect('/?profile=' + profile.id + '&invite=' + value)
}

export async function redeemInvite(form: FormData) {
  const value = text(form, 'invite')
  const memberSession = transaction(() => {
    const invite = db.prepare(`
      SELECT profiles.id, profiles.family_id FROM invites JOIN profiles ON profiles.id = invites.profile_id
      WHERE token = ? AND expires > ?
    `).get(hash(value), Date.now()) as { id: string; family_id: string } | undefined
    if (!invite) return null
    db.prepare('DELETE FROM invites WHERE token = ?').run(hash(value))
    return createSession(invite.family_id, invite.id)
  })
  if (!memberSession) redirect('/?notice=invite')
  await setSessionCookie(memberSession)
  redirect('/')
}

export async function revokeAccess(form: FormData) {
  const profile = await authorizedProfile(form, true)
  transaction(() => {
    db.prepare('DELETE FROM invites WHERE profile_id = ?').run(profile.id)
    db.prepare('DELETE FROM sessions WHERE profile_id = ?').run(profile.id)
  })
  redirect('/?profile=' + profile.id + '&notice=revoked')
}

export async function logActivity(form: FormData) {
  const profile = await authorizedProfile(form)
  const day = text(form, 'day')
  const unit = text(form, 'unit')
  const key = text(form, 'key')
  const values = ['minutes', 'speed', 'incline'].map(field => text(form, field))
  const [minutes, speed, incline] = values.map(Number)
  const date = new Date(day + 'T00:00:00Z')
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || !Number.isFinite(date.valueOf()) ||
      date.toISOString().slice(0, 10) !== day || day > torontoToday() ||
      !['km/h', 'mph'].includes(unit) || !/^[0-9a-f-]{36}$/.test(key) ||
      values.some(value => !value) || ![minutes, speed, incline].every(Number.isFinite) ||
      minutes <= 0 || speed < 0 || incline < 0) redirect('/?profile=' + profile.id + '&notice=activity')
  db.prepare(`
    INSERT INTO activities (id, profile_id, day, minutes, speed, unit, incline)
    VALUES (?, ?, ?, ?, ?, ?, ?) ON CONFLICT(id) DO NOTHING
  `).run(profile.id + ':' + key, profile.id, day, minutes, speed, unit, incline)
  redirect('/?profile=' + profile.id + '&notice=logged')
}

export async function approveActivity(form: FormData) {
  const profile = await authorizedProfile(form, true)
  db.prepare('UPDATE activities SET approved = 1 WHERE id = ? AND profile_id = ?')
    .run(text(form, 'activity'), profile.id)
  redirect('/?profile=' + profile.id + '&notice=approved')
}
