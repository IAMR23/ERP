import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { SupplierIdentificationType } from "@prisma/client";
import { IsEmail, IsEnum, IsOptional, IsString } from "class-validator";

export class SupplierDto {
  @ApiProperty()
  @IsString()
  companyId!: string;

  @ApiProperty()
  @IsString()
  fiscalId!: string;

  @ApiProperty({ enum: SupplierIdentificationType })
  @IsEnum(SupplierIdentificationType)
  identificationType!: SupplierIdentificationType;

  @ApiProperty()
  @IsString()
  legalName!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  tradeName?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsEmail()
  email?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  phone?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  address?: string;
}
