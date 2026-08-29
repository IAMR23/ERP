import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { CustomerType, PersonCategory, PersonIdentificationType } from "@prisma/client";
import { IsEmail, IsEnum, IsOptional, IsString } from "class-validator";

export class PersonDto {
  @ApiProperty()
  @IsString()
  companyId!: string;

  @ApiProperty({ enum: PersonCategory })
  @IsEnum(PersonCategory)
  category!: PersonCategory;

  @ApiPropertyOptional({ enum: CustomerType })
  @IsOptional()
  @IsEnum(CustomerType)
  customerType?: CustomerType;

  @ApiProperty({ enum: PersonIdentificationType })
  @IsEnum(PersonIdentificationType)
  identificationType!: PersonIdentificationType;

  @ApiProperty()
  @IsString()
  identificationNumber!: string;

  @ApiProperty()
  @IsString()
  name!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsEmail()
  email?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  phone?: string;
}
