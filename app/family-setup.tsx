'use client'

import { useState } from 'react'
import { maxPartySize, participationTiers } from '../lib/party'
import { register } from './actions'

export default function FamilySetup() {
  const [size, setSize] = useState(4)
  return (
    <form action={register} className="fields">
      <label>Party size
        <select name="size" value={size} onChange={event => setSize(Number(event.target.value))}>
          {Array.from({ length: maxPartySize }, (_, index) => index + 1).map(count => (
            <option key={count} value={count}>{count}</option>
          ))}
        </select>
      </label>
      <label>Family name<input name="family" maxLength={48} required /></label>
      <label>Parent email<input type="email" name="email" autoComplete="section-signup username" required /></label>
      <label>Parent password
        <input type="password" name="password" minLength={12} maxLength={128}
          autoComplete="section-signup new-password" aria-describedby="signup-password-hint" required />
        <small id="signup-password-hint">Use 12–128 characters.</small>
      </label>
      <fieldset className="member-fields">
        <legend>Party members</legend>
        {Array.from({ length: size }, (_, index) => (
          <div className="grid" key={index}>
            <label>Member {index + 1} name<input name={'member-' + index} maxLength={48} required /></label>
            <label>Member {index + 1} participation
              <select name={'tier-' + index}>
                {participationTiers.map(tier => <option key={tier.value} value={tier.value}>{tier.label}</option>)}
              </select>
            </label>
          </div>
        ))}
      </fieldset>
      <button>Create family</button>
    </form>
  )
}
