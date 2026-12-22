import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsNotEmpty, IsOptional, IsString, IsUrl } from 'class-validator';

export class CreateCompanyDto {
  @ApiProperty({ example: 'Canadia Bank' })
  @IsString()
  @IsNotEmpty()
  companyName: string;

  @ApiProperty({ example: 'Banking & Finance' })
  @IsString()
  @IsNotEmpty()
  industry: string;

  @ApiPropertyOptional({ example: 'https://www.canadiabank.com.kh' })
  @IsOptional()
  @IsUrl({ protocols: ['http', 'https'], require_protocol: true })
  websiteUrl?: string;
}
