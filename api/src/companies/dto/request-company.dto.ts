import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsNotEmpty, IsOptional, IsString, IsUrl } from 'class-validator';

export class RequestCompanyDto {
  @ApiProperty({ example: 'Acme Tech Cambodia' })
  @IsString()
  @IsNotEmpty()
  companyName: string;

  @ApiProperty({ example: 'Software Development' })
  @IsString()
  @IsNotEmpty()
  industry: string;

  @ApiPropertyOptional({ example: 'https://acmetech.example.com' })
  @IsOptional()
  @IsUrl({ protocols: ['http', 'https'], require_protocol: true })
  websiteUrl?: string;
}
