import {
  ArrayMaxSize,
  IsArray,
  IsInt,
  IsOptional,
  IsString,
  Length,
  Matches,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { Transform } from 'class-transformer';
import {
  MAX_BPM,
  MAX_NOTES_LENGTH,
  MAX_TAG_LENGTH,
  MAX_TAGS,
  MUSICAL_KEY_PATTERN,
  normalizeTags,
} from './song-metadata';

export class SongMetadataDto {
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(MAX_BPM)
  bpm?: number | null;

  @IsOptional()
  @Matches(MUSICAL_KEY_PATTERN)
  musicalKey?: string | null;

  @IsOptional()
  @Transform(({ value }: { value: unknown }) =>
    Array.isArray(value) ? normalizeTags(value) : value,
  )
  @IsArray()
  @ArrayMaxSize(MAX_TAGS)
  @IsString({ each: true })
  @Length(1, MAX_TAG_LENGTH, { each: true })
  tags?: string[];

  @IsOptional()
  @IsString()
  @MaxLength(MAX_NOTES_LENGTH)
  notes?: string | null;
}
