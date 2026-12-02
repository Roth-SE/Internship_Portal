import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateInterviewStageDto } from './dto/create-interview-stage.dto';
import { UpdateInterviewStageDto } from './dto/update-interview-stage.dto';

@Injectable()
export class InterviewStagesService {
  constructor(private readonly prisma: PrismaService) {}

  create(createInterviewStageDto: CreateInterviewStageDto) {
    return this.prisma.interviewStage.create({
      data: {
        ...createInterviewStageDto,
        scheduledDate: new Date(createInterviewStageDto.scheduledDate),
      },
    });
  }

  findAll() {
    return this.prisma.interviewStage.findMany({
      orderBy: { scheduledDate: 'asc' },
      include: { application: true },
    });
  }

  async findOne(id: number) {
    const stage = await this.prisma.interviewStage.findUnique({
      where: { id },
      include: { application: true },
    });
    if (!stage) {
      throw new NotFoundException(`Interview stage #${id} not found`);
    }
    return stage;
  }

  async update(id: number, updateInterviewStageDto: UpdateInterviewStageDto) {
    await this.findOne(id);
    return this.prisma.interviewStage.update({
      where: { id },
      data: {
        ...updateInterviewStageDto,
        ...(updateInterviewStageDto.scheduledDate && {
          scheduledDate: new Date(updateInterviewStageDto.scheduledDate),
        }),
      },
    });
  }

  async remove(id: number) {
    await this.findOne(id);
    return this.prisma.interviewStage.delete({
      where: { id },
    });
  }
}