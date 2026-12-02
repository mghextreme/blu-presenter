import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { In } from 'typeorm';
import {
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { ThemesService } from '../themes.service';
import { Theme, User } from '../../entities';
import { CreateThemeDto, SearchThemeDto, UpdateThemeDto } from '../../types';
import { UsersService } from '../../users/users.service';
import { OrganizationsService } from '../../organizations/organizations.service';
import { SessionsService } from '../../sessions/sessions.service';

describe('ThemesService', () => {
  let service: ThemesService;

  const mockTheme = {
    id: 1,
    orgId: 1,
    name: 'Test Theme',
    extends: 'lyrics',
    config: {
      backgroundColor: '#000000',
      foregroundColor: '#ffffff',
      invisibleOnEmptyItems: false,
    },
    organization: null,
    createdAt: new Date(),
    updatedAt: new Date(),
  } as unknown as Theme;

  const user = { id: 1 } as User;

  const mockThemesRepository = {
    findOne: jest.fn(),
    find: jest.fn(),
    findOneBy: jest.fn(),
    insert: jest.fn(),
    save: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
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

  const mockSessionsService = {
    findOneBySecret: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ThemesService,
        {
          provide: getRepositoryToken(Theme),
          useValue: mockThemesRepository,
        },
        {
          provide: UsersService,
          useValue: mockUsersService,
        },
        {
          provide: OrganizationsService,
          useValue: mockOrganizationsService,
        },
        {
          provide: SessionsService,
          useValue: mockSessionsService,
        },
      ],
    }).compile();

    service = module.get<ThemesService>(ThemesService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('findOne', () => {
    it('should return a theme by id and orgId', async () => {
      mockThemesRepository.findOne.mockResolvedValue(mockTheme);

      const result = await service.findOne(1, 1);

      expect(result).toEqual(mockTheme);
      expect(mockThemesRepository.findOne).toHaveBeenCalledWith({
        select: {
          id: true,
          name: true,
          extends: true,
          config: true,
          organization: {
            id: true,
            name: true,
          },
        },
        where: {
          id: 1,
          orgId: 1,
        },
        relations: {
          organization: true,
        },
      });
    });

    it('should return null if theme not found', async () => {
      mockThemesRepository.findOne.mockResolvedValue(null);

      const result = await service.findOne(1, 999);

      expect(result).toBeNull();
    });
  });

  describe('findOneInAnyOrg', () => {
    it('should return a theme with the user role in its organization', async () => {
      const userOrgs = [
        { organization: { id: 1, name: 'Org 1' }, role: 'member' },
      ];
      mockUsersService.findUserOrganizations.mockResolvedValue(userOrgs);
      mockThemesRepository.findOne.mockResolvedValue(mockTheme);

      const result = await service.findOneInAnyOrg(1, user);

      expect(result.organization).toEqual({
        id: 1,
        name: 'Org 1',
        role: 'member',
      });
    });

    it('should throw NotFoundException if theme is not in any user organization', async () => {
      mockUsersService.findUserOrganizations.mockResolvedValue([]);
      mockThemesRepository.findOne.mockResolvedValue(null);

      await expect(service.findOneInAnyOrg(999, user)).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('search', () => {
    it('should return themes for all organizations where the user is a member or above', async () => {
      const userOrgs = [
        { organization: { id: 1, name: 'Org 1' }, role: 'member' },
        { organization: { id: 2, name: 'Org 2' }, role: 'owner' },
        { organization: { id: 3, name: 'Org 3' }, role: 'guest' },
      ];
      mockUsersService.findUserOrganizations.mockResolvedValue(userOrgs);
      mockThemesRepository.find.mockResolvedValue([mockTheme]);

      const result = await service.search({}, user);

      expect(result).toEqual([
        {
          ...mockTheme,
          organization: { id: 1, name: 'Org 1', role: 'member' },
        },
      ]);
      expect(mockThemesRepository.find).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ orgId: In([1, 2]) }),
        }),
      );
    });

    it('should filter by requested organizations when provided', async () => {
      const userOrgs = [
        { organization: { id: 1, name: 'Org 1' }, role: 'member' },
        { organization: { id: 2, name: 'Org 2' }, role: 'owner' },
      ];
      mockUsersService.findUserOrganizations.mockResolvedValue(userOrgs);
      mockThemesRepository.find.mockResolvedValue([]);

      const searchDto: SearchThemeDto = { organizations: [2] };

      await service.search(searchDto, user);

      expect(mockThemesRepository.find).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ orgId: In([2]) }),
        }),
      );
    });

    it('should throw ForbiddenException when requesting an organization the user does not have access to', async () => {
      const userOrgs = [
        { organization: { id: 1, name: 'Org 1' }, role: 'member' },
      ];
      mockUsersService.findUserOrganizations.mockResolvedValue(userOrgs);

      const searchDto: SearchThemeDto = { organizations: [999] };

      await expect(service.search(searchDto, user)).rejects.toThrow(
        ForbiddenException,
      );
    });

    it('should throw ForbiddenException when requesting an organization where the user is only a guest', async () => {
      const userOrgs = [
        { organization: { id: 1, name: 'Org 1' }, role: 'guest' },
      ];
      mockUsersService.findUserOrganizations.mockResolvedValue(userOrgs);

      const searchDto: SearchThemeDto = { organizations: [1] };

      await expect(service.search(searchDto, user)).rejects.toThrow(
        ForbiddenException,
      );
    });

    it('should return an empty array if the user has no qualifying organizations', async () => {
      mockUsersService.findUserOrganizations.mockResolvedValue([]);

      const result = await service.search({}, user);

      expect(result).toEqual([]);
      expect(mockThemesRepository.find).not.toHaveBeenCalled();
    });

    it('should map the user role into each theme organization', async () => {
      const userOrgs = [
        { organization: { id: 1, name: 'Org 1' }, role: 'admin' },
      ];
      mockUsersService.findUserOrganizations.mockResolvedValue(userOrgs);
      mockThemesRepository.find.mockResolvedValue([mockTheme]);

      const result = await service.search({}, user);

      expect(result[0].organization).toEqual({
        id: 1,
        name: 'Org 1',
        role: 'admin',
      });
    });
  });

  describe('findAllForUserOrgs', () => {
    it('should return themes for all user organizations', async () => {
      const userOrgs = [
        { organization: { id: 1, name: 'Org 1' } },
        { organization: { id: 2, name: 'Org 2' } },
      ];
      mockUsersService.findUserOrganizations.mockResolvedValue(userOrgs);
      mockThemesRepository.find.mockResolvedValue([mockTheme]);

      const result = await service.findAllForUserOrgs(user);

      expect(result).toEqual([mockTheme]);
      expect(mockUsersService.findUserOrganizations).toHaveBeenCalledWith(1);
    });
  });

  describe('create', () => {
    it('should create a new theme', async () => {
      const createThemeDto: CreateThemeDto = {
        name: 'New Theme',
        extends: 'lyrics',
        config: {},
      };

      mockThemesRepository.insert.mockResolvedValue({
        raw: [{ id: 1 }],
      });
      mockThemesRepository.findOne.mockResolvedValue(mockTheme);

      const result = await service.create(1, createThemeDto);

      expect(result).toEqual(mockTheme);
      expect(mockThemesRepository.insert).toHaveBeenCalledWith({
        name: createThemeDto.name,
        extends: createThemeDto.extends,
        config: createThemeDto.config,
        orgId: 1,
      });
    });
  });

  describe('update', () => {
    it('should update an existing theme', async () => {
      const updateThemeDto: UpdateThemeDto = {
        id: 1,
        name: 'Updated Theme',
        extends: 'subtitles',
        config: { backgroundColor: '#ffffff' },
      };

      mockThemesRepository.findOneBy.mockResolvedValue(mockTheme);
      mockThemesRepository.save.mockResolvedValue({
        ...mockTheme,
        ...updateThemeDto,
      });

      const result = await service.update(1, 1, updateThemeDto);

      expect(result.name).toBe(updateThemeDto.name);
      expect(mockThemesRepository.findOneBy).toHaveBeenCalledWith({
        id: 1,
        orgId: 1,
      });
      expect(mockThemesRepository.save).toHaveBeenCalled();
    });

    it('should throw NotFoundException if theme does not exist', async () => {
      const updateThemeDto: UpdateThemeDto = {
        id: 999,
        name: 'Updated Theme',
        extends: 'lyrics',
        config: {},
      };

      mockThemesRepository.findOneBy.mockResolvedValue(null);

      await expect(service.update(1, 999, updateThemeDto)).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('delete', () => {
    it('should delete a theme', async () => {
      mockThemesRepository.findOneBy.mockResolvedValue(mockTheme);
      mockThemesRepository.delete.mockResolvedValue({ affected: 1 });

      await service.delete(1, 1);

      expect(mockThemesRepository.findOneBy).toHaveBeenCalledWith({
        id: 1,
        orgId: 1,
      });
      expect(mockThemesRepository.delete).toHaveBeenCalledWith(1);
    });

    it('should throw NotFoundException if theme does not exist', async () => {
      mockThemesRepository.findOneBy.mockResolvedValue(null);

      await expect(service.delete(1, 999)).rejects.toThrow(NotFoundException);
    });
  });

  describe('public routes without a secret', () => {
    it('findAllInOrgBySecret returns no themes', async () => {
      mockThemesRepository.find.mockResolvedValue([mockTheme]);

      await expect(service.findAllInOrgBySecret(1, undefined)).resolves.toEqual(
        [],
      );
    });

    it('findOneInOrgBySecret throws NotFoundException', async () => {
      mockThemesRepository.findOne.mockResolvedValue(mockTheme);

      await expect(
        service.findOneInOrgBySecret(1, 1, undefined),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('feature gating (themes disabled per organization)', () => {
    it('should exclude orgs with the themes feature disabled from search', async () => {
      mockUsersService.findUserOrganizations.mockResolvedValue([
        { organization: { id: 1, name: 'Enabled Org' }, role: 'member' },
        {
          organization: {
            id: 2,
            name: 'Disabled Org',
            disabledFeatures: ['themes'],
          },
          role: 'owner',
        },
      ]);
      mockThemesRepository.find.mockResolvedValue([]);

      await service.search({}, user);

      expect(mockThemesRepository.find).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ orgId: In([1]) }),
        }),
      );
    });

    it('should throw ForbiddenException from findOneInAnyOrg when the themes feature is disabled', async () => {
      mockUsersService.findUserOrganizations.mockResolvedValue([
        { organization: { id: 1, name: 'Org 1' }, role: 'member' },
      ]);
      mockThemesRepository.findOne.mockResolvedValue(mockTheme);
      mockOrganizationsService.isFeatureEnabledInOrg.mockResolvedValue(false);

      await expect(service.findOneInAnyOrg(1, user)).rejects.toThrow(
        ForbiddenException,
      );
    });

    it('should assert the themes feature is enabled on create', async () => {
      mockThemesRepository.insert.mockResolvedValue({
        raw: [{ id: 1 }],
      });
      mockThemesRepository.findOne.mockResolvedValue(mockTheme);

      await service.create(1, { name: 'New Theme' } as any);

      expect(
        mockOrganizationsService.assertFeatureEnabled,
      ).toHaveBeenCalledWith(1, 'themes');
    });

    it('should assert the themes feature on the source organization when copying', async () => {
      mockOrganizationsService.assertFeatureEnabled.mockRejectedValue(
        new NotFoundException('Themes not found'),
      );

      await expect(
        service.copyToOrganization(1, 1, 2, user.id),
      ).rejects.toThrow(NotFoundException);
      expect(
        mockOrganizationsService.assertFeatureEnabled,
      ).toHaveBeenCalledWith(1, 'themes', { notFound: true });
    });
  });

  describe('findAllForSession', () => {
    it('lists the session theme when the URL omits the theme', async () => {
      mockSessionsService.findOneBySecret.mockResolvedValue({ theme: '5' });
      mockThemesRepository.find.mockResolvedValue([mockTheme]);

      await service.findAllForSession(1, 7, 'secret-abc');

      expect(mockThemesRepository.find).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {
            orgId: 1,
            id: 5,
          },
        }),
      );
    });

    it('lists all org themes when neither URL nor session theme resolve', async () => {
      // This must never put an undefined value into the where clause
      // (TypeORM throws on it since the 1.x upgrade).
      mockSessionsService.findOneBySecret.mockResolvedValue({
        theme: 'lyrics',
      });

      await service.findAllForSession(1, 7, 'secret-abc');
      expect(mockThemesRepository.find).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { orgId: 1 },
        }),
      );

      await service.findAllForSession(1, 7, 'secret-abc', undefined);
      expect(mockThemesRepository.find).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { orgId: 1 },
        }),
      );

      await service.findAllForSession(1, 7, 'secret-abc', NaN as never);
      await service.findAllForSession(1, 7, 'secret-abc', 0 as never);
      expect(mockThemesRepository.find).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { orgId: 1 },
        }),
      );
    });

    it('constrains by the URL theme when provided', async () => {
      mockSessionsService.findOneBySecret.mockResolvedValue({ theme: '90' });
      mockThemesRepository.find.mockResolvedValue([mockTheme]);

      // The controller passes @Query values verbatim, so a URL theme can
      // still arrive as a string
      await service.findAllForSession(1, 7, 'secret-abc', '3' as never);
      expect(mockThemesRepository.find).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {
            orgId: 1,
            id: 3,
          },
        }),
      );
    });

    it('does not fall back to the session theme for a built-in URL theme', async () => {
      mockSessionsService.findOneBySecret.mockResolvedValue({ theme: '90' });
      mockThemesRepository.find.mockResolvedValue([]);

      await service.findAllForSession(1, 7, 'secret-abc', 'lyrics' as never);
      expect(mockThemesRepository.find).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { orgId: 1 },
        }),
      );
    });

    it('returns [] when the session or secret does not match', async () => {
      mockSessionsService.findOneBySecret.mockResolvedValue(null);

      const result = await service.findAllForSession(1, 7, 'bad-secret');
      expect(result).toEqual([]);
      expect(mockThemesRepository.find).not.toHaveBeenCalled();
    });
  });

  describe('copyToOrganization', () => {
    it('propagates a failure from creating the copy (e.g. feature disabled in target)', async () => {
      mockThemesRepository.findOne.mockResolvedValue(mockTheme);
      mockOrganizationsService.userRole.mockResolvedValue('member');
      mockOrganizationsService.assertFeatureEnabled.mockRejectedValueOnce(
        new ForbiddenException('Themes are disabled'),
      );

      await expect(
        service.copyToOrganization(1, 1, 2, user.id),
      ).rejects.toThrow(ForbiddenException);
      expect(mockThemesRepository.insert).not.toHaveBeenCalled();
    });
  });

  describe('moveToOrganization', () => {
    beforeEach(() => {
      mockThemesRepository.findOneBy.mockResolvedValue(mockTheme);
      mockOrganizationsService.userRole.mockResolvedValue('member');
      mockOrganizationsService.assertFeatureEnabled.mockResolvedValue(
        undefined,
      );
    });

    it('moves the theme to the target organization', async () => {
      await service.moveToOrganization(1, 1, 2, user.id);

      expect(mockThemesRepository.update).toHaveBeenCalledWith(1, {
        orgId: 2,
      });
    });

    it('is forbidden when themes are disabled in the target', async () => {
      mockOrganizationsService.assertFeatureEnabled
        .mockResolvedValueOnce(undefined)
        .mockRejectedValueOnce(new ForbiddenException('Themes are disabled'));

      await expect(
        service.moveToOrganization(1, 1, 2, user.id),
      ).rejects.toThrow(ForbiddenException);
      expect(mockThemesRepository.update).not.toHaveBeenCalled();
    });

    it('hides a target where the user is only a guest', async () => {
      mockOrganizationsService.userRole.mockResolvedValue('guest');

      await expect(
        service.moveToOrganization(1, 1, 2, user.id),
      ).rejects.toThrow(NotFoundException);
      expect(mockThemesRepository.update).not.toHaveBeenCalled();
    });

    it('rejects moving into the same organization', async () => {
      await expect(
        service.moveToOrganization(1, 1, 1, user.id),
      ).rejects.toThrow(BadRequestException);
      expect(mockThemesRepository.update).not.toHaveBeenCalled();
    });
  });
});
