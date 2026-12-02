import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { PrismaModule } from './prisma/prisma.module';
import { CompaniesModule } from './companies/companies.module';
import { ApplicationsModule } from './applications/applications.module';
import { InterviewStagesModule } from './interview-stages/interview-stages.module';
import { UsersModule } from './users/users.module';

@Module({
  imports: [PrismaModule, CompaniesModule, ApplicationsModule, InterviewStagesModule, UsersModule],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
