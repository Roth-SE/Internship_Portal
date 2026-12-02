import { Injectable, NotFoundException } from '@nestjs/common';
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

  create(createApplicationDto: CreateApplicationDto) {
    return this.prisma.application.create({
      data: createApplicationDto,
      include: applicationInclude,
    });
  }

  findAll() {
    return this.prisma.application.findMany({
      orderBy: { id: 'asc' },
      include: applicationInclude,
    });
  }

  async findOne(id: number) {
    const application = await this.prisma.application.findUnique({
      where: { id },
      include: applicationInclude,
    });
    if (!application) {
      throw new NotFoundException(`Application #${id} not found`);
    }
    return application;
  }

  async update(id: number, updateApplicationDto: UpdateApplicationDto) {
    await this.findOne(id);
    return this.prisma.application.update({
      where: { id },
      data: updateApplicationDto,
      include: applicationInclude,
    });
  }

  async remove(id: number) {
    await this.findOne(id);
    return this.prisma.application.delete({
      where: { id },
    });
  }
}