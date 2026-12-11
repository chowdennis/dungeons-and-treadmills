import { randomUUID } from 'node:crypto'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { abilities, affordable, targets } from '../../lib/battle'
import { battleRoster, getBattle, isSunday } from '../../lib/battle-store'
import { session, torontoToday } from '../../lib/store'
import { startEncounter, takeTurn } from './actions'

export default async function Arena({ searchParams }: {
  searchParams: Promise<{ id?: string; practice?: string; notice?: string }>
}) {
  const viewer = await session()
  if (!viewer) redirect('/')
  const { id, practice, notice } = await searchParams
  const saved = await getBattle(viewer.family_id, practice === '1', typeof id === 'string' ? id : undefined)
  const today = torontoToday()
  const parent = !viewer.profile_id
  const lobby = parent && !saved ? await battleRoster(viewer, today) : null
  const actor = saved?.state.heroes[saved.state.actor]
  const battle = saved?.state
  return (
    <main className="guild arena">
      <header className="top"><Link href="/">Family guild</Link><span>{viewer.name}</span></header>
      <h1>Goblin King</h1>
      {notice === 'stale' && <p role="status" className="notice">Another device played that turn. The latest state is shown below.</p>}
      {notice === 'invalid' && <p role="status" className="notice">That action is unavailable.</p>}
      {notice === 'unavailable' && <p role="status" className="notice">This encounter cannot start yet.</p>}
      {!battle && <section className="panel">
        <h2>War Council</h2>
        <p>The Goblin King holds the gate to the Ember Crown.</p>
        {parent && <>
          <p>{practice === '1' ? 'Practice uses the current AP balances and keeps its own battle.' : 'Sunday battles open on Sunday in Toronto.'}</p>
          {lobby && !lobby.complete && <>
            <h3>{lobby.roster.length} of {lobby.roster.length + lobby.missing.length} heroes ready</h3>
            <p>Finish these heroes to unlock the encounter.</p>
            <ul className="battle-roster">
              {lobby.missing.map(member => <li key={member.id}>
                <Link href={'/?profile=' + member.id + '&council=' + (practice === '1' ? 'practice' : 'sunday') + '#hero-builder'}>
                  Create hero for {member.name}
                </Link>
              </li>)}
            </ul>
          </>}
          {lobby?.complete && <form action={startEncounter} className="fields">
            <input type="hidden" name="practice" value={String(practice === '1')} />
            <fieldset className="member-fields">
              <legend>Turn order and preparation</legend>
              <ol className="battle-roster">
                {lobby.roster.map(hero => <li key={hero.id}>
                  <label className="prep-choice">
                    <input type="checkbox" name="prep" value={hero.id} />
                    <span><strong>{hero.name}</strong> · {hero.class} · {hero.ap} AP<br />Spend 10 AP for 15 extra HP</span>
                  </label>
                </li>)}
              </ol>
            </fieldset>
            <button disabled={practice !== '1' && !isSunday(today)}>{practice === '1' ? 'Start practice encounter' : 'Start Sunday encounter'}</button>
          </form>}
          <p><Link href={practice === '1' ? '/battle' : '/battle?practice=1'}>{practice === '1' ? 'Sunday battle' : 'Play practice any day'}</Link></p>
        </>}
        {!parent && <p>Ask the parent to start this week’s encounter.</p>}
      </section>}
      {battle && saved && actor && <>
        <section className="panel">
          <div className="section-title"><h2>{battle.outcome === 'active' ? 'Round ' + battle.round : battle.outcome === 'victory' ? 'Victory' : 'Defeat'}</h2>
            <span>{saved.practice ? 'Practice' : 'Sunday battle'}</span></div>
          <label>Goblin King · {battle.bossHp} / {battle.bossMaxHp} HP
            <progress value={battle.bossHp} max={battle.bossMaxHp} />
          </label>
          <ol className="battle-roster">
            {battle.heroes.map(hero => <li key={hero.id}>
              <strong>{hero.name}</strong> · {hero.hp} / {hero.maxHp} HP · {hero.ap} AP
              {hero.hp === 0 ? ' · Unconscious' : !affordable(battle, hero) ? ' · Exhausted' : ''}
              {hero.id === actor.id && battle.outcome === 'active' ? ' · Current turn' : ''}
            </li>)}
          </ol>
        </section>
        {battle.outcome === 'active' && parent && <section className="panel">
          <h2>{actor.name}’s turn</h2>
          <div className="battle-choices">
            {abilities(actor).map(ability => {
              const choices = targets(battle, ability.effect)
              if (choices.length === 0 || actor.ap < ability.cost) return null
              return <form action={takeTurn} className="fields" key={ability.name}>
                <TurnFields id={saved.id} version={saved.version} ability={ability.name} />
                {choices.length === 1
                  ? <input type="hidden" name="target" value={choices[0].id} />
                  : <label>Target for {ability.name}<select name="target">
                    {choices.map(hero => <option key={hero.id} value={hero.id}>{hero.name}</option>)}
                  </select></label>}
                <button>{ability.name} · {ability.cost} AP</button>
              </form>
            })}
            <form action={takeTurn}>
              <TurnFields id={saved.id} version={saved.version} ability="pass" />
              <button className="secondary">Pass turn</button>
            </form>
          </div>
        </section>}
        <section className="panel">
          <h2>Battle chronicle</h2>
          <ol className="battle-roster" reversed>
            {battle.events.toReversed().map((event, i) => <li key={i}>{event}</li>)}
          </ol>
        </section>
      </>}
    </main>
  )
}

function TurnFields({ id, version, ability }: { id: string; version: number; ability: string }) {
  return <>
    <input type="hidden" name="battle" value={id} />
    <input type="hidden" name="version" value={version} />
    <input type="hidden" name="action" value={randomUUID()} />
    <input type="hidden" name="ability" value={ability} />
  </>
}
