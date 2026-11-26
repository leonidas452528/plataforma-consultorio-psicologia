import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { Toaster } from '@/components/ui/toaster';
import Navbar from '@/components/Navbar';
import Home from '@/pages/Home';
import About from '@/pages/About';
import Activity from '@/pages/Activity';
import Contact from '@/pages/Contact';
import Dashboard from '@/pages/Dashboard';
import DashboardAccess from '@/pages/DashboardAccess';
import AdminLogin from '@/pages/AdminLogin';
import AdminDashboard from '@/pages/AdminDashboard';
import Chatbot from '@/components/Chatbot';

function App() {
  return (
    <Router future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <div className="min-h-screen">
        <Navbar />
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/acerca-de" element={<About />} />
          <Route path="/actividad" element={<Activity />} />
          <Route path="/contacto" element={<Contact />} />
          <Route path="/dashboard" element={<DashboardAccess />} />
          <Route path="/admin-login" element={<AdminLogin />} />
          <Route path="/dashboard-admin" element={<AdminDashboard />} />
        </Routes>
        <Toaster />
        <Chatbot />
      </div>
    </Router>
  );
}

export default App;