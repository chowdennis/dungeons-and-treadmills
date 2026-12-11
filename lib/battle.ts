import { classes } from './characters'

export type HeroClass = keyof typeof classes
export type Hero = {
  id: string; name: string; class: HeroClass
  hp: number; maxHp: number; ap: number; guarded: boolean
}
export type Battle = {
  heroes: Hero[]; bossHp: number; bossMaxHp: number; round: number; actor: number
  outcome: 'active' | 'victory' | 'defeat'; events: string[]
}

export function abilities(hero: Hero) {
  return [
    ...classes[hero.class].abilities.filter(ability => ability.level === 1),
    { name: 'First Aid', cost: 20, effect: 'heal', power: 30 },
    { name: 'Rally', cost: 30, effect: 'revive', power: 25 }
  ]
}

export function targets(battle: Battle, effect: string) {
  if (effect === 'damage') return [{ id: 'boss', name: 'Goblin King' }]
  if (effect === 'guard') return [battle.heroes[battle.actor]]
  return battle.heroes.filter(hero => effect === 'revive' ? hero.hp === 0 : hero.hp > 0)
}

export function affordable(battle: Battle, hero: Hero) {
  return hero.hp > 0 && abilities(hero).some(ability => ability.cost <= hero.ap &&
    targets(battle, ability.effect).length > 0)
}

export function createBattle(roster: Pick<Hero, 'id' | 'name' | 'class' | 'ap'>[], prep: string[]): Battle {
  const heroes = roster.map(hero => {
    const prepared = prep.includes(hero.id) && hero.ap >= 10
    const hp = classes[hero.class].hp + (prepared ? 15 : 0)
    return { ...hero, hp, maxHp: hp, ap: hero.ap - (prepared ? 10 : 0), guarded: false }
  })
  const bossMaxHp = 105 * heroes.length
  const events = ['At the Ember Crown’s shattered gate, the Goblin King bars your way.']
  return { heroes, bossMaxHp, bossHp: bossMaxHp, round: 1, actor: 0, outcome: 'active', events }
}

export function rollAmount(power: number, roll: number) {
  const multiplier = [0, 0, .5, .5, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1.5, 1.5, 1.5, 2, 2][roll]
  return Math.round(power * multiplier)
}

export function playTurn(state: Battle, name: string, targetId: string, random: (max: number) => number): Battle | null {
  if (state.outcome !== 'active') return null
  const battle = structuredClone(state)
  const actor = battle.heroes[battle.actor]
  if (!affordable(battle, actor)) return null
  if (name === 'pass') {
    battle.events.push(`${actor.name} passes.`)
  } else {
    const ability = abilities(actor).find(choice => choice.name === name)
    if (!ability || ability.cost > actor.ap || !targets(battle, ability.effect).some(hero => hero.id === targetId)) return null
    const target = battle.heroes.find(hero => hero.id === targetId)
    actor.ap -= ability.cost
    if (ability.effect === 'guard') {
      actor.guarded = true
      battle.events.push(`${actor.name} raises a guard.`)
    } else if (ability.effect === 'revive' && target) {
      target.hp = Math.min(target.maxHp, ability.power)
      battle.events.push(`${actor.name} rallies ${target.name} to ${target.hp} HP.`)
    } else {
      const roll = random(20) + 1
      const amount = rollAmount(ability.power, roll)
      if (ability.effect === 'damage') {
        const dealt = Math.min(battle.bossHp, amount)
        battle.bossHp -= dealt
        battle.events.push(`${actor.name} uses ${name}. D20: ${roll}. ${dealt} damage.`)
      } else if (target) {
        const healed = Math.min(target.maxHp - target.hp, amount)
        target.hp += healed
        battle.events.push(`${actor.name} uses ${name}. D20: ${roll}. ${target.name} recovers ${healed} HP.`)
      }
    }
  }

  if (battle.bossHp === 0) {
    battle.outcome = 'victory'
    battle.events.push('The Goblin King falls. The gate to the Ember Crown stands open.')
    return battle
  }

  const canAct = (hero: Hero) => affordable(battle, hero)
  if (battle.heroes.some(canAct)) {
    const next = battle.heroes.findIndex((hero, index) => index > battle.actor && canAct(hero))
    if (next >= 0) {
      battle.actor = next
      return battle
    }

    const living = battle.heroes.filter(hero => hero.hp > 0)
    const roar = random(2) === 1
    const victims = roar ? living : [living[random(living.length)]]
    const roll = random(20) + 1
    const damage = rollAmount(roar ? 12 : 25, roll)
    battle.events.push(`The Goblin King uses ${roar ? 'Roar' : 'Slash'}. D20: ${roll}.`)
    for (const hero of victims) {
      const taken = Math.min(hero.hp, Math.round(damage * (hero.guarded ? .5 : 1)))
      hero.hp -= taken
      battle.events.push(`${hero.name} takes ${taken} damage${hero.hp === 0 ? ' and falls unconscious' : ''}.`)
    }
    for (const hero of battle.heroes) hero.guarded = false
    const nextRound = battle.heroes.findIndex(canAct)
    if (nextRound >= 0 && battle.round < 10) {
      battle.round += 1
      battle.actor = nextRound
      return battle
    }
  }

  battle.outcome = 'defeat'
  battle.events.push(battle.round === 10 ? 'The gate closes. The party can return next week.' : 'The party retreats and can return next week.')
  return battle
}
