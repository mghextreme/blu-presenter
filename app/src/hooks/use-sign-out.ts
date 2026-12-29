import { useNavigate } from 'react-router';
import { useAuth } from '@/hooks/useAuth';
import { useServices } from '@/hooks/useServices';

export function useSignOut() {
  const navigate = useNavigate();
  const { signOut } = useAuth();
  const { authService } = useServices();

  return async () => {
    await authService.signOut();
    signOut();
    void navigate('/login', { replace: true });
  };
}
