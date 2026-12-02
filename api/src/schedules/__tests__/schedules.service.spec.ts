import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import {
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { SchedulesService } from '../schedules.service';
import { Schedule, Song, User } from '../../entities';
import { UsersService } from '../../users/users.service';
import { OrganizationsService } from '../../organizations/organizations.service';

describe('SchedulesService', () => {
  let service: SchedulesService;

  const mockSchedule = (overrides: Partial<Schedule> = {}): Schedule =>
    ({
      id: 1,
      orgId: 1,
      title: 'Test Schedule',
      date: '2026-01-01',
      secret: 'abcdefghij',
      createdBy: 42,
      createdAt: new Date(),
      updatedAt: new Date(),
      ...overrides,
    }) as Schedule;

  const user = { id: 42 } as User;

  const mockSchedulesRepository = {
    findOne: jest.fn(),
    findOneBy: jest.fn(),
    insert: jest.fn(),
    save: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
    createQueryBuilder: jest.fn(),
  };

  const mockSongsRepository = {
    createQueryBuilder: jest.fn(),
  };

  const mockUsersService = {
    findUserOrganizations: jest.fn(),
  };

  const mockOrganizationsService = {
    userRole: jest.fn(),
    isFeatureEnabledInOrg: jest.fn().mockResolvedValue(true),
    assertFeatureEnabled: jest.fn().mockResolvedValue(undefined),
    assertCanWriteTo: OrganizationsService.prototype.assertCanWriteTo,
    assertCanMoveTo: OrganizationsService.prototype.assertCanMoveTo,
  };

  type QueryBuilderMock = ReturnType<typeof mockQueryBuilder>;

  const mockQueryBuilder = () => {
    const builder: {
      select: jest.Mock;
      addSelect: jest.Mock;
      leftJoin: jest.Mock;
      where: jest.Mock;
      andWhere: jest.Mock;
      orderBy: jest.Mock;
      addOrderBy: jest.Mock;
      skip: jest.Mock;
      take: jest.Mock;
      getMany: jest.Mock;
    } = {
      select: jest.fn(),
      addSelect: jest.fn(),
      leftJoin: jest.fn(),
      where: jest.fn(),
      andWhere: jest.fn(),
      orderBy: jest.fn(),
      addOrderBy: jest.fn(),
      skip: jest.fn(),
      take: jest.fn(),
      getMany: jest.fn(),
    };
    for (const method of Object.keys(builder)) {
      if (method === 'getMany') continue;
      builder[method as keyof typeof builder].mockReturnValue(builder);
    }
    builder.getMany.mockResolvedValue([]);
    return builder;
  };

  let queryBuilder: QueryBuilderMock;

  const buildModule = async (): Promise<TestingModule> =>
    Test.createTestingModule({
      providers: [
        SchedulesService,
        {
          provide: getRepositoryToken(Schedule),
          useValue: mockSchedulesRepository,
        },
        {
          provide: getRepositoryToken(Song),
          useValue: mockSongsRepository,
        },
        {
          provide: UsersService,
          useValue: mockUsersService,
        },
        {
          provide: OrganizationsService,
          useValue: mockOrganizationsService,
        },
      ],
    }).compile();

  beforeEach(async () => {
    queryBuilder = mockQueryBuilder();
    mockSchedulesRepository.createQueryBuilder.mockReturnValue(queryBuilder);

    const module = await buildModule();
    service = module.get<SchedulesService>(SchedulesService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('search', () => {
    it('should return schedules for all user organizations, including guest orgs', async () => {
      mockUsersService.findUserOrganizations.mockResolvedValue([
        { organization: { id: 1, name: 'Member Org' }, role: 'member' },
        { organization: { id: 2, name: 'Guest Org' }, role: 'guest' },
      ]);
      const schedules = [mockSchedule({ id: 10, orgId: 1 })];
      queryBuilder.getMany.mockResolvedValue(schedules);

      const result = await service.search({}, user);

      expect(result).toEqual([
        {
          ...schedules[0],
          organization: { id: 1, name: 'Member Org', role: 'member' },
        },
      ]);
      expect(queryBuilder.where).toHaveBeenCalledWith(
        '"schedule"."orgId" IN (:...orgIds)',
        { orgIds: [1, 2] },
      );
    });

    it('should filter by requested organizations when provided', async () => {
      mockUsersService.findUserOrganizations.mockResolvedValue([
        { organization: { id: 1, name: 'Member Org' }, role: 'member' },
        { organization: { id: 2, name: 'Guest Org' }, role: 'guest' },
      ]);

      await service.search({ organizations: [2] }, user);

      expect(queryBuilder.where).toHaveBeenCalledWith(
        '"schedule"."orgId" IN (:...orgIds)',
        { orgIds: [2] },
      );
    });

    it('should throw ForbiddenException when requesting an organization the user does not belong to', async () => {
      mockUsersService.findUserOrganizations.mockResolvedValue([
        { organization: { id: 1, name: 'Member Org' }, role: 'member' },
      ]);

      await expect(
        service.search({ organizations: [999] }, user),
      ).rejects.toThrow(ForbiddenException);
    });

    it('should return an empty array without querying when the user belongs to no organizations', async () => {
      mockUsersService.findUserOrganizations.mockResolvedValue([]);

      const result = await service.search({}, user);

      expect(result).toEqual([]);
      expect(mockSchedulesRepository.createQueryBuilder).not.toHaveBeenCalled();
    });

    it('should map the user role into each schedule organization', async () => {
      mockUsersService.findUserOrganizations.mockResolvedValue([
        { organization: { id: 1, name: 'Guest Org' }, role: 'guest' },
      ]);
      queryBuilder.getMany.mockResolvedValue([
        mockSchedule({ id: 10, orgId: 1 }),
      ]);

      const result = await service.search({}, user);

      expect(result[0].organization).toEqual({
        id: 1,
        name: 'Guest Org',
        role: 'guest',
      });
    });

    it('should filter by title when a query is given', async () => {
      mockUsersService.findUserOrganizations.mockResolvedValue([
        { organization: { id: 1, name: 'Member Org' }, role: 'member' },
      ]);

      await service.search({ query: 'worship' }, user);

      expect(queryBuilder.andWhere).toHaveBeenCalledWith(
        '"schedule"."title" ILIKE :query',
        { query: '%worship%' },
      );
    });

    it('should not filter by title when no query is given', async () => {
      mockUsersService.findUserOrganizations.mockResolvedValue([
        { organization: { id: 1, name: 'Member Org' }, role: 'member' },
      ]);

      await service.search({}, user);

      expect(queryBuilder.andWhere).not.toHaveBeenCalled();
    });

    it('should filter by both date range bounds when given', async () => {
      mockUsersService.findUserOrganizations.mockResolvedValue([
        { organization: { id: 1, name: 'Member Org' }, role: 'member' },
      ]);

      await service.search(
        { dateFrom: '2026-01-01', dateTo: '2026-01-31' },
        user,
      );

      expect(queryBuilder.andWhere).toHaveBeenCalledWith(
        '"schedule"."date" >= :dateFrom',
        { dateFrom: '2026-01-01' },
      );
      expect(queryBuilder.andWhere).toHaveBeenCalledWith(
        '"schedule"."date" <= :dateTo',
        { dateTo: '2026-01-31' },
      );
    });

    it('should filter by only the bound that is given', async () => {
      mockUsersService.findUserOrganizations.mockResolvedValue([
        { organization: { id: 1, name: 'Member Org' }, role: 'member' },
      ]);

      await service.search({ dateFrom: '2026-01-01' }, user);

      expect(queryBuilder.andWhere).toHaveBeenCalledTimes(1);
      expect(queryBuilder.andWhere).toHaveBeenCalledWith(
        '"schedule"."date" >= :dateFrom',
        { dateFrom: '2026-01-01' },
      );
    });

    it('should throw BadRequestException when the date range is inverted', async () => {
      mockUsersService.findUserOrganizations.mockResolvedValue([
        { organization: { id: 1, name: 'Member Org' }, role: 'member' },
      ]);

      await expect(
        service.search({ dateFrom: '2026-02-01', dateTo: '2026-01-01' }, user),
      ).rejects.toThrow(BadRequestException);
      expect(queryBuilder.where).not.toHaveBeenCalled();
    });

    it('should order by the date with a creation date fallback and paginate', async () => {
      mockUsersService.findUserOrganizations.mockResolvedValue([
        { organization: { id: 1, name: 'Member Org' }, role: 'member' },
      ]);

      await service.search({ page: 2, itemsPerPage: 10 }, user);

      expect(queryBuilder.addSelect).toHaveBeenCalledWith(
        'COALESCE("schedule"."date", CAST("schedule"."createdAt" AS DATE))',
        'date_sort',
      );
      expect(queryBuilder.orderBy).toHaveBeenCalledWith('date_sort', 'DESC');
      expect(queryBuilder.addOrderBy).toHaveBeenCalledWith(
        'schedule.id',
        'DESC',
      );
      expect(queryBuilder.skip).toHaveBeenCalledWith(10);
      expect(queryBuilder.take).toHaveBeenCalledWith(10);
    });
  });

  describe('feature gating (schedules disabled per organization)', () => {
    it('should exclude orgs with the schedules feature disabled from search', async () => {
      mockUsersService.findUserOrganizations.mockResolvedValue([
        { organization: { id: 1, name: 'Enabled Org' }, role: 'member' },
        {
          organization: {
            id: 2,
            name: 'Disabled Org',
            disabledFeatures: ['schedules'],
          },
          role: 'member',
        },
      ]);

      await service.search({}, user);

      expect(queryBuilder.where).toHaveBeenCalledWith(
        '"schedule"."orgId" IN (:...orgIds)',
        { orgIds: [1] },
      );
    });

    it('should silently exclude explicitly selected orgs with the schedules feature disabled', async () => {
      mockUsersService.findUserOrganizations.mockResolvedValue([
        { organization: { id: 1, name: 'Enabled Org' }, role: 'member' },
        {
          organization: {
            id: 2,
            name: 'Disabled Org',
            disabledFeatures: ['schedules'],
          },
          role: 'owner',
        },
      ]);

      await service.search({ organizations: [1, 2] }, user);

      expect(queryBuilder.where).toHaveBeenCalledWith(
        '"schedule"."orgId" IN (:...orgIds)',
        { orgIds: [1] },
      );
    });

    it('should throw ForbiddenException from findOneInAnyOrgOrBySecret for authenticated users when disabled', async () => {
      mockSchedulesRepository.findOne.mockResolvedValue(
        mockSchedule({ id: 10, orgId: 1 }),
      );
      mockOrganizationsService.isFeatureEnabledInOrg.mockResolvedValue(false);

      await expect(
        service.findOneInAnyOrgOrBySecret(10, undefined, user),
      ).rejects.toThrow(ForbiddenException);
    });

    it('should throw NotFoundException from findOneInAnyOrgOrBySecret for anonymous callers when disabled', async () => {
      mockSchedulesRepository.findOne.mockResolvedValue(
        mockSchedule({ id: 10, orgId: 1 }),
      );
      mockOrganizationsService.isFeatureEnabledInOrg.mockResolvedValue(false);

      await expect(
        service.findOneInAnyOrgOrBySecret(10, 'secret', undefined),
      ).rejects.toThrow(NotFoundException);
    });

    it('should assert the schedules feature is enabled on create', async () => {
      mockSchedulesRepository.insert.mockResolvedValue({
        raw: [{ id: 99 }],
      });

      await service.create(1, { title: 'New Schedule' } as any, user);

      expect(
        mockOrganizationsService.assertFeatureEnabled,
      ).toHaveBeenCalledWith(1, 'schedules');
    });
  });
  describe('references', () => {
    const storedAuto = {
      url: 'https://open.spotify.com/playlist/pl1',
      source: 'spotify-auto',
      syncedBy: 42,
      tracksHash: 'hash-1',
    };

    it('keeps server-managed playlist metadata on update', async () => {
      mockSchedulesRepository.findOneBy.mockResolvedValue(
        mockSchedule({ references: [storedAuto] as any }),
      );
      // TypeORM's save returns the same instance: snapshot what was saved.
      let savedReferences: unknown;
      mockSchedulesRepository.save.mockImplementation(async (s) => {
        savedReferences = JSON.parse(JSON.stringify(s.references));
        return s;
      });

      const result = await service.update(
        1,
        1,
        {
          references: [
            { url: 'https://a.example', name: 'A' },
            {
              url: 'https://open.spotify.com/playlist/forged',
              source: 'spotify-auto',
            },
          ],
        },
        user,
      );

      expect(savedReferences).toEqual([
        { url: 'https://a.example', name: 'A' },
        storedAuto,
      ]);
      // The response is shaped for the requesting user
      expect(result.references[1]).toMatchObject({ syncedByMe: true });
      expect(result.references[1]).not.toHaveProperty('syncedBy');
    });

    it('does not accept auto references on create', async () => {
      mockSchedulesRepository.insert.mockResolvedValue({ raw: [{ id: 99 }] });

      await service.create(
        1,
        {
          title: 'New',
          items: [],
          references: [
            {
              url: 'https://open.spotify.com/playlist/x',
              source: 'spotify-auto',
            },
            { url: 'https://a.example' },
          ],
        } as any,
        user,
      );

      expect(mockSchedulesRepository.insert).toHaveBeenCalledWith(
        expect.objectContaining({
          references: [{ url: 'https://a.example' }],
        }),
      );
    });
  });

  describe('transfer to another organization', () => {
    const manualReference = { url: 'https://a.example', name: 'A' };
    const autoReference = {
      url: 'https://open.spotify.com/playlist/pl1',
      source: 'spotify-auto',
      syncedBy: 7,
    };
    const items = [{ type: 'song', id: 5, title: 'Song' }];

    beforeEach(() => {
      mockOrganizationsService.userRole.mockResolvedValue('member');
      mockSchedulesRepository.findOneBy.mockResolvedValue(
        mockSchedule({
          createdBy: 7,
          items,
          references: [manualReference, autoReference] as any,
        }),
      );
    });

    it('copies the schedule into the target as the current user, keeping only manual references', async () => {
      await service.copyToOrganization(1, 1, 2, user);

      expect(mockSchedulesRepository.insert).toHaveBeenCalledWith(
        expect.objectContaining({
          orgId: 2,
          title: 'Test Schedule',
          date: '2026-01-01',
          items,
          references: [manualReference],
          createdBy: user.id,
          updatedBy: user.id,
        }),
      );
      const copy = mockSchedulesRepository.insert.mock.calls[0][0];
      expect(copy.secret).toEqual(expect.any(String));
      expect(copy.secret).not.toBe('abcdefghij');
    });

    it('moves the schedule to the target, keeping only manual references', async () => {
      await service.moveToOrganization(1, 1, 2, user, 'admin');

      expect(mockSchedulesRepository.update).toHaveBeenCalledWith(1, {
        orgId: 2,
        references: [manualReference],
        updatedBy: user.id,
      });
    });

    it('lets a member move a schedule they created', async () => {
      mockSchedulesRepository.findOneBy.mockResolvedValue(
        mockSchedule({ createdBy: user.id }),
      );

      await service.moveToOrganization(1, 1, 2, user, 'member');

      expect(mockSchedulesRepository.update).toHaveBeenCalled();
    });

    it("forbids a member from moving someone else's schedule", async () => {
      await expect(
        service.moveToOrganization(1, 1, 2, user, 'member'),
      ).rejects.toThrow(ForbiddenException);
      expect(mockSchedulesRepository.update).not.toHaveBeenCalled();
    });

    it('rejects moving into the same organization', async () => {
      await expect(
        service.moveToOrganization(1, 1, 1, user, 'admin'),
      ).rejects.toThrow(BadRequestException);
      expect(mockSchedulesRepository.update).not.toHaveBeenCalled();
    });

    it.each(['copyToOrganization', 'moveToOrganization'] as const)(
      '%s hides a target organization where the user is only a guest',
      async (method) => {
        mockOrganizationsService.userRole.mockResolvedValue('guest');

        await expect(service[method](1, 1, 2, user, 'admin')).rejects.toThrow(
          NotFoundException,
        );
        expect(mockSchedulesRepository.insert).not.toHaveBeenCalled();
        expect(mockSchedulesRepository.update).not.toHaveBeenCalled();
      },
    );

    it.each(['copyToOrganization', 'moveToOrganization'] as const)(
      '%s is forbidden when schedules are disabled in the target',
      async (method) => {
        mockOrganizationsService.assertFeatureEnabled
          .mockResolvedValueOnce(undefined)
          .mockRejectedValueOnce(new ForbiddenException());

        await expect(service[method](1, 1, 2, user, 'admin')).rejects.toThrow(
          ForbiddenException,
        );
        expect(mockSchedulesRepository.insert).not.toHaveBeenCalled();
        expect(mockSchedulesRepository.update).not.toHaveBeenCalled();
      },
    );

    it('does not find a schedule from another organization', async () => {
      mockSchedulesRepository.findOneBy.mockResolvedValue(null);

      await expect(
        service.moveToOrganization(1, 1, 2, user, 'admin'),
      ).rejects.toThrow(NotFoundException);
    });
  });
});
