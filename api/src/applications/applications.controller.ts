import { Controller, Get, Post, Body, Patch, Param, Delete, ParseIntPipe } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import type { JwtPayload } from '../auth/types/jwt-payload';
import { ApplicationsService } from './applications.service';
import { CreateApplicationDto } from './dto/create-application.dto';
import { UpdateApplicationDto } from './dto/update-application.dto';

@ApiTags('Applications')
@ApiBearerAuth()
@Controller('applications')
export class ApplicationsController {
  constructor(private readonly applicationsService: ApplicationsService) {}

  @ApiOperation({ summary: 'Create an internship application for the logged-in student' })
  @Post()
  create(
    @Body() createApplicationDto: CreateApplicationDto,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.applicationsService.create(createApplicationDto, user.sub);
  }

  @ApiOperation({ summary: 'List applications (Students see own; Admins see all without stages)' })
  @Get()
  findAll(@CurrentUser() user: JwtPayload) {
    return this.applicationsService.findAll(user);
  }

  @ApiOperation({ summary: 'Get a single application by ID' })
  @Get(':id')
  findOne(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.applicationsService.findOne(id, user);
  }

  @ApiOperation({ summary: 'Update an application (only Admins can change creditStatus)' })
  @Patch(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateApplicationDto: UpdateApplicationDto,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.applicationsService.update(id, updateApplicationDto, user);
  }

  @ApiOperation({ summary: 'Delete an application' })
  @Delete(':id')
  remove(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.applicationsService.remove(id, user);
  }
}
