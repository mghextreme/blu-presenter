import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import {
  FindOperator,
  FindOptionsWhere,
  In,
  IsNull,
  ObjectLiteral,
  Or,
  Raw,
  Repository,
} from 'typeorm';
import {
  SearchSongDto,
  CreateSongDto,
  OrganizationMembership,
  UpdateSongDto,
  songMetadataOf,
} from 'src/types';
import { Song, SongVcsFile, User } from 'src/entities';
import { OrganizationsService } from 'src/organizations/organizations.service';
import { UsersService } from 'src/users/users.service';
import { SongWithRoleViewModel } from 'src/models/song-with-role.view-model';
import {
  membershipOrgIds,
  withOrganizationRole,
} from 'src/utils/organization-membership';
import { generateRandomSecret } from 'src/utils/secret';
import {
  SongExportData,
  SongTextFormatError,
  SongTextFormatService,
} from './text-format/song-text-format.service';

@Injectable()
export class SongsService {
  constructor(
    @InjectRepository(Song) private readonly songsRepository: Repository<Song>,
    private readonly organizationsService: OrganizationsService,
    private readonly usersService: UsersService,
    private readonly songTextFormat: SongTextFormatService,
  ) {}

  private async findOne(orgId: number, id: number): Promise<Song | null> {
    return this.songsRepository.findOne({
      select: {
        id: true,
        title: true,
        artist: true,
        language: true,
        blocks: true,
        references: true,
        secret: true,
        bpm: true,
        musicalKey: true,
        tags: true,
        notes: true,
        organization: {
          id: true,
          name: true,
        },
      },
      where: {
        id,
        orgId,
      },
    });
  }

  async findOneInAnyOrgOrBySecret(
    id: number,
    secret: string | undefined,
    user: User | undefined,
  ): Promise<SongWithRoleViewModel | null> {
    let whereClause: FindOptionsWhere<Song> | FindOptionsWhere<Song>[];

    let userOrgs: OrganizationMembership[] = [];

    if (user) {
      userOrgs = await this.usersService.findUserOrganizations(user.id);
      const inUserOrgsOrPublic: FindOptionsWhere<Song> = {
        id,
        orgId: Or(In(membershipOrgIds(userOrgs)), IsNull()),
      };
      whereClause = secret
        ? [inUserOrgsOrPublic, { id, secret }]
        : inUserOrgsOrPublic;
    } else {
      whereClause = { id, secret: secret ?? IsNull() };
    }

    const song = await this.songsRepository.findOne({
      select: {
        id: true,
        orgId: true,
        title: true,
        artist: true,
        language: true,
        blocks: true,
        references: true,
        secret: true,
        bpm: true,
        musicalKey: true,
        tags: true,
        notes: true,
        organization: {
          id: true,
          name: true,
        },
      },
      where: whereClause,
      relations: {
        organization: true,
      },
    });

    if (!song) {
      return null;
    }

    return withOrganizationRole(song, userOrgs) as SongWithRoleViewModel;
  }

  async advancedSearch(
    searchDto: SearchSongDto,
    user: User,
  ): Promise<SongWithRoleViewModel[]> {
    const userOrgs = await this.usersService.findUserOrganizations(user.id);
    const orgIdCondition = {
      orgId: this.searchedOrgIdCondition(userOrgs, searchDto),
    };

    const languageCondition =
      searchDto.languages && searchDto.languages.length > 0
        ? { language: In(searchDto.languages) }
        : {};

    const tagsCondition =
      searchDto.tags && searchDto.tags.length > 0
        ? {
            tags: Raw((alias) => `${alias} && :filterTags`, {
              filterTags: searchDto.tags,
            }),
          }
        : {};

    let songsQuery = this.songsRepository.createQueryBuilder('s');
    let whereQuery: ObjectLiteral = {
      ...orgIdCondition,
      ...languageCondition,
      ...tagsCondition,
    };

    const queryLang = !!searchDto.queryLanguage
      ? searchDto.queryLanguage
      : searchDto.languages?.length === 1
        ? searchDto.languages[0]
        : 'en';
    if (searchDto.query) {
      // Each query token (>= 3 chars) must be word-similar to title/artist,
      // so misspelled words still match via the trigram index.
      const tokens = searchDto.query
        .split(/[^a-z0-9]+/i)
        .filter((token) => token.length >= 3);
      const rawParams: Record<string, string> = {
        query: searchDto.query,
        lang: queryLang,
      };
      const trigramCondition = tokens
        .map((token, i) => {
          rawParams[`tok${i}`] = token;
          return `searchText %> unaccent(lower(:tok${i}))`;
        })
        .join(' AND ');

      whereQuery.searchVector = Raw(
        () =>
          `(
            searchVector @@ get_combined_tsquery_code(:query, :lang)
            ${trigramCondition ? `OR ${trigramCondition}` : ''}
          )`,
        rawParams,
      );

      songsQuery = songsQuery.addSelect(
        `GREATEST(
          ts_rank(searchVector, get_combined_tsquery_code(:query, :lang)),
          similarity(searchText, unaccent(lower(:query))) * 0.1
        )`,
        'rank',
      );
    }

    if (searchDto.includeBlocks === true) {
      songsQuery = songsQuery.addSelect('s.blocks');
    }

    songsQuery = songsQuery.where([whereQuery]);

    if (searchDto.query) {
      songsQuery = songsQuery.orderBy('rank', 'DESC');
    } else {
      songsQuery = songsQuery.orderBy('title', 'ASC');
    }

    songsQuery = songsQuery
      .setParameter('query', searchDto.query)
      .setParameter('lang', queryLang);

    const pageSize = searchDto.itemsPerPage ?? 20;
    const page = searchDto.page ?? 1;
    const songs = await songsQuery
      .skip(pageSize * (page - 1))
      .take(pageSize)
      .getMany();

    return songs.map(
      (song) => withOrganizationRole(song, userOrgs) as SongWithRoleViewModel,
    );
  }

  async findTags(user: User, organizations?: number[]): Promise<string[]> {
    const userOrgs = await this.usersService.findUserOrganizations(user.id);
    const orgIds = this.selectedOrgIds(userOrgs, organizations);
    if (orgIds.length === 0) {
      return [];
    }

    const rows = await this.songsRepository
      .createQueryBuilder('s')
      .select('DISTINCT unnest(s.tags)', 'tag')
      .where('s.orgId IN (:...orgIds)', { orgIds })
      .getRawMany<{ tag: string }>();

    return rows
      .map((row) => row.tag)
      .sort((a, b) => a.localeCompare(b, undefined, { sensitivity: 'base' }));
  }

  /** No organizations means all of the user's, unless the public archive is the only selection. */
  private searchedOrgIdCondition(
    userOrgs: OrganizationMembership[],
    { organizations, searchPublicArchive }: SearchSongDto,
  ): FindOperator<number> {
    if (searchPublicArchive && !organizations?.length) {
      return IsNull();
    }

    const orgIds = In(this.selectedOrgIds(userOrgs, organizations));
    return searchPublicArchive ? Or(orgIds, IsNull()) : orgIds;
  }

  private selectedOrgIds(
    userOrgs: OrganizationMembership[],
    requested: number[] | undefined,
  ): number[] {
    const userOrgIds = membershipOrgIds(userOrgs);
    if (!requested || requested.length === 0) {
      return userOrgIds;
    }
    if (!requested.every((id) => userOrgIds.includes(id))) {
      throw new ForbiddenException(
        "You selected an organization which you don't have permissions to access.",
      );
    }
    return requested;
  }

  async create(
    orgId: number,
    createSongDto: CreateSongDto,
    copiedFromId?: number,
  ): Promise<Song | null> {
    const result = await this.songsRepository.insert({
      title: createSongDto.title,
      artist: createSongDto.artist,
      language: createSongDto.language,
      blocks: createSongDto.blocks,
      references: createSongDto.references ?? [],
      ...songMetadataOf(createSongDto),
      secret: generateRandomSecret(10),
      orgId,
      ...(copiedFromId !== undefined && {
        copiedFromId,
        // The database clock sets updatedAt too, so app/DB clock skew can't break comparing them.
        copiedAt: () => 'CURRENT_TIMESTAMP(6)',
      }),
    });
    const songId = result.raw[0].id;

    return this.findOne(orgId, songId);
  }

  async importText(orgId: number, text: string): Promise<Song | null> {
    let data: SongExportData;
    try {
      data = this.songTextFormat.decode(text);
    } catch (error) {
      if (error instanceof SongTextFormatError) {
        throw new BadRequestException(error.message);
      }
      throw error;
    }

    return await this.create(orgId, {
      title: data.title,
      artist: data.artist ?? undefined,
      language: data.language ?? undefined,
      blocks: data.blocks,
      references: data.references,
      ...songMetadataOf(data),
    });
  }

  async update(
    orgId: number,
    id: number,
    updateSongDto: UpdateSongDto,
  ): Promise<Song> {
    const song = await this.songsRepository.findOneBy({ id, orgId });
    if (!song) {
      throw new NotFoundException();
    }

    song.title = updateSongDto.title;
    // An omitted field keeps its stored value.
    if (updateSongDto.artist !== undefined) {
      song.artist = updateSongDto.artist;
    }
    if (updateSongDto.language !== undefined) {
      song.language = updateSongDto.language;
    }
    song.blocks = updateSongDto.blocks;
    song.references = updateSongDto.references ?? [];
    const metadata = songMetadataOf(updateSongDto);
    if (updateSongDto.bpm !== undefined) {
      song.bpm = metadata.bpm;
    }
    if (updateSongDto.musicalKey !== undefined) {
      song.musicalKey = metadata.musicalKey;
    }
    if (updateSongDto.tags !== undefined) {
      song.tags = metadata.tags;
    }
    if (updateSongDto.notes !== undefined) {
      song.notes = metadata.notes;
    }

    const result = await this.songsRepository.save(song);
    return result as Song;
  }

  async delete(orgId: number, id: number): Promise<void> {
    const song = await this.songsRepository.findOneBy({ id, orgId });
    if (!song) {
      throw new NotFoundException();
    }

    await this.songsRepository.delete(id);
  }

  async copyToOrganization(
    orgId: number,
    songId: number,
    organizationId: number,
    userId: number,
  ): Promise<void> {
    const song = await this.findOne(orgId, songId);
    if (!song) {
      throw new NotFoundException('Song not found');
    }

    await this.organizationsService.assertCanWriteTo(organizationId, userId);

    await this.create(
      organizationId,
      {
        title: song.title,
        artist: song.artist ?? undefined,
        language: song.language ?? undefined,
        blocks: song.blocks,
        references: song.references,
        ...songMetadataOf(song),
      },
      song.id,
    );
  }

  /** Unlinks the song from its repository sync, so the source organization's next sync can't overwrite or delete it. */
  async moveToOrganization(
    orgId: number,
    songId: number,
    organizationId: number,
    userId: number,
  ): Promise<void> {
    const song = await this.songsRepository.findOneBy({ id: songId, orgId });
    if (!song) {
      throw new NotFoundException('Song not found');
    }

    await this.organizationsService.assertCanMoveTo(
      orgId,
      organizationId,
      userId,
    );

    await this.songsRepository.manager.transaction(async (manager) => {
      await manager.delete(SongVcsFile, { songId });
      await manager.update(Song, songId, { orgId: organizationId });
    });
  }
}
