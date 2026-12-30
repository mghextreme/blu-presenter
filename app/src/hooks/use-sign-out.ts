import { useNavigate } from 'react-router';

export function useSignOut() {
  const navigate = useNavigate();

  return () => navigate('/logout', { replace: true });
}
