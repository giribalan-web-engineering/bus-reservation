import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import Header from './components/Header';
import Home from './pages/Home';
import Login from './pages/Login';
import Signup from './pages/Signup';
import BusSearch from './pages/BusSearch';
import SeatSelection from './pages/SeatSelection';
import BookingConfirmation from './pages/BookingConfirmation';
import MyBookings from './pages/MyBookings';
import Profile from './pages/Profile';
import AddBus from './pages/AddBus';
import AdminLogin from "./pages/AdminLogin";
import AdminDashboard from "./pages/AdminDashboard";
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { BookingProvider } from './contexts/BookingContext';

function AppRoutes() {
  const { user } = useAuth();
  const location = useLocation();

  // Check if current path is an admin route
  const isAdminRoute = location.pathname === '/admin' || location.pathname === '/dashboard' || location.pathname === '/add-bus';

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Conditionally render Header only for non-admin routes */}
      {!isAdminRoute && <Header />}

      <main className={!isAdminRoute ? "pt-16" : ""}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={!user ? <Login /> : <Navigate to="/" />} />
          <Route path="/signup" element={!user ? <Signup /> : <Navigate to="/" />} />
          <Route path="/search" element={<BusSearch />} />
          <Route path="/add-bus" element={<AddBus />} />
          <Route path="/admin" element={<AdminLogin />} />
          <Route path="/dashboard" element={<AdminDashboard />} />

          <Route
            path="/seat-selection/:busId"
            element={user ? <SeatSelection /> : <Navigate to="/login" />}
          />
          <Route
            path="/booking-confirmation"
            element={user ? <BookingConfirmation /> : <Navigate to="/login" />}
          />
          <Route
            path="/my-bookings"
            element={user ? <MyBookings /> : <Navigate to="/login" />}
          />
          <Route
            path="/profile"
            element={user ? <Profile /> : <Navigate to="/login" />}
          />
        </Routes>
      </main>
    </div>
  );
}

function App() {
  return (
    <AuthProvider>
      <BookingProvider>
        <Router>
          <AppRoutes />
        </Router>
      </BookingProvider>
    </AuthProvider>
  );
}


export default App;