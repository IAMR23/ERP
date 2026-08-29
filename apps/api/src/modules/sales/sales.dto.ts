import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { CustomerType } from "@prisma/client";
import { Transform, Type } from "class-transformer";
import { ArrayMinSize, IsArray, IsBoolean, IsEnum, IsOptional, IsString, ValidateIf, ValidateNested } from "class-validator";

export class SaleLineDto {
  @ApiProperty()
  @IsString()
  catalogItemId!: string;

  @ApiProperty()
  @IsString()
  quantity!: string;

  @ApiProperty()
  @IsString()
  unitPrice!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  taxRateId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @Transform(({ value }) => value === true || value === "true")
  @ValidateIf((_, value) => value !== undefined)
  @IsBoolean()
  applyTax?: boolean;
}

export class CreateSaleDto {
  @ApiProperty()
  @IsString()
  warehouseId!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  customerId?: string;

  @ApiPropertyOptional({ enum: CustomerType })
  @IsOptional()
  @IsEnum(CustomerType)
  customerType?: CustomerType;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  reference?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({ type: [SaleLineDto] })
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => SaleLineDto)
  lines!: SaleLineDto[];
}
