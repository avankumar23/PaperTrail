import {
  BrowserRouter,
  NavLink,
  Route,
  Routes,
  Navigate,
} from 'react-router-dom'

import { FileCheck2 } from 'lucide-react'
import Dashboard from './pages/Dashboard'
import OrderDetails from './pages/OrderDetails'
import Priorities from './pages/Priorities'
import Tracking from './pages/Tracking'

export default function App() {
  return (
    <BrowserRouter>
      <header className="navbar">
        <div className="brand">
          <FileCheck2 size={28} />
          <span>PaperTrail</span>
        </div>

        <nav>
          <NavLink to="/" end>Orders</NavLink>
          <NavLink to="/priorities">Priorities</NavLink>
          <NavLink to="/track">Customer tracking</NavLink>
        </nav>
      </header>

      <main className="main-container">
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route
            path="/orders/:reference"
            element={<OrderDetails />}
          />
          <Route path="/priorities" element={<Priorities />} />
          <Route path="/track" element={<Tracking />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>

      <footer>
        PaperTrail · Document order management
      </footer>
    </BrowserRouter>
  )
}