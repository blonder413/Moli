import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
} from 'typeorm';

@Entity('watched_episodes')
export class WatchedEpisode {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  userId: string;

  @Column()
  tvShowTmdbId: number;

  @Column()
  seasonNumber: number;

  @Column()
  episodeNumber: number;

  @CreateDateColumn()
  watchedAt: Date;
}
