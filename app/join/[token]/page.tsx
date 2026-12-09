import { redeemInvite } from '../../actions'

export default async function Join({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params
  return (
    <main className="auth">
      <h1>Join your family guild</h1>
      <p>Accept this invitation to create your hero and log your sessions on this device.</p>
      <form action={redeemInvite}>
        <input type="hidden" name="invite" value={token} />
        <button>Accept invitation</button>
      </form>
    </main>
  )
}
