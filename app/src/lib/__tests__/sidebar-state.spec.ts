import { describe, it, expect } from 'vite-plus/test';
import { isSidebarOpenByDefault } from '../sidebar-state';

describe('isSidebarOpenByDefault', () => {
  it('opens the sidebar when nothing was saved', () => {
    expect(isSidebarOpenByDefault('')).toBe(true);
  });

  it('keeps the sidebar collapsed when the user collapsed it', () => {
    expect(isSidebarOpenByDefault('theme=dark; sidebar_state=false; lang=en')).toBe(false);
  });

  it('opens the sidebar when the user expanded it', () => {
    expect(isSidebarOpenByDefault('sidebar_state=true')).toBe(true);
  });
});
