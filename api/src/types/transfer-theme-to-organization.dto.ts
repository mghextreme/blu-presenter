import { IsInt, Min } from 'class-validator';

export class TransferThemeToOrganizationDto {
  @IsInt()
  @Min(1)
  themeId: number;

  @IsInt()
  @Min(1)
  organizationId: number;
}
