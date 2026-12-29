import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { PageResponse } from '../types/page-response';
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
  private readonly GamesUrl = `${environment.apiUrl}/games`;
  private readonly PlatformsUrl = `${environment.apiUrl}/platforms`;
  private readonly client = inject(HttpClient);

  public loadGames(query: GameQuery): Observable<PageResponse<Game>> {
    let params = new HttpParams();

    for (const platformId of query.platformIds) {
      params = params.append('platformIds', platformId);
    }

    if (query.genreId) {
      params = params.set('genreId', query.genreId.toString());
    }

    if (query.search) {
      params = params.set('search', query.search);
    }

    params = params.set('page', query.page);
    params = params.set('pageSize', query.pageSize);

    return this.client.get<PageResponse<Game>>(`${this.GamesUrl}/pagination`, { params });
  }


  public loadGenres(): Observable<Genre[]> {
    return this.client
      .get<Genre[]>(this.GenresUrl, {});
  }

  public loadPlatforms(): Observable<Platform[]> {
    return this.client
      .get<Platform[]>(this.PlatformsUrl, {})
  }
}
