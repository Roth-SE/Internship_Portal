import { Logger } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { PrismaService } from '../prisma/prisma.service';
import { RemindersService } from './reminders.service';

const mockPrisma = {
  interviewStage: {
    findMany: jest.fn(),
  },
};

describe('RemindersService', () => {
  let service: RemindersService;
  let logSpy: jest.SpyInstance;

  beforeEach(async () => {
    jest.clearAllMocks();
    logSpy = jest.spyOn(Logger.prototype, 'log').mockImplementation(() => undefined);

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        RemindersService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();

    service = module.get<RemindersService>(RemindersService);
  });

  afterEach(() => {
    logSpy.mockRestore();
  });

  it('queries stages in the next 24h without password, logs each, and returns count', async () => {
    const scheduled = new Date(Date.now() + 6 * 60 * 60 * 1000);
    mockPrisma.interviewStage.findMany.mockResolvedValue([
      {
        id: 1,
        stageName: 'Technical Interview',
        scheduledDate: scheduled,
        application: {
          user: { id: 2, name: 'Sokha Chan', email: 'sokha.chan@itc.edu.kh' },
          company: { companyName: 'ABA Bank' },
        },
      },
    ]);

    const result = await service.checkUpcomingInterviews();

    const query = mockPrisma.interviewStage.findMany.mock.calls[0][0];
    expect(query.where.scheduledDate.gte).toBeInstanceOf(Date);
    expect(query.where.scheduledDate.lte).toBeInstanceOf(Date);
    const windowMs =
      query.where.scheduledDate.lte.getTime() - query.where.scheduledDate.gte.getTime();
    expect(windowMs).toBe(24 * 60 * 60 * 1000);

    expect(query.include.application.select.user.select).toEqual({
      id: true,
      name: true,
      email: true,
    });
    expect(query.include.application.select.user.select.password).toBeUndefined();

    expect(logSpy).toHaveBeenCalledWith(expect.stringContaining('Sokha Chan'));
    expect(logSpy).toHaveBeenCalledWith(expect.stringContaining('ABA Bank'));
    expect(result.remindersFound).toBe(1);
    expect(typeof result.checkedAt).toBe('string');
  });

  it('logs a 0-reminders message when no interviews are due in 24h', async () => {
    mockPrisma.interviewStage.findMany.mockResolvedValue([]);

    const result = await service.checkUpcomingInterviews();

    expect(logSpy).toHaveBeenCalledWith(expect.stringContaining('0 reminders found'));
    expect(result.remindersFound).toBe(0);
  });
});
