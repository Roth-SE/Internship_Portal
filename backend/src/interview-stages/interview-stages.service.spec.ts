import { Test, TestingModule } from '@nestjs/testing';
import { InterviewStagesService } from './interview-stages.service';

describe('InterviewStagesService', () => {
  let service: InterviewStagesService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [InterviewStagesService],
    }).compile();

    service = module.get<InterviewStagesService>(InterviewStagesService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
