import { describe, it, expect, vi } from 'vite-plus/test';
import { useAuth } from '@/hooks/useAuth';
import { AuthService } from '@/services';
import { loader } from '../logout.loader';

describe('logout loader', () => {
  it('clears the session and sends the user to the login page', async () => {
    useAuth.setState({ isLoggedIn: true, user: { email: 'ana@example.com' } as never });
    const signOut = vi.fn().mockResolvedValue(undefined);
    const authService = { signOut } as unknown as AuthService;

    const response = await loader({ authService });

    expect(signOut).toHaveBeenCalled();
    expect(useAuth.getState().isLoggedIn).toBe(false);
    expect(response.status).toBe(302);
    expect(response.headers.get('Location')).toBe('/login');
  });
});
