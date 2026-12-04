import {
  Body,
  Controller,
  Delete,
  Get,
  NotFoundException,
  Param,
  ParseArrayPipe,
  Post,
  Put,
  Query,
  Res,
} from '@nestjs/common';
import {
  ApiTags,
  ApiBearerAuth,
  ApiHeader,
  ApiProduces,
} from '@nestjs/swagger';
import { Response } from 'express';
import { Song, User } from 'src/entities';
import {
  SearchSongDto,
  TransferSongToOrganizationDto,
  CreateSongDto,
  ImportSongTextDto,
  UpdateSongDto,
} from 'src/types';
import { SongsService } from './songs.service';
import { SongTextFormatService } from './text-format/song-text-format.service';
import { OrganizationRole } from 'src/auth/organization-role.decorator';
import { SongWithRoleViewModel } from 'src/models/song-with-role.view-model';
import {
  CurrentUser,
  OptionalUser,
  OrgId,
} from 'src/auth/request-context.decorator';
import { Public } from 'src/supabase/public.decorator';
import { slugify } from 'src/utils/slug';

@Controller('songs')
@ApiTags('songs')
@ApiBearerAuth('JWT-auth')
@ApiHeader({
  name: 'Organization',
  description: 'Organization ID',
  required: false,
})
export class SongsController {
  constructor(
    private readonly songsService: SongsService,
    private readonly songTextFormat: SongTextFormatService,
  ) {}

  @Get('tags')
  async findTags(
    @CurrentUser() user: User,
    @Query(
      'organizations',
      new ParseArrayPipe({ items: Number, optional: true }),
    )
    organizations?: number[],
  ): Promise<string[]> {
    return await this.songsService.findTags(user, organizations);
  }

  @Public()
  @Get(':id')
  async findOne(
    @OptionalUser() user: User | undefined,
    @Param('id') id: number,
    @Query('secret') secret?: string,
  ): Promise<SongWithRoleViewModel | null> {
    return await this.songsService.findOneInAnyOrgOrBySecret(id, secret, user);
  }

  @Public()
  @Get(':id/export')
  @ApiProduces('text/markdown')
  async export(
    @OptionalUser() user: User | undefined,
    @Param('id') id: number,
    @Res() res: Response,
    @Query('secret') secret?: string,
  ): Promise<void> {
    const song = await this.songsService.findOneInAnyOrgOrBySecret(
      id,
      secret,
      user,
    );
    if (!song) {
      throw new NotFoundException();
    }

    const filename = `${slugify(`${song.artist}-${song.title}`) || `song-${song.id}`}.md`;
    res.setHeader('Content-Type', 'text/markdown; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${filename}"; filename*=UTF-8''${encodeURIComponent(filename)}`,
    );
    res.send(this.songTextFormat.encode(song));
  }

  @Post(['search', 'advancedSearch'])
  async search(
    @CurrentUser() user: User,
    @Body() advancedSearchDto: SearchSongDto,
  ): Promise<SongWithRoleViewModel[]> {
    return await this.songsService.advancedSearch(advancedSearchDto, user);
  }

  @Post()
  @OrganizationRole('owner', 'admin', 'member')
  async create(
    @OrgId() orgId: number,
    @Body() createSongDto: CreateSongDto,
  ): Promise<Song | null> {
    return await this.songsService.create(orgId, createSongDto);
  }

  @Post('importText')
  @OrganizationRole('owner', 'admin', 'member')
  async importText(
    @OrgId() orgId: number,
    @Body() importTextDto: ImportSongTextDto,
  ): Promise<Song | null> {
    return await this.songsService.importText(orgId, importTextDto.text);
  }

  @Post('copyToOrganization')
  @OrganizationRole('owner', 'admin', 'member', 'guest')
  async copyToOrganization(
    @OrgId() orgId: number,
    @CurrentUser() user: User,
    @Body() transferDto: TransferSongToOrganizationDto,
  ): Promise<void> {
    await this.songsService.copyToOrganization(
      orgId,
      transferDto.songId,
      transferDto.organizationId,
      user.id,
    );
  }

  @Post('moveToOrganization')
  @OrganizationRole('owner', 'admin')
  async moveToOrganization(
    @OrgId() orgId: number,
    @CurrentUser() user: User,
    @Body() transferDto: TransferSongToOrganizationDto,
  ): Promise<void> {
    await this.songsService.moveToOrganization(
      orgId,
      transferDto.songId,
      transferDto.organizationId,
      user.id,
    );
  }

  @Put(':id')
  @OrganizationRole('owner', 'admin', 'member')
  async update(
    @OrgId() orgId: number,
    @Param('id') id: number,
    @Body() updateSongDto: UpdateSongDto,
  ): Promise<Song> {
    return await this.songsService.update(orgId, id, updateSongDto);
  }

  @Delete(':id')
  @OrganizationRole('owner', 'admin')
  async delete(@OrgId() orgId: number, @Param('id') id: number): Promise<void> {
    return await this.songsService.delete(orgId, id);
  }
}
