import { ConflictException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import type { JwtPayload } from '../auth/types/jwt-payload';
import { CompanyStatus, Role } from '../generated/prisma/enums.js';
import { PrismaService } from '../prisma/prisma.service';
import { CompaniesService } from './companies.service';

const mockPrisma = {
  company: {
    create: jest.fn(),
    findFirst: jest.fn(),
    findMany: jest.fn(),
    findUnique: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
  },
};

describe('CompaniesService', () => {
  let service: CompaniesService;

  const student: JwtPayload = { sub: 1, email: 'student@itc.edu.kh', role: Role.STUDENT };
  const admin: JwtPayload = { sub: 99, email: 'admin@itc.edu.kh', role: Role.ADMIN };

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CompaniesService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();

    service = module.get<CompaniesService>(CompaniesService);
  });

  describe('requestCompany', () => {
    it('creates a PENDING company linked to requestedById', async () => {
      mockPrisma.company.findFirst.mockResolvedValue(null);
      const created = {
        id: 10,
        companyName: 'Acme Tech',
        industry: 'Software',
        websiteUrl: null,
        status: CompanyStatus.PENDING,
        requestedById: student.sub,
      };
      mockPrisma.company.create.mockResolvedValue(created);

      const result = await service.requestCompany(
        { companyName: '  Acme Tech  ', industry: ' Software ' },
        student.sub,
      );

      expect(mockPrisma.company.findFirst).toHaveBeenCalledWith({
        where: {
          companyName: { equals: 'Acme Tech', mode: 'insensitive' },
          status: { in: [CompanyStatus.APPROVED, CompanyStatus.PENDING] },
        },
      });
      expect(mockPrisma.company.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: {
            companyName: 'Acme Tech',
            industry: 'Software',
            websiteUrl: null,
            status: CompanyStatus.PENDING,
            requestedById: student.sub,
          },
        }),
      );
      expect(result.status).toBe(CompanyStatus.PENDING);
    });

    it('throws ConflictException on a case-insensitive duplicate', async () => {
      mockPrisma.company.findFirst.mockResolvedValue({
        id: 1,
        companyName: 'ABA Bank',
        status: CompanyStatus.APPROVED,
      });

      await expect(
        service.requestCompany(
          { companyName: 'aba bank', industry: 'Banking' },
          student.sub,
        ),
      ).rejects.toThrow(ConflictException);
      expect(mockPrisma.company.create).not.toHaveBeenCalled();
    });
  });

  describe('findAll', () => {
    it('restricts STUDENT queries to APPROVED companies', async () => {
      mockPrisma.company.findMany.mockResolvedValue([]);

      await service.findAll(student);

      expect(mockPrisma.company.findMany).toHaveBeenCalledWith({
        where: { status: CompanyStatus.APPROVED },
        orderBy: { id: 'asc' },
      });
    });

    it('allows ADMIN to view all companies or filter by status', async () => {
      mockPrisma.company.findMany.mockResolvedValue([]);

      await service.findAll(admin);
      expect(mockPrisma.company.findMany).toHaveBeenLastCalledWith(
        expect.objectContaining({ where: {} }),
      );

      await service.findAll(admin, CompanyStatus.PENDING);
      expect(mockPrisma.company.findMany).toHaveBeenLastCalledWith(
        expect.objectContaining({ where: { status: CompanyStatus.PENDING } }),
      );
    });
  });

  describe('approve / reject', () => {
    it('updates status to APPROVED and REJECTED', async () => {
      mockPrisma.company.findUnique.mockResolvedValue({
        id: 10,
        status: CompanyStatus.PENDING,
      });
      mockPrisma.company.update
        .mockResolvedValueOnce({ id: 10, status: CompanyStatus.APPROVED })
        .mockResolvedValueOnce({ id: 10, status: CompanyStatus.REJECTED });

      const approved = await service.approve(10);
      expect(approved.status).toBe(CompanyStatus.APPROVED);

      const rejected = await service.reject(10);
      expect(rejected.status).toBe(CompanyStatus.REJECTED);
    });

    it('throws NotFoundException when company does not exist', async () => {
      mockPrisma.company.findUnique.mockResolvedValue(null);

      await expect(service.approve(999)).rejects.toThrow(NotFoundException);
      await expect(service.reject(999)).rejects.toThrow(NotFoundException);
      expect(mockPrisma.company.update).not.toHaveBeenCalled();
    });
  });
});
