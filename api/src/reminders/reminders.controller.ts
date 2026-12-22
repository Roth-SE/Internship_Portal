import { Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { Roles } from '../auth/decorators/roles.decorator';
import { Role } from '../generated/prisma/enums.js';
import { RemindersService } from './reminders.service';

@Controller('reminders')
@Roles(Role.ADMIN)
export class RemindersController {
  constructor(private readonly remindersService: RemindersService) {}

  @HttpCode(HttpStatus.OK)
  @Post('run')
  runCheck() {
    return this.remindersService.checkUpcomingInterviews();
  }
}
