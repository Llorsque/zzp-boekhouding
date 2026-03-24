import { Routes, Route, Navigate } from 'react-router-dom'
import Layout from './components/layout/Layout'
import Dashboard from './pages/Dashboard'
import Klanten from './pages/Klanten'
import KlantDetail from './pages/KlantDetail'
import Facturen from './pages/Facturen'
import FactuurForm from './pages/FactuurForm'
import Offertes from './pages/Offertes'
import OfferteForm from './pages/OfferteForm'
import Uitgaven from './pages/Uitgaven'
import BTWAangifte from './pages/BTWAangifte'
import JaarOverzicht from './pages/JaarOverzicht'
import Instellingen from './pages/Instellingen'

export default function App() {
  return (
    <Layout>
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/klanten" element={<Klanten />} />
        <Route path="/klanten/:id" element={<KlantDetail />} />
        <Route path="/facturen" element={<Facturen />} />
        <Route path="/facturen/nieuw" element={<FactuurForm />} />
        <Route path="/facturen/:id/bewerken" element={<FactuurForm />} />
        <Route path="/offertes" element={<Offertes />} />
        <Route path="/offertes/nieuw" element={<OfferteForm />} />
        <Route path="/offertes/:id/bewerken" element={<OfferteForm />} />
        <Route path="/uitgaven" element={<Uitgaven />} />
        <Route path="/btw-aangifte" element={<BTWAangifte />} />
        <Route path="/jaaroverzicht" element={<JaarOverzicht />} />
        <Route path="/instellingen" element={<Instellingen />} />
      </Routes>
    </Layout>
  )
}
