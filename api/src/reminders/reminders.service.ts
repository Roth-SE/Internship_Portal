import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class RemindersService {
  private readonly logger = new Logger(RemindersService.name);

  constructor(private readonly prisma: PrismaService) {}

  @Cron('0 8 * * *', { timeZone: 'Asia/Phnom_Penh' })
  async checkUpcomingInterviews() {
    const now = new Date();
    const in24Hours = new Date(now.getTime() + 24 * 60 * 60 * 1000);

    const upcoming = await this.prisma.interviewStage.findMany({
      where: {
        scheduledDate: { gte: now, lte: in24Hours },
      },
      orderBy: { scheduledDate: 'asc' },
      include: {
        application: {
          select: {
            user: { select: { id: true, name: true, email: true } },
            company: { select: { companyName: true } },
          },
        },
      },
    });

    if (upcoming.length === 0) {
      this.logger.log(
        'Checked upcoming interviews: 0 reminders found in the next 24 hours.',
      );
    } else {
      for (const stage of upcoming) {
        this.logger.log(
          `Reminder: ${stage.application.user.name} — "${stage.stageName}" at ${stage.application.company.companyName} (${stage.scheduledDate.toISOString()})`,
        );
      }
    }

    return { checkedAt: now.toISOString(), remindersFound: upcoming.length };
  }
}
