import { Controller, Get, Post, Body, Patch, Param, Delete, ParseIntPipe } from '@nestjs/common';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import type { JwtPayload } from '../auth/types/jwt-payload';
import { InterviewStagesService } from './interview-stages.service';
import { CreateInterviewStageDto } from './dto/create-interview-stage.dto';
import { UpdateInterviewStageDto } from './dto/update-interview-stage.dto';
import { User } from '../users/entities/user.entity';

@Controller('interview-stages')
export class InterviewStagesController {
  constructor(private readonly interviewStagesService: InterviewStagesService) {}

  @Post()
  create(
    @Body() createInterviewStageDto: CreateInterviewStageDto,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.interviewStagesService.create(createInterviewStageDto, user);
  }

  @Get()
  findAll(@CurrentUser() user: JwtPayload) {
    return this.interviewStagesService.findAll(user);
  }

  @Get(':id')
  findOne(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.interviewStagesService.findOne(id, user);
  }

  @Patch(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateInterviewStageDto: UpdateInterviewStageDto,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.interviewStagesService.update(id, updateInterviewStageDto, user);
  }

  @Delete(':id')
  remove(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.interviewStagesService.remove(id, user);
  }
}