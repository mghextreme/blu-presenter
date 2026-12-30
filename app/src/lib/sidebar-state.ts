// Same cookie the shadcn SidebarProvider writes whenever the desktop sidebar is toggled.
const SIDEBAR_STATE_COOKIE = 'sidebar_state';

export function isSidebarOpenByDefault(cookie: string = document.cookie): boolean {
  return !cookie.split(/;\s*/).includes(`${SIDEBAR_STATE_COOKIE}=false`);
}
