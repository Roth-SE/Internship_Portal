import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import type { JwtPayload } from '../auth/types/jwt-payload';
import { Role } from '../generated/prisma/enums.js';
import { PrismaService } from '../prisma/prisma.service';
import { CreateInterviewStageDto } from './dto/create-interview-stage.dto';
import { UpdateInterviewStageDto } from './dto/update-interview-stage.dto';

@Injectable()
export class InterviewStagesService {
  constructor(private readonly prisma: PrismaService) {}

  async create(createInterviewStageDto: CreateInterviewStageDto, user: JwtPayload) {
    const application = await this.prisma.application.findUnique({
      where: { id: createInterviewStageDto.applicationId }
    });
    if(!application){
      throw new NotFoundException('Application not found');
    }
    if(application.userId !== user.sub){
      throw new ForbiddenException('You do not have the permission to create the interview stage for this application');
    }
    return this.prisma.interviewStage.create({
      data: {
        ...createInterviewStageDto,
        scheduledDate: new Date(createInterviewStageDto.scheduledDate),
      },
    });
  }

  findAll( user: JwtPayload ) {
    return this.prisma.interviewStage.findMany({
      where: user.role === Role.ADMIN ? {} : {
        application: { userId: user.sub} 
      },
      orderBy: { scheduledDate: 'asc' },
      include: { application: { include: { company: true } } },
    });
  }

  async findOne(id: number, user: JwtPayload) {
    const stage = await this.prisma.interviewStage.findUnique({
      where: { id },
      include: { application: { include: { company: true } } },
    });
    if (!stage) {
      throw new NotFoundException(`Interview stage #${id} not found`);
    }
    if(stage.application.userId !== user.sub && user.role !== Role.ADMIN){
      throw new ForbiddenException('You do not have access to this interview stage')
    }
    return stage;
  }

  async update(id: number, updateInterviewStageDto: UpdateInterviewStageDto, user: JwtPayload) {
    const stage = await this.findOne(id, user);
    if(stage.application.userId !== user.sub){
      throw new ForbiddenException('Only the student owner can modify this interview stage');
    }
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

  async remove(id: number, user: JwtPayload) {
    const stage = await this.findOne(id, user);
    if(stage.application.userId !== user.sub){
      throw new ForbiddenException('Only the student owner can delete this interview stage');
    }
    return this.prisma.interviewStage.delete({
      where: { id },
    });
  }
}