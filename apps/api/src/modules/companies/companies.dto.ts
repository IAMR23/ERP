import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { IsEmail, IsIn, IsOptional, IsString, Length } from "class-validator";

export class CompanyDto {
  @ApiProperty()
  @IsString()
  legalName!: string;

  @ApiProperty()
  @IsString()
  tradeName!: string;

  @ApiProperty()
  @IsString()
  @Length(13, 13)
  ruc!: string;

  @ApiProperty()
  @IsString()
  mainAddress!: string;

  @ApiProperty()
  @IsEmail()
  email!: string;

  @ApiProperty()
  @IsString()
  phone!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  logoObjectKey?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsIn(["TEST", "PRODUCTION"])
  sriEnvironment?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  currency?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  timezone?: string;
}
