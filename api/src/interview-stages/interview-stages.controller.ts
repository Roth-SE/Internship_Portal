import { Controller, Get, Post, Body, Patch, Param, Delete, ParseIntPipe } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import type { JwtPayload } from '../auth/types/jwt-payload';
import { InterviewStagesService } from './interview-stages.service';
import { CreateInterviewStageDto } from './dto/create-interview-stage.dto';
import { UpdateInterviewStageDto } from './dto/update-interview-stage.dto';

@ApiTags('Interview Stages')
@ApiBearerAuth()
@Controller('interview-stages')
export class InterviewStagesController {
  constructor(private readonly interviewStagesService: InterviewStagesService) {}

  @ApiOperation({ summary: 'Create an interview stage on your own application' })
  @Post()
  create(
    @Body() createInterviewStageDto: CreateInterviewStageDto,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.interviewStagesService.create(createInterviewStageDto, user);
  }

  @ApiOperation({ summary: 'List your own private interview stages' })
  @Get()
  findAll(@CurrentUser() user: JwtPayload) {
    return this.interviewStagesService.findAll(user);
  }

  @ApiOperation({ summary: 'Get one of your own interview stages by ID' })
  @Get(':id')
  findOne(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.interviewStagesService.findOne(id, user);
  }

  @ApiOperation({ summary: 'Update one of your own interview stages' })
  @Patch(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateInterviewStageDto: UpdateInterviewStageDto,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.interviewStagesService.update(id, updateInterviewStageDto, user);
  }

  @ApiOperation({ summary: 'Delete one of your own interview stages' })
  @Delete(':id')
  remove(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.interviewStagesService.remove(id, user);
  }
}
