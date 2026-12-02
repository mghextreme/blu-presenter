import { IsInt, Min } from 'class-validator';

export class TransferScheduleToOrganizationDto {
  @IsInt()
  @Min(1)
  scheduleId: number;

  @IsInt()
  @Min(1)
  organizationId: number;
}
