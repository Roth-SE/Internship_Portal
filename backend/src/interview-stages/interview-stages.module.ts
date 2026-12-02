import { Module } from '@nestjs/common';
import { InterviewStagesService } from './interview-stages.service';
import { InterviewStagesController } from './interview-stages.controller';

@Module({
  controllers: [InterviewStagesController],
  providers: [InterviewStagesService],
})
export class InterviewStagesModule {}
