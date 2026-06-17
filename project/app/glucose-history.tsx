import { GlucoseHistoryScreen } from '../components/glucose/GlucoseHistoryScreen';
import { useAuth } from '../contexts/AuthContext';

export default function GlucoseHistoryRoute() {
  const { user } = useAuth();
  return <GlucoseHistoryScreen userName={user?.full_name ?? 'Patient'} />;
}
