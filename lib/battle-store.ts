import { randomInt, randomUUID } from 'node:crypto'
import { createBattle, playTurn, type Battle, type Hero } from './battle'
import { classes } from './characters'
import { database, participationAP, torontoToday, weekStart, type Session } from './store'

export type SavedBattle = { id: string; version: number; state: Battle; practice: boolean }
export const isUuid = (value: string) => /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(value)

export function isSunday(today: string) {
  return new Date(today + 'T00:00:00Z').getUTCDay() === 0
}

export async function battleRoster(viewer: Session, today: string) {
  const week = weekStart(today)
  const profiles = await database()<{
    id: string; name: string; hero: string | null; class: string | null; tier: number; days: number
  }[]>`
    SELECT p.id, p.name, p.hero, p.class, p.tier, count(DISTINCT a.day)::int AS days
    FROM guild.profiles p LEFT JOIN guild.activities a
      ON a.profile_id = p.id AND a.approved AND a.day BETWEEN ${week}::date AND ${week}::date + 5
    WHERE p.family_id = ${viewer.family_id}
    GROUP BY p.id ORDER BY p.position
  `
  const roster: Pick<Hero, 'id' | 'name' | 'class' | 'ap'>[] = []
  const missing: { id: string; name: string }[] = []
  for (const profile of profiles) {
    if (!profile.hero || !profile.class || !Object.hasOwn(classes, profile.class)) {
      missing.push({ id: profile.id, name: profile.name })
      continue
    }
    roster.push({
      id: profile.id, name: profile.hero, class: profile.class as Hero['class'],
      ap: participationAP(profile.days, profile.tier)
    })
  }
  return { roster, missing, complete: roster.length > 0 && missing.length === 0 }
}

export async function getBattle(family: string, practice: boolean, id?: string) {
  const sql = database()
  if (id && !isUuid(id)) return null
  const [battle] = id
    ? await sql<SavedBattle[]>`
      SELECT id, version, state, practice FROM guild.battles WHERE family_id = ${family} AND id = ${id}
    `
    : await sql<SavedBattle[]>`
      SELECT id, version, state, practice FROM guild.battles
      WHERE family_id = ${family} AND practice = ${practice} AND week = ${weekStart(torontoToday())}
    `
  return battle ?? null
}

export async function startBattle(viewer: Session, practice: boolean, prep: string[]) {
  const today = torontoToday()
  if (viewer.profile_id || (!practice && !isSunday(today))) return null
  const existing = await getBattle(viewer.family_id, practice)
  if (existing) return existing
  const { roster, complete } = await battleRoster(viewer, today)
  if (!complete) return null
  const state = createBattle(roster, prep)
  const [created] = await database()<SavedBattle[]>`
    INSERT INTO guild.battles (id, family_id, week, practice, state)
    VALUES (${randomUUID()}, ${viewer.family_id}, ${weekStart(today)}, ${practice}, ${database().json(state)})
    ON CONFLICT (family_id, week, practice) DO NOTHING RETURNING id, version, state, practice
  `
  return created ?? getBattle(viewer.family_id, practice)
}

export async function submitTurn(viewer: Session, input: {
  battleId: string; actionId: string; version: number; ability: string; target: string
}) {
  if (viewer.profile_id || !isUuid(input.battleId) || !isUuid(input.actionId)) return 'invalid'
  return database().begin(async sql => {
    const [battle] = await sql<SavedBattle[]>`
      SELECT id, version, state, practice FROM guild.battles
      WHERE id = ${input.battleId} AND family_id = ${viewer.family_id} FOR UPDATE
    `
    if (!battle) return 'invalid'
    const [duplicate] = await sql`
      SELECT 1 FROM guild.battle_actions WHERE battle_id = ${battle.id} AND action_id = ${input.actionId}
    `
    if (duplicate) return 'saved'
    if (battle.version !== input.version) return 'stale'
    const state = playTurn(battle.state, input.ability, input.target, randomInt)
    if (!state) return 'invalid'
    await sql`
      INSERT INTO guild.battle_actions (battle_id, action_id) VALUES (${battle.id}, ${input.actionId})
    `
    await sql`
      UPDATE guild.battles SET state = ${sql.json(state)}, version = version + 1 WHERE id = ${battle.id}
    `
    return 'saved'
  })
}
