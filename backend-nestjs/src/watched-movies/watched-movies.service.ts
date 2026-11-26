import {
  ConflictException,
  HttpException,
  HttpStatus,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CreateWatchedMovieDto } from './dto/create-watched-movie.dto';
import { UpdateWatchedMovieDto } from './dto/update-watched-movie.dto';
import { WatchedMovie } from './entities/watched-movie.entity';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import axios from 'axios';
import { TmdbSearchResponse } from './interfaces/response.interface';
import { TmdbMovieDetailResponse } from './interfaces/detail-movie.interface';
import { firstValueFrom } from 'rxjs';

@Injectable()
export class WatchedMoviesService {
  private readonly tmdbApiUrl = 'https://api.themoviedb.org';
  private readonly tmdbApiToken: string;

  constructor(
    @InjectRepository(WatchedMovie)
    private readonly watchedMovieRepository: Repository<WatchedMovie>,
    private readonly httpService: HttpService,
    private readonly configService: ConfigService,
  ) {
    this.tmdbApiToken = this.configService.get<string>('TMDB_API_TOKEN') ?? '';
  }

  async searchExternalMovies(query: string, includeAdult: boolean = false) {
    if (!query || query.trim() === '') {
      throw new HttpException(
        'El parámetro query es requerido',
        HttpStatus.BAD_REQUEST,
      );
    }

    try {
      const url = `${this.tmdbApiUrl}/3/search/multi?query=${encodeURIComponent(query)}&language=es-MX&include_adult=${includeAdult}&page=1`;

      const response = await axios.get(url, {
        headers: {
          Authorization: `Bearer ${this.tmdbApiToken.trim()}`,
          Accept: 'application/json',
        },
      });

      const filteredResults = (response.data.results || [])
        .filter(
          (item: any) =>
            item.media_type === 'movie' || item.media_type === 'tv',
        )
        .map((item: any) => ({
          ...item,
          title: item.title || item.name,
          original_title: item.original_title || item.original_name,
          release_date: item.release_date || item.first_air_date,
          mediaType: item.media_type, // 'movie' o 'tv'
        }));

      return {
        ...response.data,
        results: filteredResults,
      };
    } catch (error) {
      throw new HttpException(
        'Error al consultar TMDb API',
        HttpStatus.BAD_GATEWAY,
      );
    }
  }

  // 🍿 Obtener detalles avanzados (Trailers y JustWatch)
  async getExternalMovieDetails(
    tmdbId: number,
  ): Promise<TmdbMovieDetailResponse> {
    const url = `${this.tmdbApiUrl}/3/movie/${tmdbId}?language=es-MX&append_to_response=videos,watch/providers,release_dates,credits`;

    const response = await axios.get(url, {
      headers: {
        Authorization: `Bearer ${this.tmdbApiToken.trim()}`,
        Accept: 'application/json',
      },
    });

    return response.data as TmdbMovieDetailResponse;
  }

  // POST /watched-movies
  async create(
    createWatchedMovieDto: CreateWatchedMovieDto,
  ): Promise<WatchedMovie> {
    const existingRecord = await this.watchedMovieRepository.findOne({
      where: {
        userId: createWatchedMovieDto.userId,
        tmdbId: createWatchedMovieDto.tmdbId,
      },
    });

    if (existingRecord) {
      throw new ConflictException('This movie is already in your catalog');
    }

    const newMovie = this.watchedMovieRepository.create(createWatchedMovieDto);
    return await this.watchedMovieRepository.save(newMovie);
  }

  // GET /watched-movies (Lista todas las películas guardadas)
  async findAll(): Promise<WatchedMovie[]> {
    return await this.watchedMovieRepository.find();
  }

  // GET /watched-movies/user/:userId (Filtra las películas de un usuario específico)
  async findByUserId(
    userId: string,
    page: number = 1,
    search?: string,
    status?: string, // 'watched' | 'pending' | 'all'
    sortBy?: string, // 'recent' | 'rating' | 'releaseDate'
  ) {
    const limit = 20;
    const skip = (page - 1) * limit;
    const searchTrimmed = search ? search.trim() : '';

    const queryBuilder = this.watchedMovieRepository
      .createQueryBuilder('watchedMovie')
      .where('watchedMovie.userId = :userId', { userId });

    if (status === 'watched') {
      queryBuilder.andWhere('watchedMovie.isWatched = :isWatched', {
        isWatched: true,
      });
    } else if (status === 'pending') {
      queryBuilder.andWhere('watchedMovie.isWatched = :isWatched', {
        isWatched: false,
      });
    }

    if (searchTrimmed !== '') {
      queryBuilder.andWhere(
        '(LOWER(watchedMovie.movieTitle) LIKE LOWER(:search) OR LOWER(watchedMovie.originalTitle) LIKE LOWER(:search))',
        { search: `%${searchTrimmed}%` },
      );
    }

    if (sortBy === 'rating') {
      queryBuilder.orderBy('watchedMovie.voteAverage', 'DESC');
    } else if (sortBy === 'releaseDate') {
      queryBuilder.orderBy('watchedMovie.releaseYear', 'DESC');
    } else {
      queryBuilder.orderBy('watchedMovie.createdAt', 'DESC');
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

  // GET /watched-movies/:id
  async findOne(id: string): Promise<WatchedMovie> {
    const movie = await this.watchedMovieRepository.findOne({ where: { id } });
    if (!movie)
      throw new NotFoundException(`Movie record with ID ${id} not found`);
    return movie;
  }

  // PATCH /watched-movies/:id
  async update(
    id: string,
    updateWatchedMovieDto: UpdateWatchedMovieDto,
  ): Promise<WatchedMovie> {
    const movie = await this.findOne(id);
    const updatedMovie = Object.assign(movie, updateWatchedMovieDto);
    return await this.watchedMovieRepository.save(updatedMovie);
  }

  // DELETE /watched-movies/:id
  async remove(id: string): Promise<{ message: string }> {
    const movie = await this.findOne(id);
    await this.watchedMovieRepository.remove(movie);
    return { message: `Movie record with ID ${id} successfully deleted` };
  }

  async getNowPlayingMovies() {
    const url = `${this.tmdbApiUrl}/3/movie/now_playing?language=es-MX&page=1`;

    const response = await axios.get(url, {
      headers: {
        Authorization: `Bearer ${this.tmdbApiToken.trim()}`,
        Accept: 'application/json',
      },
    });

    return response.data.results;
  }

  async getUpcomingMovies() {
    const url = `${this.tmdbApiUrl}/3/movie/upcoming?language=es-MX&page=1`;

    const response = await axios.get(url, {
      headers: {
        Authorization: `Bearer ${this.tmdbApiToken.trim()}`,
        Accept: 'application/json',
      },
    });

    return response.data.results;
  }

  async markAsWatched(id: string) {
    const movie = await this.watchedMovieRepository.findOne({ where: { id } });
    if (!movie) {
      throw new NotFoundException('Película no encontrada en el catálogo');
    }
    movie.isWatched = true;
    return await this.watchedMovieRepository.save(movie);
  }
}
