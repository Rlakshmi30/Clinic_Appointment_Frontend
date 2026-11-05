import { Link, Routes, Route } from 'react-router-dom'
import Home from './pages/Home'
import Doctors from './pages/Doctors'
import Appointments from './pages/Appointments'

function App() {
  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white shadow-sm">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          <Link to = "/" className="text-2xl font-bold text-[#ad5389]">
          ClinicCare
          </Link>

          <nav className="flex gap-6 font-medium text-gray-600">
            <Link to="/" className="hover:text-[#3c1053]">Home</Link>
            <Link to="/doctors" className="hover:text-[#3c1053]">Doctors</Link>
            <Link to="/appointments" className="hover:text-[#3c1053]">Appointments</Link>
          </nav>
        </div>
      </header>
      <Routes>
        <Route path="/" element={<Home/>} />
        <Route path="/doctors" element={<Doctors />} />
        <Route path="/appointments" element={<Appointments />} />
      </Routes>
      <footer className="mt-16 bg-gray-900 py-6 text-center text-white">
         © 2026 ClinicCare. All rights reserved
      </footer>

    </div>
  )
}

export default App
