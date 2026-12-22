import { ForbiddenException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import type { JwtPayload } from '../auth/types/jwt-payload';
import { Role } from '../generated/prisma/enums.js';
import { PrismaService } from '../prisma/prisma.service';
import { InterviewStagesService } from './interview-stages.service';

const mockPrisma = {
  application: {
    findUnique: jest.fn(),
  },
  interviewStage: {
    create: jest.fn(),
    findMany: jest.fn(),
    findUnique: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
  },
};

describe('InterviewStagesService', () => {
  let service: InterviewStagesService;

  const studentA: JwtPayload = { sub: 1, email: 'a@itc.edu.kh', role: Role.STUDENT };
  const studentB: JwtPayload = { sub: 2, email: 'b@itc.edu.kh', role: Role.STUDENT };
  const admin: JwtPayload = { sub: 99, email: 'admin@itc.edu.kh', role: Role.ADMIN };

  const sampleApp = { id: 10, userId: studentA.sub };
  const sampleStage = {
    id: 5,
    stageName: 'Technical Interview',
    scheduledDate: new Date('2026-12-28T03:00:00.000Z'),
    applicationId: sampleApp.id,
    application: sampleApp,
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        InterviewStagesService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();

    service = module.get<InterviewStagesService>(InterviewStagesService);
  });

  describe('findAll / findOne (student privacy)', () => {
    it('always scopes findAll to the authenticated user id', async () => {
      mockPrisma.interviewStage.findMany.mockResolvedValue([sampleStage]);

      await service.findAll(studentA);
      expect(mockPrisma.interviewStage.findMany).toHaveBeenLastCalledWith(
        expect.objectContaining({ where: { application: { userId: studentA.sub } } }),
      );

      await service.findAll(admin);
      expect(mockPrisma.interviewStage.findMany).toHaveBeenLastCalledWith(
        expect.objectContaining({ where: { application: { userId: admin.sub } } }),
      );
    });

    it('allows owning student to read and blocks other students and ADMIN', async () => {
      mockPrisma.interviewStage.findUnique.mockResolvedValue(sampleStage);

      await expect(service.findOne(sampleStage.id, studentA)).resolves.toEqual(sampleStage);
      await expect(service.findOne(sampleStage.id, studentB)).rejects.toThrow(
        ForbiddenException,
      );
      await expect(service.findOne(sampleStage.id, admin)).rejects.toThrow(
        ForbiddenException,
      );
    });
  });

  describe('create / update / remove', () => {
    it('allows owning student to create, update, and remove a stage', async () => {
      mockPrisma.application.findUnique.mockResolvedValue(sampleApp);
      mockPrisma.interviewStage.create.mockResolvedValue(sampleStage);
      mockPrisma.interviewStage.findUnique.mockResolvedValue(sampleStage);
      mockPrisma.interviewStage.update.mockResolvedValue({
        ...sampleStage,
        stageName: 'Final Interview',
      });
      mockPrisma.interviewStage.delete.mockResolvedValue(sampleStage);

      await expect(
        service.create(
          {
            stageName: 'Technical Interview',
            scheduledDate: '2026-12-28',
            applicationId: sampleApp.id,
          },
          studentA,
        ),
      ).resolves.toEqual(sampleStage);

      await expect(
        service.update(sampleStage.id, { stageName: 'Final Interview' }, studentA),
      ).resolves.toMatchObject({ stageName: 'Final Interview' });

      await expect(service.remove(sampleStage.id, studentA)).resolves.toEqual(sampleStage);
    });

    it('throws ForbiddenException when another STUDENT or ADMIN tries to create, update, or remove', async () => {
      mockPrisma.application.findUnique.mockResolvedValue(sampleApp);
      mockPrisma.interviewStage.findUnique.mockResolvedValue(sampleStage);

      for (const actor of [studentB, admin]) {
        await expect(
          service.create(
            { stageName: 'Hack', scheduledDate: '2026-12-28', applicationId: sampleApp.id },
            actor,
          ),
        ).rejects.toThrow(ForbiddenException);

        await expect(
          service.update(sampleStage.id, { stageName: 'Hack' }, actor),
        ).rejects.toThrow(ForbiddenException);

        await expect(service.remove(sampleStage.id, actor)).rejects.toThrow(
          ForbiddenException,
        );
      }

      expect(mockPrisma.interviewStage.create).not.toHaveBeenCalled();
      expect(mockPrisma.interviewStage.update).not.toHaveBeenCalled();
      expect(mockPrisma.interviewStage.delete).not.toHaveBeenCalled();
    });
  });
});
