import { BadRequestException, ForbiddenException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import type { JwtPayload } from '../auth/types/jwt-payload';
import { CompanyStatus, CreditStatus, HiringStatus, Role } from '../generated/prisma/enums.js';
import { PrismaService } from '../prisma/prisma.service';
import { ApplicationsService } from './applications.service';

const mockPrisma = {
  company: {
    findUnique: jest.fn(),
  },
  application: {
    create: jest.fn(),
    findMany: jest.fn(),
    findUnique: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
  },
  interviewStage: {
    deleteMany: jest.fn(),
  },
};

describe('ApplicationsService', () => {
  let service: ApplicationsService;

  const studentA: JwtPayload = { sub: 1, email: 'a@itc.edu.kh', role: Role.STUDENT };
  const studentB: JwtPayload = { sub: 2, email: 'b@itc.edu.kh', role: Role.STUDENT };
  const admin: JwtPayload = { sub: 99, email: 'admin@itc.edu.kh', role: Role.ADMIN };

  const sampleApp = {
    id: 10,
    position: 'Backend Intern',
    status: HiringStatus.APPLIED,
    creditStatus: CreditStatus.PENDING,
    userId: studentA.sub,
    companyId: 5,
    academicTerm: 'Semester 1 (2026–2027)',
    duration: '3 months',
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ApplicationsService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();

    service = module.get<ApplicationsService>(ApplicationsService);
  });

  describe('create', () => {
    it('attaches userId from authenticated user when company is APPROVED', async () => {
      mockPrisma.company.findUnique.mockResolvedValue({
        id: 5,
        status: CompanyStatus.APPROVED,
      });
      mockPrisma.application.create.mockResolvedValue(sampleApp);

      const dto = {
        position: 'Backend Intern',
        companyId: 5,
        duration: '  3 months  ',
      };
      const result = await service.create(dto, studentA.sub);

      expect(mockPrisma.application.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: {
            ...dto,
            duration: '3 months',
            userId: studentA.sub,
          },
        }),
      );
      expect(result).toEqual(sampleApp);
    });

    it('throws BadRequestException when company is missing', async () => {
      mockPrisma.company.findUnique.mockResolvedValue(null);

      await expect(
        service.create({ position: 'Backend Intern', companyId: 999 }, studentA.sub),
      ).rejects.toThrow(BadRequestException);
      expect(mockPrisma.application.create).not.toHaveBeenCalled();
    });

    it('throws BadRequestException when company is not APPROVED', async () => {
      mockPrisma.company.findUnique.mockResolvedValue({
        id: 6,
        status: CompanyStatus.PENDING,
      });

      await expect(
        service.create({ position: 'Backend Intern', companyId: 6 }, studentA.sub),
      ).rejects.toThrow(BadRequestException);
      expect(mockPrisma.application.create).not.toHaveBeenCalled();
    });
  });

  describe('findAll', () => {
    it('filters by userId for STUDENT and includes interviewStages', async () => {
      mockPrisma.application.findMany.mockResolvedValue([sampleApp]);

      await service.findAll(studentA);

      expect(mockPrisma.application.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { userId: studentA.sub },
          include: expect.objectContaining({ interviewStages: true }),
        }),
      );
    });

    it('returns all rows without userId filter or interviewStages for ADMIN', async () => {
      mockPrisma.application.findMany.mockResolvedValue([sampleApp]);

      await service.findAll(admin);

      const callArg = mockPrisma.application.findMany.mock.calls[0][0];
      expect(callArg.where).toBeUndefined();
      expect(callArg.include.interviewStages).toBeUndefined();
    });
  });

  describe('findOne', () => {
    it('allows the owning STUDENT and ADMIN to read', async () => {
      mockPrisma.application.findUnique.mockResolvedValue(sampleApp);

      await expect(service.findOne(sampleApp.id, studentA)).resolves.toEqual(sampleApp);
      await expect(service.findOne(sampleApp.id, admin)).resolves.toEqual(sampleApp);
    });

    it('throws ForbiddenException when another STUDENT accesses the application', async () => {
      mockPrisma.application.findUnique.mockResolvedValue(sampleApp);

      await expect(service.findOne(sampleApp.id, studentB)).rejects.toThrow(
        ForbiddenException,
      );
    });
  });

  describe('update', () => {
    it('throws ForbiddenException when a STUDENT tries to change creditStatus', async () => {
      mockPrisma.application.findUnique.mockResolvedValue(sampleApp);

      await expect(
        service.update(sampleApp.id, { creditStatus: CreditStatus.APPROVED }, studentA),
      ).rejects.toThrow(ForbiddenException);
      expect(mockPrisma.application.update).not.toHaveBeenCalled();
    });

    it('allows ADMIN to update creditStatus', async () => {
      const approvedApp = { ...sampleApp, creditStatus: CreditStatus.APPROVED };
      mockPrisma.application.findUnique.mockResolvedValue(sampleApp);
      mockPrisma.application.update.mockResolvedValue(approvedApp);

      const result = await service.update(
        sampleApp.id,
        { creditStatus: CreditStatus.APPROVED },
        admin,
      );

      expect(mockPrisma.application.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: sampleApp.id },
          data: { creditStatus: CreditStatus.APPROVED },
        }),
      );
      expect(result.creditStatus).toBe(CreditStatus.APPROVED);
    });
  });

  describe('remove', () => {
    it('throws BadRequestException when trying to delete an APPROVED application', async () => {
      mockPrisma.application.findUnique.mockResolvedValue({
        ...sampleApp,
        creditStatus: CreditStatus.APPROVED,
      });

      await expect(service.remove(sampleApp.id, admin)).rejects.toThrow(
        BadRequestException,
      );
      expect(mockPrisma.interviewStage.deleteMany).not.toHaveBeenCalled();
      expect(mockPrisma.application.delete).not.toHaveBeenCalled();
    });

    it('deletes child stages and removes a PENDING application', async () => {
      mockPrisma.application.findUnique.mockResolvedValue(sampleApp);
      mockPrisma.interviewStage.deleteMany.mockResolvedValue({ count: 1 });
      mockPrisma.application.delete.mockResolvedValue(sampleApp);

      const result = await service.remove(sampleApp.id, admin);

      expect(mockPrisma.interviewStage.deleteMany).toHaveBeenCalledWith({
        where: { applicationId: sampleApp.id },
      });
      expect(mockPrisma.application.delete).toHaveBeenCalledWith({
        where: { id: sampleApp.id },
      });
      expect(result).toEqual(sampleApp);
    });
  });
});
