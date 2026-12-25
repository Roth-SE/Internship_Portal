import { BadRequestException, Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import type { JwtPayload } from '../auth/types/jwt-payload';
import { CompanyStatus, CreditStatus, Role } from '../generated/prisma/enums.js';
import { PrismaService } from '../prisma/prisma.service';
import { CreateApplicationDto } from './dto/create-application.dto';
import { UpdateApplicationDto } from './dto/update-application.dto';

const userPublicSelect = {
  id: true,
  email: true,
  name: true,
  role: true,
};

const adminApplicationInclude = {
  company: true,
  user: { select: userPublicSelect },
};

const applicationInclude = {
  company: true,
  user: { select: userPublicSelect },
  interviewStages: true,
};

@Injectable()
export class ApplicationsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(createApplicationDto: CreateApplicationDto, userId: number) {
    const company = await this.prisma.company.findUnique({
      where: { id: createApplicationDto.companyId },
    });
    if (!company || company.status !== CompanyStatus.APPROVED) {
      throw new BadRequestException('Selected company is not approved for applications');
    }

    return this.prisma.application.create({
      data: {
        ...createApplicationDto,
        duration: createApplicationDto.duration?.trim() || null,
        userId,
      },
      include: applicationInclude,
    });
  }

  findAll(user: JwtPayload) {
    return this.prisma.application.findMany({
      where: user.role === Role.ADMIN ? undefined : { userId: user.sub },
      orderBy: { id: 'asc' },
      include: user.role === Role.ADMIN ? adminApplicationInclude : applicationInclude,
    });
  }

  async findOne(id: number, user: JwtPayload) {
    const application = await this.prisma.application.findUnique({
      where: { id },
      include: user.role === Role.ADMIN ? adminApplicationInclude : applicationInclude,
    });
    if (!application) {
      throw new NotFoundException(`Application #${id} not found`);
    }
    if (application.userId !== user.sub && user.role !== Role.ADMIN) {
      throw new ForbiddenException('You do not have access to this application');
    }
    return application;
  }

  async update(id: number, updateApplicationDto: UpdateApplicationDto, user: JwtPayload) {
    await this.findOne(id, user);
    if (updateApplicationDto.creditStatus !== undefined && user.role !== Role.ADMIN) {
      throw new ForbiddenException('Only coordinators can update creditStatus');
    }
    return this.prisma.application.update({
      where: { id },
      data: {
        ...updateApplicationDto,
        ...(updateApplicationDto.duration !== undefined && {
          duration: updateApplicationDto.duration.trim() || null,
        }),
      },
      include: user.role === Role.ADMIN ? adminApplicationInclude : applicationInclude,
    });
  }

  async remove(id: number, user: JwtPayload) {
    const application = await this.findOne(id, user);
    if (application.creditStatus === CreditStatus.APPROVED) {
      throw new BadRequestException('Approved applications cannot be deleted');
    }

    await this.prisma.interviewStage.deleteMany({
      where: { applicationId: id },
    });

    return this.prisma.application.delete({
      where: { id },
    });
  }
}