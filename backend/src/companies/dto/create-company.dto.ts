import { IsNotEmpty, IsString, IsUrl } from "class-validator";

export class CreateCompanyDto {
    @IsString()
    @IsNotEmpty()
    companyName: string;

    @IsString()
    @IsNotEmpty()
    industry: string;
     
    @IsUrl()
    @IsNotEmpty()
    websiteUrl: string;
    
}
