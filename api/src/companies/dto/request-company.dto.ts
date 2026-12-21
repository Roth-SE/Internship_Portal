import { IsNotEmpty, IsOptional, IsString, IsUrl } from 'class-validator';

export class RequestCompanyDto {
  @IsString()
  @IsNotEmpty()
  companyName: string;

  @IsString()
  @IsNotEmpty()
  industry: string;

  @IsOptional()
  @IsUrl({ protocols: ['http', 'https'], require_protocol: true })
  websiteUrl?: string;
}
