import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseEnumPipe,
  ParseIntPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import type { JwtPayload } from '../auth/types/jwt-payload';
import { CompanyStatus, Role } from '../generated/prisma/enums.js';
import { CompaniesService } from './companies.service';
import { CreateCompanyDto } from './dto/create-company.dto';
import { RequestCompanyDto } from './dto/request-company.dto';
import { UpdateCompanyDto } from './dto/update-company.dto';

@ApiTags('Companies')
@ApiBearerAuth()
@Controller('companies')
export class CompaniesController {
  constructor(private readonly companiesService: CompaniesService) {}

  @Roles(Role.ADMIN)
  @ApiOperation({ summary: 'Create an approved company (Admin only)' })
  @Post()
  create(@Body() createCompanyDto: CreateCompanyDto) {
    return this.companiesService.create(createCompanyDto);
  }

  @ApiOperation({ summary: 'Request a new company to be reviewed (status: PENDING)' })
  @Post('request')
  requestCompany(
    @Body() dto: RequestCompanyDto,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.companiesService.requestCompany(dto, user.sub);
  }

  @ApiOperation({ summary: 'List company requests submitted by the current user' })
  @Get('my-requests')
  findMyRequests(@CurrentUser() user: JwtPayload) {
    return this.companiesService.findMyRequests(user.sub);
  }

  @ApiOperation({ summary: 'List companies (Students see APPROVED only; Admins can filter by status)' })
  @ApiQuery({ name: 'status', enum: CompanyStatus, required: false })
  @Get()
  findAll(
    @CurrentUser() user: JwtPayload,
    @Query('status', new ParseEnumPipe(CompanyStatus, { optional: true }))
    status?: CompanyStatus,
  ) {
    return this.companiesService.findAll(user, status);
  }

  @ApiOperation({ summary: 'Get a single company by ID' })
  @Get(':id')
  findOne(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.companiesService.findOne(id, user);
  }

  @Roles(Role.ADMIN)
  @ApiOperation({ summary: 'Approve a pending company request (Admin only)' })
  @Patch(':id/approve')
  approve(@Param('id', ParseIntPipe) id: number) {
    return this.companiesService.approve(id);
  }

  @Roles(Role.ADMIN)
  @ApiOperation({ summary: 'Reject a pending company request (Admin only)' })
  @Patch(':id/reject')
  reject(@Param('id', ParseIntPipe) id: number) {
    return this.companiesService.reject(id);
  }

  @Roles(Role.ADMIN)
  @ApiOperation({ summary: 'Update a company (Admin only)' })
  @Patch(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateCompanyDto: UpdateCompanyDto,
  ) {
    return this.companiesService.update(id, updateCompanyDto);
  }

  @Roles(Role.ADMIN)
  @ApiOperation({ summary: 'Delete a company (Admin only)' })
  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.companiesService.remove(id);
  }
}
