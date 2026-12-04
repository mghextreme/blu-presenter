import { SongPart, SongReference } from 'src/entities';
import { OrganizationRoleOptions } from 'src/types';

export interface SongWithRoleViewModel {
  id: number;
  title: string;
  artist: string | null;
  language: string;
  blocks: SongPart[];
  references: SongReference[];
  bpm: number | null;
  musicalKey: string | null;
  tags: string[];
  notes: string | null;
  hasChords: boolean;
  organization: {
    id: number;
    name: string;
    role?: OrganizationRoleOptions;
  } | null;
}
