import { MotionConfig } from 'framer-motion';
import { useAuthSession } from './features/auth/useAuthSession';
import AppRoutes from './routes/AppRoutes';

export default function App() {
  useAuthSession();
  return (
    <MotionConfig reducedMotion="user">
      <AppRoutes />
    </MotionConfig>
  );
}
