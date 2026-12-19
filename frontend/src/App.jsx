import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import MainLayout from './components/MainLayout';
import AdminLayout from './components/AdminLayout';
import { lazy, Suspense } from 'react';
import Landing from './pages/Landing';
import { About, Contact, Profile, MissingPage } from './pages/RentalInfo';
import './drive.css';
import CarCatalog from './pages/CarCatalog';
import MyReservations from './pages/MyReservations';
import Verification from './pages/Verification';
import DriverConsole from './pages/DriverConsole';
import AdminDashboard from './pages/AdminDashboard';
import AuthPage from './pages/AuthPage';
import ProtectedRoute from './components/ProtectedRoute';
import AdminRoute from './components/AdminRoute';
import { AnimatePresence } from 'framer-motion';

const Studio = lazy(() => import('./pages/Studio'));
const Home = lazy(() => import('./pages/Home'));
const VehicleDetails = lazy(() => import('./pages/VehicleDetails'));
const Compare = lazy(() => import('./pages/Compare'));
const Booking = lazy(() => import('./pages/Booking'));
const ReservationStart = lazy(() => import('./pages/ReservationStart'));

function App() {
  return (
    <Router>
      <AnimatePresence mode="wait">
        <Suspense fallback={<p className="drive-wrap drive-page" role="status">Loading page…</p>}><Routes>
          <Route element={<MainLayout />}>
            <Route path="/" element={<Landing />} />
            <Route path="/studio" element={<Studio />} />
            <Route path="/studio/road" element={<Home />} />
            <Route path="/fleet" element={<CarCatalog />} />
            <Route path="/fleet/:slug" element={<VehicleDetails />} />
            <Route path="/compare" element={<Compare />} />
            <Route path="/booking" element={<ReservationStart />} />
            <Route path="/booking/:id" element={<Booking />} />
            <Route path="/reservations" element={<ProtectedRoute><MyReservations /></ProtectedRoute>} />
            <Route path="/verify/:bookingId" element={<ProtectedRoute><Verification /></ProtectedRoute>} />
            <Route path="/console/:bookingId" element={<ProtectedRoute><DriverConsole /></ProtectedRoute>} />
            <Route path="/about" element={<About />} />
            <Route path="/contact" element={<Contact />} />
            <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
            <Route path="*" element={<MissingPage />} />
            <Route path="/login" element={<AuthPage mode="login" />} />
            <Route path="/signup" element={<AuthPage mode="signup" />} />
          </Route>
          <Route element={<AdminLayout />}>
            <Route path="/admin" element={<AdminRoute><AdminDashboard /></AdminRoute>} />
          </Route>
        </Routes></Suspense>
      </AnimatePresence>
    </Router>
  );
}

export default App;
