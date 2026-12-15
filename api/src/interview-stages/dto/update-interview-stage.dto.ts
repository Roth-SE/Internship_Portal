import { PartialType } from '@nestjs/mapped-types';
import { CreateInterviewStageDto } from './create-interview-stage.dto';
import { OmitType } from '@nestjs/mapped-types';
import { CreateApplicationDto } from '../../applications/dto/create-application.dto';

export class UpdateInterviewStageDto extends 
PartialType(
     OmitType(CreateInterviewStageDto, ['applicationId'] as const),
) {}
