import { ISongPart } from './song-part.interface';
import { ISongReference } from './song-reference.interface';
import { SupportedLanguage } from './supported-language.type';

export interface ISong {
  id: number;
  language?: SupportedLanguage;
  title: string;
  artist?: string;
  updatedAt?: string;
  blocks?: ISongPart[];
  references?: ISongReference[];
  bpm?: number | null;
  musicalKey?: string | null;
  tags?: string[];
  notes?: string | null;
  secret?: string;
  hasChords?: boolean;
}
