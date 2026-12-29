import { HttpErrorResponse, provideHttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { http, HttpResponse } from 'msw';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../environments/environment';
import { worker } from '../testing/mock/browser';
import { Game } from '../types/games';
import { PageResponse } from '../types/page-response';
import { ApiService, GameQuery } from './api.service';

const GAMES_URL = `${environment.apiUrl}/games/pagination`;

const EMPTY_QUERY: GameQuery = {
  platformIds: [],
  genreId: null,
  search: null,
  page: 1,
  pageSize: 20,
};

const TEST_PAGE: PageResponse<Game> = {
  items: [
    {
      id: 1,
      slug: 'test-game-1',
      name: 'test game 1',
      released: '2000-01-01',
      backgroundImage: 'https://example.com/image.jpg',
      rating: 5,
      platforms: [{ id: 1, name: 'PC', slug: 'pc' }],
    },
  ],
  totalCount: 10,
  hasNext: true,
};

describe('ApiService', () => {
  describe('loadGames', () => {
    it.each<{ description: string; query: Partial<GameQuery>; expected: string[][] }>([
      { description: 'only paging when no filter is set', query: {}, expected: [] },
      { description: 'only paging when search is empty', query: { search: '' }, expected: [] },
      {
        description: 'platformIds as repeated params',
        query: { platformIds: [1, 2] },
        expected: [
          ['platformIds', '1'],
          ['platformIds', '2'],
        ],
      },
      { description: 'genreId', query: { genreId: 4 }, expected: [['genreId', '4']] },
      {
        description: 'search with special characters',
        query: { search: 'tom & jerry' },
        expected: [['search', 'tom & jerry']],
      },
    ])('should send $description', async ({ query, expected }) => {
      const requestSpy = vi.fn<(params: string[][]) => void>();
      worker.use(
        http.get(GAMES_URL, ({ request }) => {
          requestSpy([...new URL(request.url).searchParams.entries()]);
          return HttpResponse.json(TEST_PAGE);
        }),
      );

      await firstValueFrom(setup().loadGames({ ...EMPTY_QUERY, ...query }));

      expect(requestSpy).toHaveBeenCalledExactlyOnceWith([
        ...expected,
        ['page', '1'],
        ['pageSize', '20'],
      ]);
    });

    it('should return page response without any mapping', async () => {
      worker.use(http.get(GAMES_URL, () => HttpResponse.json(TEST_PAGE)));

      await expect(firstValueFrom(setup().loadGames(EMPTY_QUERY))).resolves.toEqual(TEST_PAGE);
    });

    it('should propagate server error', async () => {
      worker.use(http.get(GAMES_URL, () => new HttpResponse(null, { status: 500 })));

      await expect(firstValueFrom(setup().loadGames(EMPTY_QUERY))).rejects.toBeInstanceOf(
        HttpErrorResponse,
      );
    });
  });
});

function setup(): ApiService {
  TestBed.configureTestingModule({ providers: [provideHttpClient()] });
  return TestBed.inject(ApiService);
}
