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
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import type { JwtPayload } from '../auth/types/jwt-payload';
import { CompanyStatus, Role } from '../generated/prisma/enums.js';
import { CompaniesService } from './companies.service';
import { CreateCompanyDto } from './dto/create-company.dto';
import { RequestCompanyDto } from './dto/request-company.dto';
import { UpdateCompanyDto } from './dto/update-company.dto';

@Controller('companies')
export class CompaniesController {
  constructor(private readonly companiesService: CompaniesService) {}

  @Roles(Role.ADMIN)
  @Post()
  create(@Body() createCompanyDto: CreateCompanyDto) {
    return this.companiesService.create(createCompanyDto);
  }

  @Post('request')
  requestCompany(
    @Body() dto: RequestCompanyDto,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.companiesService.requestCompany(dto, user.sub);
  }

  @Get('my-requests')
  findMyRequests(@CurrentUser() user: JwtPayload) {
    return this.companiesService.findMyRequests(user.sub);
  }

  @Get()
  findAll(
    @CurrentUser() user: JwtPayload,
    @Query('status', new ParseEnumPipe(CompanyStatus, { optional: true }))
    status?: CompanyStatus,
  ) {
    return this.companiesService.findAll(user, status);
  }

  @Get(':id')
  findOne(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.companiesService.findOne(id, user);
  }

  @Roles(Role.ADMIN)
  @Patch(':id/approve')
  approve(@Param('id', ParseIntPipe) id: number) {
    return this.companiesService.approve(id);
  }

  @Roles(Role.ADMIN)
  @Patch(':id/reject')
  reject(@Param('id', ParseIntPipe) id: number) {
    return this.companiesService.reject(id);
  }

  @Roles(Role.ADMIN)
  @Patch(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateCompanyDto: UpdateCompanyDto,
  ) {
    return this.companiesService.update(id, updateCompanyDto);
  }

  @Roles(Role.ADMIN)
  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.companiesService.remove(id);
  }
}
