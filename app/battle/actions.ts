'use server'

import { redirect } from 'next/navigation'
import { isUuid, startBattle, submitTurn } from '../../lib/battle-store'
import { session } from '../../lib/store'

export async function startEncounter(form: FormData) {
  const viewer = await session()
  if (!viewer) redirect('/')
  const practice = form.get('practice') === 'true'
  const battle = await startBattle(viewer, practice, form.getAll('prep').map(String))
  if (!battle) redirect(practice ? '/battle?practice=1&notice=unavailable' : '/battle?notice=unavailable')
  redirect('/battle?id=' + battle.id)
}

export async function takeTurn(form: FormData) {
  const viewer = await session()
  if (!viewer) redirect('/')
  const battleId = String(form.get('battle') ?? '')
  if (!isUuid(battleId)) redirect('/battle')
  const result = await submitTurn(viewer, {
    battleId, actionId: String(form.get('action') ?? ''),
    version: Number(form.get('version')), ability: String(form.get('ability') ?? ''),
    target: String(form.get('target') ?? '')
  })
  redirect('/battle?id=' + battleId + (result === 'saved' ? '' : '&notice=' + result))
}
