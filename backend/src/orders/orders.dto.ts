import {
  IsString,
  IsNotEmpty,
  IsEmail,
  MaxLength,
  IsEnum,
  IsOptional,
} from 'class-validator';
import { Stage } from '@prisma/client';
import { Transform } from 'class-transformer';

export enum RiskFilter {
  LATE = 'LATE',
  AT_RISK = 'AT_RISK',
  ON_TRACK = 'ON_TRACK',
  DELIVERED = 'DELIVERED',
}

export class OrderFilterDto {
  @IsOptional()
  @IsEnum(Stage)
  stage?: Stage;

  @IsOptional()
  @IsEnum(RiskFilter)
  risk?: RiskFilter;
}

export class ActorDto {
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  changedBy!: string;
}

export class HoldDto extends ActorDto {
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @IsNotEmpty()
  @MaxLength(500)
  reason!: string;
}

export class TrackDto {
  @Transform(({ value }) =>
    typeof value === 'string'
      ? value.trim().toUpperCase()
      : value,
  )
  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
  reference!: string;

  @Transform(({ value }) =>
    typeof value === 'string'
      ? value.trim().toLowerCase()
      : value,
  )
  @IsEmail()
  @MaxLength(254)
  email!: string;
}