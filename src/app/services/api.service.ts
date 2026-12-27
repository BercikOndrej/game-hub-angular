import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { ApiResponse } from '../types/api-response';
import * as MapHelpers from '../types/map-helpers';
import { GameDto, GenreDto } from '../types/dtos';
import { Game, Genre, Platform } from '../types/games';
import {environment} from '../../environments/environment';

export interface GameQuery {
  platformIds: number[];
  genreId: number | null;
  search: string | null;
  page: number;
  pageSize: number;
}

@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly GenresUrl = `${environment.apiUrl}/genres`;
  // private readonly GamesUrl = `${environment.apiUrl}/games`;
  // private readonly PlatformsUrl = `${environment.apiUrl}/platforms`;
  private readonly GamesUrl = 'https://api.rawg.io/api/games';
  private readonly PlatformsUrl = 'https://api.rawg.io/api/platforms/lists/parents';
  private readonly client = inject(HttpClient);

  public loadGames(query: GameQuery): Observable<ApiResponse<Game>> {
    let params = new HttpParams();
    if (query.platformIds.length > 0) {
      params = params.set('parent_platforms', query.platformIds.join(','));
    }
    if (query.genreId) {
      params = params.set('genres', query.genreId.toString());
    }

    if (query.search) {
      params = params.set('search', query.search);
    }

    params = params.set('page', query.page);
    params = params.set('page_size', query.pageSize);

    const request = this.client.get<ApiResponse<GameDto>>(this.GamesUrl, { params }).pipe(
      map((response) => ({
        ...response,
        results: response.results.map((dto: GameDto) => MapHelpers.dtoToGame(dto)),
      })),
    );

    return request;
  }

  public getGame(): Observable<Game> {
    return this.client
      .get<GameDto>(this.GamesUrl, {})
      .pipe(map((dto: GameDto) => MapHelpers.dtoToGame(dto)));
  }

  public loadGenres(): Observable<Genre[]> {
    return this.client
      .get<Genre[]>(this.GenresUrl, {});
  }

  public getGennre(): Observable<Genre> {
    return this.client
      .get<Genre>(this.GenresUrl, {});
  }

  public loadPlatforms(): Observable<Platform[]> {
    return this.client
      .get<ApiResponse<Platform>>(this.PlatformsUrl, {})
      .pipe(map((response) => response.results));
  }
}
