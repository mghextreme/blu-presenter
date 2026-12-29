import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { FindOperator } from 'typeorm';
import {
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { SongsService } from '../songs.service';
import { Song, SongVcsFile, User } from '../../entities';
import { SongTextFormatService } from '../text-format/song-text-format.service';
import { OrganizationsService } from '../../organizations/organizations.service';
import { UsersService } from '../../users/users.service';

const VALID_TEXT =
  '---\nschemaVersion: 1\nlanguage: en\n---\n\n# Amazing Grace\n## John Newton\n\n### [V1] Verse 1\n* F#            A#m\n- Amazing grace, how sweet the sound\n';

const USER = { id: 42 } as User;

/** Evaluates the TypeORM operators the search builds for orgId against one song's orgId. */
function matchesOrgId(
  condition: FindOperator<unknown>,
  orgId: number | null,
): boolean {
  switch (condition.type) {
    case 'in':
      return (condition.value as (number | null)[]).includes(orgId);
    case 'isNull':
      return orgId === null;
    case 'or':
      return (condition.value as FindOperator<unknown>[]).some((operand) =>
        matchesOrgId(operand, orgId),
      );
    default:
      throw new Error(`Unexpected orgId condition: ${condition.type}`);
  }
}

describe('SongsService.importText', () => {
  let service: SongsService;

  const mockSongsRepository = {
    insert: jest.fn(),
    findOne: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SongsService,
        SongTextFormatService,
        { provide: getRepositoryToken(Song), useValue: mockSongsRepository },
        { provide: OrganizationsService, useValue: {} },
        { provide: UsersService, useValue: {} },
      ],
    }).compile();

    service = module.get<SongsService>(SongsService);
  });

  it('decodes the text and creates the song in the organization', async () => {
    mockSongsRepository.insert.mockResolvedValue({ raw: [{ id: 99 }] });
    mockSongsRepository.findOne.mockResolvedValue({
      id: 99,
      title: 'Amazing Grace',
      artist: 'John Newton',
      language: 'en',
    });

    const result = await service.importText(1, VALID_TEXT);

    expect(result?.id).toBe(99);
    expect(mockSongsRepository.insert).toHaveBeenCalledWith(
      expect.objectContaining({
        orgId: 1,
        title: 'Amazing Grace',
        artist: 'John Newton',
        language: 'en',
        blocks: [
          {
            name: 'Verse 1',
            acronym: 'V1',
            lines: [
              { type: 'chords', content: 'F#            A#m' },
              { type: 'lyrics', content: 'Amazing grace, how sweet the sound' },
            ],
          },
        ],
      }),
    );
  });

  it('omits the language when the text has none', async () => {
    mockSongsRepository.insert.mockResolvedValue({ raw: [{ id: 1 }] });
    mockSongsRepository.findOne.mockResolvedValue({ id: 1 });

    await service.importText(1, '---\nschemaVersion: 1\n---\n\n# T\n## A\n');

    expect(mockSongsRepository.insert).toHaveBeenCalledWith(
      expect.objectContaining({ language: undefined }),
    );
  });

  it('does not mark an imported song as a copy', async () => {
    mockSongsRepository.insert.mockResolvedValue({ raw: [{ id: 1 }] });
    mockSongsRepository.findOne.mockResolvedValue({ id: 1 });

    await service.importText(1, VALID_TEXT);

    const [inserted] = mockSongsRepository.insert.mock.calls[0];
    expect(inserted).not.toHaveProperty('copiedFromId');
    expect(inserted).not.toHaveProperty('copiedAt');
  });

  it('throws BadRequest with the decode error when the text is not in the format', async () => {
    await expect(
      service.importText(1, 'just lyrics\nand more lyrics'),
    ).rejects.toThrow(
      new BadRequestException(
        'Missing frontmatter: file must start with --- (line 1)',
      ),
    );
    expect(mockSongsRepository.insert).not.toHaveBeenCalled();
  });
});

describe('SongsService.advancedSearch', () => {
  let service: SongsService;

  const queryBuilder: Record<string, jest.Mock> = {};
  const mockUsersService = { findUserOrganizations: jest.fn() };

  beforeEach(async () => {
    jest.clearAllMocks();
    for (const method of [
      'addSelect',
      'where',
      'orderBy',
      'setParameter',
      'skip',
      'take',
    ]) {
      queryBuilder[method] = jest.fn().mockReturnValue(queryBuilder);
    }
    queryBuilder.getMany = jest.fn().mockResolvedValue([]);
    mockUsersService.findUserOrganizations.mockResolvedValue([
      { organization: { id: 1 }, role: 'owner' },
      { organization: { id: 2 }, role: 'member' },
    ]);

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SongsService,
        SongTextFormatService,
        {
          provide: getRepositoryToken(Song),
          useValue: { createQueryBuilder: jest.fn(() => queryBuilder) },
        },
        { provide: OrganizationsService, useValue: {} },
        { provide: UsersService, useValue: mockUsersService },
      ],
    }).compile();

    service = module.get<SongsService>(SongsService);
  });

  it('combines prefix full-text with per-token trigram matching', async () => {
    await service.advancedSearch(
      {
        query: 'Amzaing Grcae!',
        organizations: [1],
        queryLanguage: 'en',
      } as any,
      USER,
    );

    const whereObject = queryBuilder.where.mock.calls[0][0][0];
    const findOperator = whereObject.searchVector;
    const sql = findOperator.getSql();

    expect(sql).toContain(
      'searchVector @@ get_combined_tsquery_code(:query, :lang)',
    );
    expect(sql).toContain('OR searchText %> unaccent(lower(:tok0))');
    expect(sql).toContain('AND searchText %> unaccent(lower(:tok1))');
    expect(findOperator.objectLiteralParameters).toEqual({
      query: 'Amzaing Grcae!',
      lang: 'en',
      tok0: 'Amzaing',
      tok1: 'Grcae',
    });

    const rankSelect = queryBuilder.addSelect.mock.calls[0][0];
    expect(rankSelect).toContain('GREATEST(');
    expect(rankSelect).toContain(
      'ts_rank(searchVector, get_combined_tsquery_code(:query, :lang))',
    );
    expect(rankSelect).toContain(
      'similarity(searchText, unaccent(lower(:query))) * 0.1',
    );
    expect(queryBuilder.orderBy).toHaveBeenCalledWith('rank', 'DESC');
  });

  it('skips trigram conditions when no query token is long enough', async () => {
    await service.advancedSearch(
      {
        query: 'a b c!',
        organizations: [1],
        queryLanguage: 'en',
      } as any,
      USER,
    );

    const sql = queryBuilder.where.mock.calls[0][0][0].searchVector.getSql();
    expect(sql).not.toContain('%>');
  });

  it('orders by title and skips ranking when there is no query', async () => {
    await service.advancedSearch({ organizations: [1] } as any, USER);

    expect(queryBuilder.addSelect).not.toHaveBeenCalled();
    expect(queryBuilder.orderBy).toHaveBeenCalledWith('title', 'ASC');
  });

  /**
   * Which songs the organization condition lets through, by their orgId (null is the public
   * archive). The user belongs to organizations 1 and 2, not 3.
   */
  const searchedOrganizations = () => {
    const condition: FindOperator<unknown> =
      queryBuilder.where.mock.calls[0][0][0].orgId;
    return [1, 2, 3, null].filter((orgId) => matchesOrgId(condition, orgId));
  };

  it("searches all of the user's organizations when none is selected", async () => {
    await service.advancedSearch({} as any, USER);

    expect(searchedOrganizations()).toEqual([1, 2]);
  });

  it('searches only the public archive when it is the only selection', async () => {
    await service.advancedSearch({ searchPublicArchive: true } as any, USER);

    expect(searchedOrganizations()).toEqual([null]);
  });

  it('adds the public archive to the selected organizations', async () => {
    await service.advancedSearch(
      { organizations: [1], searchPublicArchive: true } as any,
      USER,
    );

    expect(searchedOrganizations()).toEqual([1, null]);
  });

  it('matches songs that have any of the selected tags', async () => {
    await service.advancedSearch(
      { organizations: [1], tags: ['Christmas', 'Fast'] } as any,
      USER,
    );

    const tagsOperator = queryBuilder.where.mock.calls[0][0][0].tags;
    expect(tagsOperator.getSql('s.tags')).toBe('s.tags && :filterTags');
    expect(tagsOperator.objectLiteralParameters).toEqual({
      filterTags: ['Christmas', 'Fast'],
    });
  });

  it('does not filter by tags when none are selected', async () => {
    await service.advancedSearch({ organizations: [1], tags: [] } as any, USER);

    expect(queryBuilder.where.mock.calls[0][0][0].tags).toBeUndefined();
  });
});

describe('SongsService.findTags', () => {
  let service: SongsService;

  const queryBuilder: Record<string, jest.Mock> = {};
  const mockUsersService = { findUserOrganizations: jest.fn() };

  beforeEach(async () => {
    jest.clearAllMocks();
    queryBuilder.select = jest.fn().mockReturnValue(queryBuilder);
    queryBuilder.where = jest.fn().mockReturnValue(queryBuilder);
    queryBuilder.getRawMany = jest
      .fn()
      .mockResolvedValue([{ tag: 'fast' }, { tag: 'Christmas' }]);
    mockUsersService.findUserOrganizations.mockResolvedValue([
      { organization: { id: 1 }, role: 'owner' },
      { organization: { id: 2 }, role: 'guest' },
    ]);

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SongsService,
        SongTextFormatService,
        {
          provide: getRepositoryToken(Song),
          useValue: { createQueryBuilder: jest.fn(() => queryBuilder) },
        },
        { provide: OrganizationsService, useValue: {} },
        { provide: UsersService, useValue: mockUsersService },
      ],
    }).compile();

    service = module.get<SongsService>(SongsService);
  });

  it("returns the tags of the user's organizations sorted ignoring case", async () => {
    const tags = await service.findTags(USER);

    expect(tags).toEqual(['Christmas', 'fast']);
    expect(queryBuilder.where).toHaveBeenCalledWith('s.orgId IN (:...orgIds)', {
      orgIds: [1, 2],
    });
  });

  it('limits the tags to the requested organizations', async () => {
    await service.findTags(USER, [2]);

    expect(queryBuilder.where).toHaveBeenCalledWith('s.orgId IN (:...orgIds)', {
      orgIds: [2],
    });
  });

  it("rejects an organization the user doesn't belong to", async () => {
    await expect(service.findTags(USER, [3])).rejects.toThrow(
      ForbiddenException,
    );
    expect(queryBuilder.getRawMany).not.toHaveBeenCalled();
  });
});

describe('SongsService.update', () => {
  let service: SongsService;

  const mockSongsRepository = {
    findOneBy: jest.fn(),
    save: jest.fn((song: Song) => Promise.resolve(song)),
  };

  const storedSong = () =>
    ({
      id: 5,
      orgId: 1,
      title: 'Song',
      bpm: 72,
      musicalKey: 'G',
      tags: ['Fast'],
      notes: 'Capo 2',
    }) as Song;

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SongsService,
        SongTextFormatService,
        { provide: getRepositoryToken(Song), useValue: mockSongsRepository },
        { provide: OrganizationsService, useValue: {} },
        { provide: UsersService, useValue: {} },
      ],
    }).compile();

    service = module.get<SongsService>(SongsService);
  });

  it('keeps BPM, key, tags and notes when they are left out', async () => {
    mockSongsRepository.findOneBy.mockResolvedValue(storedSong());

    const result = await service.update(1, 5, {
      id: 5,
      title: 'Song',
      blocks: [],
    });

    expect(result).toMatchObject({
      bpm: 72,
      musicalKey: 'G',
      tags: ['Fast'],
      notes: 'Capo 2',
    });
  });

  it('clears BPM, key, tags and notes sent as empty', async () => {
    mockSongsRepository.findOneBy.mockResolvedValue(storedSong());

    const result = await service.update(1, 5, {
      id: 5,
      title: 'Song',
      blocks: [],
      bpm: null,
      musicalKey: '',
      tags: [],
      notes: '',
    });

    expect(result).toMatchObject({
      bpm: null,
      musicalKey: null,
      tags: [],
      notes: null,
    });
  });
});

describe('SongsService transfer to another organization', () => {
  let service: SongsService;

  const transaction = {
    delete: jest.fn(),
    update: jest.fn(),
  };
  const mockSongsRepository = {
    insert: jest.fn(),
    findOne: jest.fn(),
    findOneBy: jest.fn(),
    manager: {
      transaction: jest.fn((work: (manager: unknown) => Promise<void>) =>
        work(transaction),
      ),
    },
  };
  const mockOrganizationsService = {
    userRole: jest.fn(),
    assertCanWriteTo: OrganizationsService.prototype.assertCanWriteTo,
    assertCanMoveTo: OrganizationsService.prototype.assertCanMoveTo,
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    mockOrganizationsService.userRole.mockResolvedValue('member');
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SongsService,
        SongTextFormatService,
        { provide: getRepositoryToken(Song), useValue: mockSongsRepository },
        { provide: OrganizationsService, useValue: mockOrganizationsService },
        { provide: UsersService, useValue: {} },
      ],
    }).compile();

    service = module.get<SongsService>(SongsService);
  });

  it('waits for the copy to be created and propagates its failure', async () => {
    mockSongsRepository.findOne.mockResolvedValue({
      id: 5,
      title: 'Song',
      artist: 'Artist',
      language: 'en',
      blocks: [],
      references: [],
    });
    mockSongsRepository.insert.mockRejectedValue(new Error('insert failed'));

    await expect(service.copyToOrganization(1, 5, 2, 7)).rejects.toThrow(
      'insert failed',
    );
    expect(mockSongsRepository.insert).toHaveBeenCalledWith(
      expect.objectContaining({ orgId: 2, title: 'Song' }),
    );
  });

  it('records the source song and the copy time on the copy', async () => {
    mockSongsRepository.findOne.mockResolvedValue({
      id: 5,
      title: 'Song',
      blocks: [],
      references: [],
    });
    mockSongsRepository.insert.mockResolvedValue({ raw: [{ id: 6 }] });

    await service.copyToOrganization(1, 5, 2, 7);

    expect(mockSongsRepository.insert).toHaveBeenCalledWith(
      expect.objectContaining({
        orgId: 2,
        copiedFromId: 5,
        copiedAt: expect.any(Function),
      }),
    );
  });

  it('copies BPM, key, tags and notes', async () => {
    mockSongsRepository.findOne.mockResolvedValue({
      id: 5,
      title: 'Song',
      blocks: [],
      references: [],
      bpm: 72,
      musicalKey: 'Bbm',
      tags: ['Fast'],
      notes: 'Capo 2',
    });
    mockSongsRepository.insert.mockResolvedValue({ raw: [{ id: 6 }] });

    await service.copyToOrganization(1, 5, 2, 7);

    expect(mockSongsRepository.insert).toHaveBeenCalledWith(
      expect.objectContaining({
        bpm: 72,
        musicalKey: 'Bbm',
        tags: ['Fast'],
        notes: 'Capo 2',
      }),
    );
  });

  it('hides a copy target where the user is only a guest', async () => {
    mockSongsRepository.findOne.mockResolvedValue({ id: 5, title: 'Song' });
    mockOrganizationsService.userRole.mockResolvedValue('guest');

    await expect(service.copyToOrganization(1, 5, 2, 7)).rejects.toThrow(
      NotFoundException,
    );
    expect(mockSongsRepository.insert).not.toHaveBeenCalled();
  });

  it('moves the song to the target and unlinks it from its repository sync', async () => {
    mockSongsRepository.findOneBy.mockResolvedValue({ id: 5, orgId: 1 });

    await service.moveToOrganization(1, 5, 2, 7);

    expect(transaction.delete).toHaveBeenCalledWith(SongVcsFile, {
      songId: 5,
    });
    expect(transaction.update).toHaveBeenCalledWith(Song, 5, { orgId: 2 });
  });

  it('rejects moving into the same organization', async () => {
    mockSongsRepository.findOneBy.mockResolvedValue({ id: 5, orgId: 1 });

    await expect(service.moveToOrganization(1, 5, 1, 7)).rejects.toThrow(
      BadRequestException,
    );
    expect(transaction.update).not.toHaveBeenCalled();
  });

  it('hides a move target where the user is only a guest', async () => {
    mockSongsRepository.findOneBy.mockResolvedValue({ id: 5, orgId: 1 });
    mockOrganizationsService.userRole.mockResolvedValue('guest');

    await expect(service.moveToOrganization(1, 5, 2, 7)).rejects.toThrow(
      NotFoundException,
    );
    expect(transaction.update).not.toHaveBeenCalled();
  });

  it('does not find a song from another organization', async () => {
    mockSongsRepository.findOneBy.mockResolvedValue(null);

    await expect(service.moveToOrganization(1, 5, 2, 7)).rejects.toThrow(
      NotFoundException,
    );
  });
});
