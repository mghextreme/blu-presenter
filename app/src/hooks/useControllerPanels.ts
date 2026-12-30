import { create } from 'zustand';
import { PlanPage } from '@/types';

export type ControllerPanel = 'plan' | 'schedule' | 'live';

interface ControllerPanelsState {
  /** Which controller panel is active (drives the mobile panel tabs). */
  activePanel: ControllerPanel;
  /** Page shown inside the Plan panel. */
  planPage: PlanPage;
  setActivePanel: (panel: ControllerPanel) => void;
  setPlanPage: (page: PlanPage) => void;
  /** Opens the Plan panel on the configuration (broadcast settings) page. */
  openBroadcastSettings: () => void;
}

// Shared, non-persisted UI state for the controller panels. Lives outside the
// ControllerProvider context so controls in the navbar (e.g. the broadcast
// badge) can drive the panels rendered by the controller route.
export const useControllerPanels = create<ControllerPanelsState>()((set) => ({
  activePanel: 'plan',
  planPage: 'menu',
  setActivePanel: (panel) => set({ activePanel: panel }),
  setPlanPage: (page) => set({ planPage: page }),
  openBroadcastSettings: () => set({ activePanel: 'plan', planPage: 'configuration' }),
}));
