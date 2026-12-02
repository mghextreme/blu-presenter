import { IsInt, Min } from 'class-validator';

export class TransferSongToOrganizationDto {
  @IsInt()
  @Min(1)
  songId: number;

  @IsInt()
  @Min(1)
  organizationId: number;
}
