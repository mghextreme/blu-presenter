import {
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  MaxLength,
  ValidateIf,
} from 'class-validator';

export const SCHEDULE_ITEM_TYPES = [
  'song',
  'text',
  'comment',
  'media',
] as const;

const isMedia = (item: ScheduleItemDto) => item.type === 'media';

/** A schedule item as stored; song contents are resolved from the song on read. */
export class ScheduleItemDto {
  @IsIn(SCHEDULE_ITEM_TYPES)
  type: (typeof SCHEDULE_ITEM_TYPES)[number];

  /** The song id. */
  @ValidateIf((item: ScheduleItemDto) => item.type === 'song')
  @IsInt()
  id?: number;

  @IsOptional()
  @IsString()
  secret?: string;

  @IsOptional()
  @IsString()
  title?: string;

  @IsOptional()
  @IsString()
  artist?: string;

  @IsOptional()
  @IsString()
  subtitle?: string;

  /** Identifies a file kept on the presenter's device; the file itself is never uploaded. */
  @ValidateIf(isMedia)
  @IsUUID()
  mediaKey?: string;

  @ValidateIf(isMedia)
  @IsString()
  @MaxLength(255)
  fileName?: string;

  @ValidateIf(isMedia)
  @Matches(/^(image|video)\/[\w.+-]+$/)
  mimeType?: string;
}
