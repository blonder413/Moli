import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { WatchedTvController } from './watched-tv.controller';
import { WatchedTvService } from './watched-tv.service';
import { WatchedTvShow } from './entities/watched-tv-show.entity';
import { WatchedEpisode } from './entities/watched-episode.entity';

@Module({
  imports: [TypeOrmModule.forFeature([WatchedTvShow, WatchedEpisode])],
  controllers: [WatchedTvController],
  providers: [WatchedTvService],
})
export class WatchedTvModule {}
