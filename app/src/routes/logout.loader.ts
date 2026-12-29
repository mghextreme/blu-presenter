import { redirect } from 'react-router';
import { AuthService } from '@/services';
import { useAuth } from '@/hooks/useAuth';

/** Signing out is a navigation, so guards such as the controller's leave confirmation can stop it. */
export async function loader({ authService }: { authService: AuthService }) {
  await authService.signOut();
  useAuth.getState().signOut();
  return redirect('/login');
}
