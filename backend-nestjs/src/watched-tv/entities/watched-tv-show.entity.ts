import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
} from 'typeorm';

@Entity('watched_tv_shows')
export class WatchedTvShow {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  userId: string;

  @Column()
  tmdbId: number;

  @Column()
  showTitle: string;

  @Column({ nullable: true })
  originalTitle: string;

  @Column({ nullable: true })
  firstAirYear: string;

  @Column({ type: 'decimal', precision: 3, scale: 1, nullable: true })
  voteAverage: number;

  @Column({ nullable: true })
  certification: string; // Ej: "TV-MA", "16+"

  @Column({ nullable: true })
  genres: string; // Ej: "Drama, Crimen"

  @Column({ default: false })
  isWatched: boolean;

  @CreateDateColumn()
  createdAt: Date;
}
