'use server'

import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { maxPartySize, participationTiers } from '../lib/party'
import { ancestries, classes, portraits } from '../lib/characters'
import {
  cookieName, createFamily, createSession, database, hash, passwordHash, passwordMatches,
  profilesFor, session, setSessionCookie, token, torontoToday, sessionSeconds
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
  const profile = (await profilesFor(viewer)).find(item => item.id === text(form, 'profile'))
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
      password.length < 12 || password.length > 128) redirect('/?notice=setup#create-family')
  const members = Array.from({ length: size }, (_, index) => ({
    name: text(form, 'member-' + index),
    tier: Number(text(form, 'tier-' + index) || NaN)
  }))
  if (members.some(member => !validName(member.name) ||
      !participationTiers.some(tier => tier.value === member.tier))) redirect('/?notice=setup#create-family')
  const family = await createFamily(name, email, password, members)
  if (!family) redirect('/?notice=account#create-family')
  await setSessionCookie(await createSession(family, null))
  redirect('/')
}

export async function signIn(form: FormData) {
  const email = text(form, 'email').toLowerCase()
  const password = String(form.get('password') ?? '')
  if (password.length > 128) redirect('/?notice=signin#parent-sign-in')
  const [family] = await database()<{ id: string; password: string }[]>`
    SELECT id, password FROM guild.families WHERE email = ${email}
  `
  if (!passwordMatches(password, family?.password ?? dummyPassword) || !family) redirect('/?notice=signin#parent-sign-in')
  await setSessionCookie(await createSession(family.id, null))
  redirect('/')
}

export async function signOut() {
  const jar = await cookies()
  const value = jar.get(cookieName)?.value
  if (value) await database()`DELETE FROM guild.sessions WHERE token = ${hash(value)}`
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
  await database()`
    UPDATE guild.profiles SET hero = ${hero}, class = ${heroClass},
      ancestry = ${ancestry}, portrait = ${portrait} WHERE id = ${profile.id}
  `
  const council = form.get('council')
  if (council === 'practice') redirect('/battle?practice=1')
  if (council === 'sunday') redirect('/battle')
  redirect('/?profile=' + profile.id + '&notice=hero-saved')
}

export async function issueInvite(form: FormData) {
  const profile = await authorizedProfile(form, true)
  const value = token()
  await database()`
    INSERT INTO guild.invites (token, profile_id, expires)
    VALUES (${hash(value)}, ${profile.id}, ${Date.now() + 86400000})
    ON CONFLICT (profile_id) DO UPDATE SET token = EXCLUDED.token, expires = EXCLUDED.expires
  `
  redirect('/?profile=' + profile.id + '&invite=' + value)
}

export async function redeemInvite(form: FormData) {
  const value = text(form, 'invite')
  const memberSession = token()
  const [created] = await database()`
    WITH redeemed AS (
      DELETE FROM guild.invites WHERE token = ${hash(value)} AND expires > ${Date.now()}
      RETURNING profile_id
    )
    INSERT INTO guild.sessions (token, family_id, profile_id, expires)
    SELECT ${hash(memberSession)}, profiles.family_id, profiles.id, ${Date.now() + sessionSeconds * 1000}
    FROM redeemed JOIN guild.profiles ON profiles.id = redeemed.profile_id
    RETURNING token
  `
  if (!created) redirect('/?notice=invite')
  await setSessionCookie(memberSession)
  redirect('/')
}

export async function revokeAccess(form: FormData) {
  const profile = await authorizedProfile(form, true)
  await database().begin(async sql => {
    await sql`DELETE FROM guild.invites WHERE profile_id = ${profile.id}`
    await sql`DELETE FROM guild.sessions WHERE profile_id = ${profile.id}`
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
  await database()`
    INSERT INTO guild.activities (id, profile_id, day, minutes, speed, unit, incline)
    VALUES (${profile.id + ':' + key}, ${profile.id}, ${day}, ${minutes}, ${speed}, ${unit}, ${incline})
    ON CONFLICT (id) DO NOTHING
  `
  redirect('/?profile=' + profile.id + '&notice=logged')
}

export async function approveActivity(form: FormData) {
  const profile = await authorizedProfile(form, true)
  await database()`
    UPDATE guild.activities SET approved = true
    WHERE id = ${text(form, 'activity')} AND profile_id = ${profile.id}
  `
  redirect('/?profile=' + profile.id + '&notice=approved')
}
