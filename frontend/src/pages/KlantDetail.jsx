import { useParams, Link } from 'react-router-dom'
export default function KlantDetail() {
  const { id } = useParams()
  return <div className="p-6"><Link to="/klanten" className="text-primary-600">← Terug naar klanten</Link><p className="mt-4 text-gray-500">Klant ID: {id}</p></div>
}
