import { HeartPulse } from 'lucide-react';
import { useAuth } from './context/AuthContext';
import { DemoBar } from './components/DemoBar';
import { LoginPage } from './pages/LoginPage';
import { CaregiverApp } from './pages/caregiver/CaregiverApp';
import { FamilyApp } from './pages/family/FamilyApp';
import { DoctorApp } from './pages/doctor/DoctorApp';
import { KinesiologistApp } from './pages/kinesiologist/KinesiologistApp';
import { AdminApp } from './pages/admin/AdminApp';

export function App() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-slate-50">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-teal-600 text-white shadow-lg shadow-teal-600/20">
          <HeartPulse className="h-6 w-6 animate-pulse" />
        </div>
        <p className="text-sm font-semibold text-slate-600">Cargando Clan Salud...</p>
      </div>
    );
  }

  if (!user) {
    return <LoginPage />;
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <DemoBar />
      {user.role === 'caregiver' && <CaregiverApp />}
      {user.role === 'family' && <FamilyApp />}
      {user.role === 'doctor' && <DoctorApp />}
      {user.role === 'kinesiologist' && <KinesiologistApp />}
      {user.role === 'admin' && <AdminApp />}
    </div>
  );
}
