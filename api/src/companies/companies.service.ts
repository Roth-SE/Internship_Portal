import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { JwtPayload } from '../auth/types/jwt-payload';
import { CompanyStatus, Role } from '../generated/prisma/enums.js';
import { PrismaService } from '../prisma/prisma.service';
import { CreateCompanyDto } from './dto/create-company.dto';
import { RequestCompanyDto } from './dto/request-company.dto';
import { UpdateCompanyDto } from './dto/update-company.dto';

const requesterSelect = {
  id: true,
  name: true,
  email: true,
  role: true,
};

@Injectable()
export class CompaniesService {
  constructor(private readonly prisma: PrismaService) {}

  create(createCompanyDto: CreateCompanyDto) {
    return this.prisma.company.create({
      data: {
        companyName: createCompanyDto.companyName.trim(),
        industry: createCompanyDto.industry.trim(),
        websiteUrl: createCompanyDto.websiteUrl?.trim() || null,
        status: CompanyStatus.APPROVED,
      },
      include: { requestedBy: { select: requesterSelect } },
    });
  }

  async requestCompany(dto: RequestCompanyDto, userId: number) {
    const companyName = dto.companyName.trim();
    const industry = dto.industry.trim();
    const websiteUrl = dto.websiteUrl?.trim() || null;

    const existing = await this.prisma.company.findFirst({
      where: {
        companyName: { equals: companyName, mode: 'insensitive' },
        status: { in: [CompanyStatus.APPROVED, CompanyStatus.PENDING] },
      },
    });
    if (existing) {
      throw new ConflictException(
        'This company already exists or has a pending request',
      );
    }

    return this.prisma.company.create({
      data: {
        companyName,
        industry,
        websiteUrl,
        status: CompanyStatus.PENDING,
        requestedById: userId,
      },
      include: { requestedBy: { select: requesterSelect } },
    });
  }

  findMyRequests(userId: number) {
    return this.prisma.company.findMany({
      where: { requestedById: userId },
      orderBy: { id: 'desc' },
    });
  }

  findAll(user: JwtPayload, status?: CompanyStatus) {
    if (user.role !== Role.ADMIN) {
      return this.prisma.company.findMany({
        where: { status: CompanyStatus.APPROVED },
        orderBy: { id: 'asc' },
      });
    }

    return this.prisma.company.findMany({
      where: status ? { status } : {},
      orderBy: { id: 'asc' },
      include: { requestedBy: { select: requesterSelect } },
    });
  }

  async findOne(id: number, user?: JwtPayload) {
    const company = await this.prisma.company.findUnique({
      where: { id },
      include: { requestedBy: { select: requesterSelect } },
    });
    if (!company) {
      throw new NotFoundException(`Company #${id} not found`);
    }
    if (
      user &&
      user.role !== Role.ADMIN &&
      company.status !== CompanyStatus.APPROVED &&
      company.requestedById !== user.sub
    ) {
      throw new ForbiddenException('You do not have access to this company');
    }
    return company;
  }

  async approve(id: number) {
    await this.findOne(id);
    return this.prisma.company.update({
      where: { id },
      data: { status: CompanyStatus.APPROVED },
      include: { requestedBy: { select: requesterSelect } },
    });
  }

  async reject(id: number) {
    await this.findOne(id);
    return this.prisma.company.update({
      where: { id },
      data: { status: CompanyStatus.REJECTED },
      include: { requestedBy: { select: requesterSelect } },
    });
  }

  async update(id: number, updateCompanyDto: UpdateCompanyDto) {
    await this.findOne(id);
    return this.prisma.company.update({
      where: { id },
      data: {
        ...(updateCompanyDto.companyName !== undefined && {
          companyName: updateCompanyDto.companyName.trim(),
        }),
        ...(updateCompanyDto.industry !== undefined && {
          industry: updateCompanyDto.industry.trim(),
        }),
        ...(updateCompanyDto.websiteUrl !== undefined && {
          websiteUrl: updateCompanyDto.websiteUrl.trim() || null,
        }),
      },
      include: { requestedBy: { select: requesterSelect } },
    });
  }

  async remove(id: number) {
    await this.findOne(id);
    return this.prisma.company.delete({
      where: { id },
    });
  }
}
