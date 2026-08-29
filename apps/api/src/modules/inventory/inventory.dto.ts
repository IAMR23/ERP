import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { StockEntryType } from "@prisma/client";
import { Type } from "class-transformer";
import { ArrayMinSize, IsArray, IsDateString, IsEnum, IsOptional, IsString, ValidateNested } from "class-validator";

export class StockEntryLineDto {
  @ApiProperty()
  @IsString()
  catalogItemId!: string;

  @ApiProperty()
  @IsString()
  quantity!: string;

  @ApiProperty()
  @IsString()
  unitCost!: string;
}

export class CreateStockEntryDto {
  @ApiProperty()
  @IsString()
  companyId!: string;

  @ApiProperty()
  @IsString()
  warehouseId!: string;

  @ApiProperty({ enum: StockEntryType })
  @IsEnum(StockEntryType)
  type!: StockEntryType;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  supplierId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  documentNumber?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  documentDate?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  fiscalAuth?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  reference?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  reason?: string;

  @ApiProperty({ type: [StockEntryLineDto] })
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => StockEntryLineDto)
  lines!: StockEntryLineDto[];
}

export class StockTransferLineDto {
  @ApiProperty()
  @IsString()
  catalogItemId!: string;

  @ApiProperty()
  @IsString()
  quantity!: string;
}

export class CreateStockTransferDto {
  @ApiProperty()
  @IsString()
  companyId!: string;

  @ApiProperty()
  @IsString()
  sourceWarehouseId!: string;

  @ApiProperty()
  @IsString()
  destinationWarehouseId!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  reference?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  reason?: string;

  @ApiProperty({ type: [StockTransferLineDto] })
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => StockTransferLineDto)
  lines!: StockTransferLineDto[];
}

export class StockAdjustmentLineDto {
  @ApiProperty()
  @IsString()
  catalogItemId!: string;

  @ApiProperty()
  @IsString()
  difference!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  unitCost?: string;
}

export class CreateStockAdjustmentDto {
  @ApiProperty()
  @IsString()
  warehouseId!: string;

  @ApiProperty()
  @IsString()
  reason!: string;

  @ApiProperty()
  @IsString()
  reference!: string;

  @ApiProperty({ type: [StockAdjustmentLineDto] })
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => StockAdjustmentLineDto)
  lines!: StockAdjustmentLineDto[];
}

export class StockCountLineDto {
  @ApiProperty()
  @IsString()
  catalogItemId!: string;

  @ApiProperty()
  @IsString()
  physicalQty!: string;
}

export class CreateStockCountDto {
  @ApiProperty()
  @IsString()
  warehouseId!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  reference?: string;

  @ApiProperty({ type: [StockCountLineDto] })
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => StockCountLineDto)
  lines!: StockCountLineDto[];
}
