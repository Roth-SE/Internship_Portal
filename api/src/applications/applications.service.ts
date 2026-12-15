import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import type { JwtPayload } from '../auth/types/jwt-payload';
import { Role } from '../generated/prisma/enums.js';
import { PrismaService } from '../prisma/prisma.service';
import { CreateApplicationDto } from './dto/create-application.dto';
import { UpdateApplicationDto } from './dto/update-application.dto';

const userPublicSelect = {
  id: true,
  email: true,
  name: true,
  role: true,
};

const applicationInclude = {
  company: true,
  user: { select: userPublicSelect },
  interviewStages: true,
};

@Injectable()
export class ApplicationsService {
  constructor(private readonly prisma: PrismaService) {}

  create(createApplicationDto: CreateApplicationDto, userId:number) {
    return this.prisma.application.create({
      data: { 
        ...createApplicationDto,
        userId,
      },
      include: applicationInclude,
    });
  }

  findAll(user: JwtPayload) {
  return this.prisma.application.findMany({
    where: user.role === Role.ADMIN ? undefined : { userId: user.sub },
    orderBy: { id: 'asc' },
    include: applicationInclude,
  });
}

  async findOne(id: number, user: JwtPayload) {
    const application = await this.prisma.application.findUnique({
      where: { id },
      include: applicationInclude,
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
      data: updateApplicationDto,
      include: applicationInclude,
    });
  }

  async remove(id: number, user: JwtPayload) {
    await this.findOne(id, user);
    return this.prisma.application.delete({
      where: { id },
    });
  }
}