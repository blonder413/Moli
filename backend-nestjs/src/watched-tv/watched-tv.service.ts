import {
  ConflictException,
  HttpException,
  HttpStatus,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import axios from 'axios';
import { WatchedTvShow } from './entities/watched-tv-show.entity';
import { WatchedEpisode } from './entities/watched-episode.entity';
import { CreateWatchedTvDto } from './dto/create-watched-tv.dto';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class WatchedTvService {
  private readonly tmdbApiUrl = 'https://api.themoviedb.org';
  private readonly tmdbApiToken: string;

  constructor(
    @InjectRepository(WatchedTvShow)
    private readonly tvShowRepository: Repository<WatchedTvShow>,
    @InjectRepository(WatchedEpisode)
    private readonly episodeRepository: Repository<WatchedEpisode>,
    private readonly configService: ConfigService,
  ) {
    this.tmdbApiToken = this.configService.get<string>('TMDB_API_TOKEN') ?? '';
  }

  // 1. Guardar serie en el catálogo (evitando duplicados)
  async create(createDto: CreateWatchedTvDto) {
    const existing = await this.tvShowRepository.findOne({
      where: { userId: createDto.userId, tmdbId: createDto.tmdbId },
    });

    if (existing) {
      throw new ConflictException('Esta serie ya se encuentra en tu catálogo.');
    }

    const newShow = this.tvShowRepository.create(createDto);
    return await this.tvShowRepository.save(newShow);
  }

  // 2. Listar, filtrar y ordenar series del usuario (paginado de a 20)
  async findByUserId(
    userId: string,
    page: number = 1,
    search?: string,
    status?: string,
    sortBy?: string,
  ) {
    const limit = 20;
    const skip = (page - 1) * limit;
    const searchTrimmed = search ? search.trim() : '';

    const queryBuilder = this.tvShowRepository
      .createQueryBuilder('show')
      .where('show.userId = :userId', { userId });

    if (status === 'watched') {
      queryBuilder.andWhere('show.isWatched = :isWatched', { isWatched: true });
    } else if (status === 'pending') {
      queryBuilder.andWhere('show.isWatched = :isWatched', {
        isWatched: false,
      });
    }

    if (searchTrimmed !== '') {
      queryBuilder.andWhere(
        `(LOWER(show.showTitle) LIKE LOWER(:search)
          OR LOWER(show.originalTitle) LIKE LOWER(:search)
          OR LOWER(show.genres) LIKE LOWER(:search))`,
        { search: `%${searchTrimmed}%` },
      );
    }

    if (sortBy === 'rating') {
      queryBuilder.orderBy('show.voteAverage', 'DESC');
    } else if (sortBy === 'releaseDate') {
      queryBuilder.orderBy('show.firstAirYear', 'DESC');
    } else {
      queryBuilder.orderBy('show.createdAt', 'DESC');
    }

    const [records, totalItems] = await queryBuilder
      .take(limit)
      .skip(skip)
      .getManyAndCount();

    return {
      records,
      meta: {
        totalItems,
        itemCount: records.length,
        itemsPerPage: limit,
        totalPages: Math.ceil(totalItems / limit) || 1,
        currentPage: page,
      },
    };
  }

  // 3. Marcar serie completa como vista
  async markShowAsWatched(id: string) {
    const show = await this.tvShowRepository.findOne({ where: { id } });
    if (!show) throw new NotFoundException('Serie no encontrada');
    show.isWatched = true;
    return await this.tvShowRepository.save(show);
  }

  // 4. Obtener detalles de la serie desde TMDb (incluye géneros, clasificación y temporadas)
  async getExternalTvDetails(tmdbId: number) {
    try {
      const url = `${this.tmdbApiUrl}/3/tv/${tmdbId}?language=es-CO&append_to_response=videos,watch/providers,credits,content_ratings`;
      const response = await axios.get(url, {
        headers: {
          Authorization: `Bearer ${this.tmdbApiToken.trim()}`,
          Accept: 'application/json',
        },
      });

      const data = response.data;

      // Extraer clasificación regional (CO -> MX -> US)
      const ratings = data.content_ratings?.results || [];
      const regionalRating =
        ratings.find((r: any) => r.iso_3166_1 === 'CO') ||
        ratings.find((r: any) => r.iso_3166_1 === 'MX') ||
        ratings.find((r: any) => r.iso_3166_1 === 'US');
      const certification = regionalRating?.rating || 'N/A';

      // Extraer etiquetas de género como arreglo limpio
      const genresList: string[] = (data.genres || []).map((g: any) => g.name);

      return {
        ...data,
        certification,
        genresList,
      };
    } catch (error: any) {
      const errorDetail =
        error.response?.data || error.message || 'Error desconocido';
      console.error('Error real TMDb TV:', errorDetail);

      throw new HttpException(
        typeof errorDetail === 'string'
          ? errorDetail
          : JSON.stringify(errorDetail),
        HttpStatus.BAD_GATEWAY,
      );
    }
  }

  // 5. Obtener capítulos y tráiler de una temporada + estado de visto en MariaDB
  async getSeasonDetails(tmdbId: number, seasonNumber: number, userId: string) {
    try {
      const url = `${this.tmdbApiUrl}/3/tv/${tmdbId}/season/${seasonNumber}?language=es-CO&append_to_response=videos`;
      const response = await axios.get(url, {
        headers: {
          Authorization: `Bearer ${this.tmdbApiToken.trim()}`,
          Accept: 'application/json',
        },
      });

      // Consultamos qué capítulos de esta temporada ya vio el usuario
      const watchedEpisodes = await this.episodeRepository.find({
        where: { userId, tvShowTmdbId: tmdbId, seasonNumber },
      });
      const watchedSet = new Set(watchedEpisodes.map((ep) => ep.episodeNumber));

      // Inyectamos el booleano `isWatched` en cada episodio
      const episodesWithStatus = (response.data.episodes || []).map(
        (ep: any) => ({
          ...ep,
          isWatched: watchedSet.has(ep.episode_number),
        }),
      );

      return {
        ...response.data,
        episodes: episodesWithStatus,
      };
    } catch (error) {
      throw new HttpException(
        'Error al obtener la temporada en TMDb',
        HttpStatus.BAD_GATEWAY,
      );
    }
  }

  // 6. Marcar o desmarcar un episodio específico como visto
  async toggleEpisodeWatched(
    userId: string,
    tvShowTmdbId: number,
    seasonNumber: number,
    episodeNumber: number,
  ) {
    const existing = await this.episodeRepository.findOne({
      where: { userId, tvShowTmdbId, seasonNumber, episodeNumber },
    });

    if (existing) {
      await this.episodeRepository.remove(existing);
      return { watched: false };
    }

    const newRecord = this.episodeRepository.create({
      userId,
      tvShowTmdbId,
      seasonNumber,
      episodeNumber,
    });
    await this.episodeRepository.save(newRecord);
    return { watched: true };
  }
}
