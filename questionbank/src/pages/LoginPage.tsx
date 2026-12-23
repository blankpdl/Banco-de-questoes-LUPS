import { useState, type FormEvent } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { Button } from '@/components/ui/Button'
import { Field } from '@/components/ui/Field'
import { LoadingView } from '@/components/ui/feedback'
import { useAuth } from '@/contexts/AuthContext'
import { errorMessage } from '@/utils/errors'

export default function LoginPage() {
  const { user, isAdmin, loading, signIn, signOut } = useAuth()
  const location = useLocation()
  const from = (location.state as { from?: string } | null)?.from ?? '/questoes'
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  if (loading) return <LoadingView />
  if (user && isAdmin) return <Navigate to={from} replace />

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      await signIn(email.trim(), password)
    } catch (err) {
      const msg = errorMessage(err)
      setError(/invalid login/i.test(msg) ? 'E-mail ou senha incorretos.' : msg)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="mx-auto mt-10 max-w-sm">
      <div className="card animate-fade-in p-6">
        <h1 className="text-xl font-semibold">Acesso administrativo</h1>
        <p className="mt-1 text-sm text-mute">A consulta é pública; entrar é necessário apenas para cadastrar, editar e excluir.</p>
        {user && !isAdmin ? (
          <div className="mt-5 space-y-3 text-sm">
            <p className="text-danger">A conta {user.email} não é administradora deste banco.</p>
            <Button onClick={() => void signOut()}>Sair e usar outra conta</Button>
          </div>
        ) : (
          <form onSubmit={(e) => void submit(e)} className="mt-5 space-y-4">
            <Field label="E-mail">
              <input className="input" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
            </Field>
            <Field label="Senha">
              <input className="input" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
            </Field>
            {error && <p className="text-sm text-danger">{error}</p>}
            <Button type="submit" variant="primary" className="w-full" loading={busy}>
              Entrar
            </Button>
          </form>
        )}
      </div>
    </div>
  )
}
