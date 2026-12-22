import { Test, TestingModule } from '@nestjs/testing';
import { InterviewStagesController } from './interview-stages.controller';
import { InterviewStagesService } from './interview-stages.service';

describe('InterviewStagesController', () => {
  let controller: InterviewStagesController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [InterviewStagesController],
      providers: [{ provide: InterviewStagesService, useValue: {} }],
    }).compile();

    controller = module.get<InterviewStagesController>(InterviewStagesController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
