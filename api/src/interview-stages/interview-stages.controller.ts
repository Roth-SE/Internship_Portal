import { Controller, Get, Post, Body, Patch, Param, Delete, ParseIntPipe } from '@nestjs/common';
import { InterviewStagesService } from './interview-stages.service';
import { CreateInterviewStageDto } from './dto/create-interview-stage.dto';
import { UpdateInterviewStageDto } from './dto/update-interview-stage.dto';

@Controller('interview-stages')
export class InterviewStagesController {
  constructor(private readonly interviewStagesService: InterviewStagesService) {}

  @Post()
  create(@Body() createInterviewStageDto: CreateInterviewStageDto) {
    return this.interviewStagesService.create(createInterviewStageDto);
  }

  @Get()
  findAll() {
    return this.interviewStagesService.findAll();
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.interviewStagesService.findOne(id);
  }

  @Patch(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateInterviewStageDto: UpdateInterviewStageDto,
  ) {
    return this.interviewStagesService.update(id, updateInterviewStageDto);
  }

  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.interviewStagesService.remove(id);
  }
}