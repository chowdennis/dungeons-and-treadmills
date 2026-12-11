import { createHash, randomBytes, randomUUID, scryptSync, timingSafeEqual } from 'node:crypto'
import postgres from 'postgres'
import { cookies } from 'next/headers'

let connection: ReturnType<typeof postgres> | undefined

export function database() {
  if (!connection) {
    const url = process.env.DATABASE_URL
    if (!url) throw new Error('DATABASE_URL is required')
    const ca = process.env.DATABASE_CA_CERT
    connection = postgres(url, {
      prepare: false, max: 1, idle_timeout: 20,
      ...(ca ? { ssl: { ca, rejectUnauthorized: true } } : {})
    })
  }
  return connection
}

export type Profile = {
  id: string; name: string; tier: number
  hero: string | null; class: string | null; ancestry: string | null; portrait: string | null
}
export type Activity = {
  id: string; day: string; minutes: number; speed: number; unit: string; incline: number; approved: boolean
}
export type Session = { family_id: string; profile_id: string | null; name: string }

export const cookieName = 'guild_session'
export const hash = (value: string) => createHash('sha256').update(value).digest('hex')
export const token = () => randomBytes(32).toString('base64url')
export const sessionSeconds = 60 * 60 * 24 * 30

export function passwordHash(password: string, salt = randomBytes(16).toString('hex')) {
  return salt + ':' + scryptSync(password, salt, 64).toString('hex')
}

export function passwordMatches(password: string, stored: string) {
  const actual = passwordHash(password, stored.split(':')[0])
  return timingSafeEqual(Buffer.from(actual), Buffer.from(stored))
}

export async function createFamily(name: string, email: string, password: string, members: { name: string; tier: number }[]) {
  const familyId = randomUUID()
  const digest = passwordHash(password)
  return database().begin(async sql => {
    const [family] = await sql`
      INSERT INTO guild.families (id, name, email, password)
      VALUES (${familyId}, ${name}, ${email}, ${digest})
      ON CONFLICT (email) DO NOTHING RETURNING id
    `
    if (!family) return null
    const rows = members.map((member, position) => ({
      id: randomUUID(), family_id: familyId, name: member.name, tier: member.tier, position
    }))
    await sql`INSERT INTO guild.profiles ${sql(rows)}`
    return familyId
  })
}

export async function createSession(familyId: string, profileId: string | null) {
  const value = token()
  await database()`
    INSERT INTO guild.sessions (token, family_id, profile_id, expires)
    VALUES (${hash(value)}, ${familyId}, ${profileId}, ${Date.now() + sessionSeconds * 1000})
  `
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
  const [viewer] = await database()<Session[]>`
    SELECT sessions.family_id, sessions.profile_id, families.name
    FROM guild.sessions JOIN guild.families ON families.id = sessions.family_id
    WHERE token = ${hash(value)} AND expires > ${Date.now()}
  `
  return viewer ?? null
}

export async function profilesFor(viewer: Session) {
  return database()<Profile[]>`
    SELECT id, name, tier, hero, class, ancestry, portrait FROM guild.profiles
    WHERE family_id = ${viewer.family_id}
      AND (${viewer.profile_id}::text IS NULL OR id = ${viewer.profile_id})
    ORDER BY position
  `
}

export async function activitiesFor(profileId: string) {
  return database()<Activity[]>`
    SELECT id, day::text, minutes, speed, unit, incline, approved
    FROM guild.activities WHERE profile_id = ${profileId}
    ORDER BY day DESC, created_at DESC, id
  `
}

export function torontoToday() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Toronto', year: 'numeric', month: '2-digit', day: '2-digit' })
    .format(new Date())
}

export function weekStart(today: string) {
  const monday = new Date(today + 'T00:00:00Z')
  monday.setUTCDate(monday.getUTCDate() - (monday.getUTCDay() + 6) % 7)
  return monday.toISOString().slice(0, 10)
}

export function weeklyAP(activities: Activity[], tier: number, today: string) {
  const first = weekStart(today)
  const saturday = new Date(first + 'T00:00:00Z')
  saturday.setUTCDate(saturday.getUTCDate() + 5)
  const last = saturday.toISOString().slice(0, 10)
  const days = new Set(activities.filter(entry =>
    entry.approved && entry.day >= first && entry.day <= last
  ).map(entry => entry.day))
  return participationAP(days.size, tier)
}

export function participationAP(days: number, tier: number) {
  return 60 + Math.min(60, days * (tier === 2 ? 20 : 15))
}
