import {
  IsArray,
  IsBoolean,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
import { Type } from 'class-transformer';

export const KIND_VALUES = ['TEMPLATE', 'CODE', 'ART', 'AUDIO', 'EBOOK', 'FONT', 'ASSET_PACK'] as const;
export const LICENSE_VALUES = ['PERSONAL', 'COMMERCIAL', 'EXTENDED'] as const;

export class CreateListingDto {
  @IsString()
  @MinLength(4)
  @MaxLength(90)
  title!: string;

  @IsString()
  @MinLength(10)
  @MaxLength(160)
  summary!: string;

  @IsString()
  @MinLength(40)
  @MaxLength(6000)
  description!: string;

  @IsIn(KIND_VALUES as unknown as string[])
  kind!: string;

  @IsInt()
  @Min(100)
  @Max(5_000_000)
  priceCents!: number;

  @IsOptional()
  @IsString()
  coverUrl?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  tags?: string[];

  @IsOptional()
  @IsIn(LICENSE_VALUES as unknown as string[])
  license?: string;

  @IsOptional()
  @IsString()
  @MaxLength(60)
  fileLabel?: string;

  @IsOptional()
  @IsBoolean()
  featured?: boolean;
}

export class UpdateListingDto {
  @IsOptional()
  @IsString()
  @MaxLength(90)
  title?: string;

  @IsOptional()
  @IsString()
  @MaxLength(160)
  summary?: string;

  @IsOptional()
  @IsString()
  @MaxLength(6000)
  description?: string;

  @IsOptional()
  @IsInt()
  @Min(100)
  priceCents?: number;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  tags?: string[];
}

export class QueryListingsDto {
  @IsOptional() @IsString() q?: string;
  @IsOptional() @IsString() kind?: string;
  @IsOptional() @IsString() sort?: string;
  @IsOptional() @IsString() seller?: string;

  @IsOptional() @Type(() => Number) @IsInt() @Min(1) page?: number;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(48) pageSize?: number;
}

export class CreateReviewDto {
  @IsString() orderId!: string;
  @IsInt() @Min(1) @Max(5) rating!: number;
  @IsString() @MinLength(4) @MaxLength(1200) body!: string;
}
