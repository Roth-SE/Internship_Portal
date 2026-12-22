import { Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Roles } from '../auth/decorators/roles.decorator';
import { Role } from '../generated/prisma/enums.js';
import { RemindersService } from './reminders.service';

@ApiTags('Reminders')
@ApiBearerAuth()
@Controller('reminders')
@Roles(Role.ADMIN)
export class RemindersController {
  constructor(private readonly remindersService: RemindersService) {}

  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Manually trigger the upcoming-interview reminder check (Admin only)' })
  @Post('run')
  runCheck() {
    return this.remindersService.checkUpcomingInterviews();
  }
}
