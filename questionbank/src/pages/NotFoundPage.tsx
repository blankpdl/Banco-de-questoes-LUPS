import { Link } from 'react-router-dom'
import { EmptyState } from '@/components/ui/feedback'

export default function NotFoundPage() {
  return <EmptyState title="Página não encontrada" description="O endereço acessado não existe." action={<Link to="/questoes" className="btn btn-primary">Ir para as questões</Link>} />
}
