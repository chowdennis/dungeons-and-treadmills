import { createHash, randomBytes, randomUUID, scryptSync, timingSafeEqual } from 'node:crypto'
import { mkdirSync } from 'node:fs'
import { dirname } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { cookies } from 'next/headers'

const path = process.env.DUNGEONS_DB_PATH ?? 'data/family.sqlite'
mkdirSync(dirname(path), { recursive: true, mode: 0o700 })
export const db = new DatabaseSync(path)
db.exec(`
  PRAGMA busy_timeout = 5000;
  PRAGMA journal_mode = WAL;
  CREATE TABLE IF NOT EXISTS families (
    id TEXT PRIMARY KEY, name TEXT NOT NULL, email TEXT UNIQUE NOT NULL, password TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS profiles (
    id TEXT PRIMARY KEY, family_id TEXT NOT NULL REFERENCES families(id),
    name TEXT NOT NULL, tier INTEGER NOT NULL,
    hero TEXT, class TEXT, ancestry TEXT, portrait TEXT
  );
  CREATE TABLE IF NOT EXISTS sessions (
    token TEXT PRIMARY KEY, family_id TEXT NOT NULL REFERENCES families(id),
    profile_id TEXT REFERENCES profiles(id), expires INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS invites (
    token TEXT PRIMARY KEY, profile_id TEXT NOT NULL REFERENCES profiles(id), expires INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS activities (
    id TEXT PRIMARY KEY, profile_id TEXT NOT NULL REFERENCES profiles(id), day TEXT NOT NULL,
    minutes REAL NOT NULL, speed REAL NOT NULL, unit TEXT NOT NULL, incline REAL NOT NULL,
    approved INTEGER NOT NULL DEFAULT 0
  );
`)

export type Profile = {
  id: string; name: string; tier: number
  hero: string | null; class: string | null; ancestry: string | null; portrait: string | null
}
export type Activity = {
  id: string; day: string; minutes: number; speed: number; unit: string; incline: number; approved: number
}
export type Session = { family_id: string; profile_id: string | null; name: string }

export const cookieName = 'guild_session'
export const hash = (value: string) => createHash('sha256').update(value).digest('hex')
export const token = () => randomBytes(32).toString('base64url')
const sessionSeconds = 60 * 60 * 24 * 30

export function passwordHash(password: string, salt = randomBytes(16).toString('hex')) {
  return salt + ':' + scryptSync(password, salt, 64).toString('hex')
}

export function passwordMatches(password: string, stored: string) {
  const actual = passwordHash(password, stored.split(':')[0])
  return timingSafeEqual(Buffer.from(actual), Buffer.from(stored))
}

export function transaction<T>(operation: () => T): T {
  db.exec('BEGIN IMMEDIATE')
  try {
    const result = operation()
    db.exec('COMMIT')
    return result
  } catch (error) {
    db.exec('ROLLBACK')
    throw error
  }
}

export function createFamily(name: string, email: string, password: string, members: { name: string; tier: number }[]) {
  const familyId = randomUUID()
  const digest = passwordHash(password)
  return transaction(() => {
    if (db.prepare('SELECT id FROM families WHERE email = ?').get(email)) return null
    db.prepare('INSERT INTO families VALUES (?, ?, ?, ?)').run(familyId, name, email, digest)
    const insert = db.prepare('INSERT INTO profiles (id, family_id, name, tier) VALUES (?, ?, ?, ?)')
    members.forEach(member => insert.run(randomUUID(), familyId, member.name, member.tier))
    return familyId
  })
}

export function createSession(familyId: string, profileId: string | null) {
  const value = token()
  db.prepare('INSERT INTO sessions VALUES (?, ?, ?, ?)').run(
    hash(value), familyId, profileId, Date.now() + sessionSeconds * 1000
  )
  return value
}

export async function setSessionCookie(value: string) {
  const jar = await cookies()
  jar.set(cookieName, value, {
    httpOnly: true, secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax', path: '/', maxAge: sessionSeconds
  })
}

export async function session() {
  const value = (await cookies()).get(cookieName)?.value
  if (!value) return null
  return db.prepare(`
    SELECT sessions.family_id, sessions.profile_id, families.name
    FROM sessions JOIN families ON families.id = sessions.family_id
    WHERE token = ? AND expires > ?
  `).get(hash(value), Date.now()) as Session | undefined
}

export function profilesFor(viewer: Session) {
  return db.prepare(`
    SELECT id, name, tier, hero, class, ancestry, portrait FROM profiles
    WHERE family_id = ? AND (? IS NULL OR id = ?) ORDER BY rowid
  `).all(viewer.family_id, viewer.profile_id, viewer.profile_id) as Profile[]
}

export function activitiesFor(profileId: string) {
  return db.prepare('SELECT * FROM activities WHERE profile_id = ? ORDER BY day DESC, rowid DESC')
    .all(profileId) as Activity[]
}

export function torontoToday() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Toronto', year: 'numeric', month: '2-digit', day: '2-digit' })
    .format(new Date())
}

export function weeklyAP(activities: Activity[], tier: number, today: string) {
  const monday = new Date(today + 'T00:00:00Z')
  monday.setUTCDate(monday.getUTCDate() - (monday.getUTCDay() + 6) % 7)
  const saturday = new Date(monday)
  saturday.setUTCDate(saturday.getUTCDate() + 5)
  const first = monday.toISOString().slice(0, 10)
  const last = saturday.toISOString().slice(0, 10)
  const days = new Set(activities.filter(entry =>
    entry.approved && entry.day >= first && entry.day <= last
  ).map(entry => entry.day))
  return 60 + Math.min(60, days.size * (tier === 2 ? 20 : 15))
}
