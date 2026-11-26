import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { WatchedTvService } from './watched-tv.service';
import { CreateWatchedTvDto } from './dto/create-watched-tv.dto';

@Controller('watched-tv')
export class WatchedTvController {
  constructor(private readonly watchedTvService: WatchedTvService) {}

  @Post()
  create(@Body() createDto: CreateWatchedTvDto) {
    return this.watchedTvService.create(createDto);
  }

  @Get('user/:userId')
  findByUser(
    @Param('userId') userId: string,
    @Query('page') page?: string,
    @Query('search') search?: string,
    @Query('status') status?: string,
    @Query('sortBy') sortBy?: string,
  ) {
    const parsedPage = parseInt(page ?? '1', 10);
    return this.watchedTvService.findByUserId(
      userId,
      parsedPage,
      search,
      status,
      sortBy,
    );
  }

  @Get('details/:tmdbId')
  getDetails(@Param('tmdbId') tmdbId: string) {
    return this.watchedTvService.getExternalTvDetails(+tmdbId);
  }

  @Get('details/:tmdbId/season/:seasonNumber')
  getSeason(
    @Param('tmdbId') tmdbId: string,
    @Param('seasonNumber') seasonNumber: string,
    @Query('userId') userId: string = 'usuario_local_1',
  ) {
    return this.watchedTvService.getSeasonDetails(
      +tmdbId,
      +seasonNumber,
      userId,
    );
  }

  @Patch(':id/watch')
  markAsWatched(@Param('id') id: string) {
    return this.watchedTvService.markShowAsWatched(id);
  }

  @Post('episodes/toggle')
  toggleEpisode(
    @Body()
    body: {
      userId: string;
      tvShowTmdbId: number;
      seasonNumber: number;
      episodeNumber: number;
    },
  ) {
    return this.watchedTvService.toggleEpisodeWatched(
      body.userId,
      body.tvShowTmdbId,
      body.seasonNumber,
      body.episodeNumber,
    );
  }
}
