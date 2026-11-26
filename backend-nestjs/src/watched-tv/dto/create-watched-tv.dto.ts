import { IsBoolean, IsNumber, IsOptional, IsString } from 'class-validator';

export class CreateWatchedTvDto {
  @IsString()
  userId: string;

  @IsNumber()
  tmdbId: number;

  @IsString()
  showTitle: string;

  @IsString()
  @IsOptional()
  originalTitle?: string;

  @IsString()
  @IsOptional()
  firstAirYear?: string;

  @IsNumber()
  @IsOptional()
  voteAverage?: number;

  @IsString()
  @IsOptional()
  certification?: string;

  @IsString()
  @IsOptional()
  genres?: string;

  @IsBoolean()
  isWatched: boolean;
}
