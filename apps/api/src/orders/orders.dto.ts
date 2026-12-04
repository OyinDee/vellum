import { IsIn, IsInt, IsOptional, IsString, Max, Min } from 'class-validator';

export class CreateOrderDto {
  @IsString()
  listingId!: string;

  @IsOptional()
  @IsIn(['PERSONAL', 'COMMERCIAL', 'EXTENDED'])
  license?: 'PERSONAL' | 'COMMERCIAL' | 'EXTENDED';
}

export class ResolveDisputeDto {
  @IsIn(['REFUND', 'RELEASE'])
  resolution!: 'REFUND' | 'RELEASE';

  @IsOptional()
  @IsString()
  note?: string;
}

export class DisputeDto {
  @IsOptional()
  @IsString()
  note?: string;
}

export class TopUpDto {
  @IsInt()
  @Min(100)
  @Max(1_000_000)
  amountCents!: number;
}
