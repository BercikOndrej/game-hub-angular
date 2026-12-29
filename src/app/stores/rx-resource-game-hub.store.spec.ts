import { provideHttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { http, HttpResponse } from 'msw';
import type { Mock } from 'vitest';
import { environment } from '../../environments/environment';
import { worker } from '../testing/mock/browser';
import { Game, Platform } from '../types/games';
import { PageResponse } from '../types/page-response';
import RxResourceGameHubStore from './rx-resource-game-hub.store';

const GAMES_URL = `${environment.apiUrl}/games/pagination`;
const TOTAL_COUNT = 3;

const TEST_PLATFORMS: Platform[] = [
  { id: 1, name: 'PC', slug: 'pc' },
  { id: 2, name: 'PlayStation', slug: 'playstation' },
];

describe('RxResourceGameHubStore', () => {
  it('should append games of the next page', async () => {
    const { store } = await setup();
    expect(gameIds(store)).toEqual([1, 2]);
    expect(store.hasMore()).toBe(true);

    await loadSecondPage(store);

    expect(gameIds(store)).toEqual([1, 2, 3]);
  });

  it('should not request another page when all games are loaded', async () => {
    const { store, requestSpy } = await setup();
    await loadSecondPage(store);
    requestSpy.mockClear();

    store.loadMore();
    TestBed.tick();

    expect(store.hasMore()).toBe(false);
    expect(store.areGamesLoading()).toBe(false);
    expect(requestSpy).not.toHaveBeenCalled();
  });

  it('should ignore loadMore while a page is already loading', async () => {
    const { store, requestSpy } = await setup();
    requestSpy.mockClear();

    store.loadMore();
    store.loadMore();
    await waitForGames(store, [1, 2, 3]);

    expect(requestSpy.mock.calls).toEqual([['page=2&pageSize=20']]);
  });

  it.each<{
    filter: string;
    applyFilter: (store: RxResourceGameHubStore) => void;
    expectedQuery: string;
  }>([
    {
      filter: 'genre',
      applyFilter: (store) => store.setGenreId(4),
      expectedQuery: 'genreId=4&page=1&pageSize=20',
    },
    {
      filter: 'search',
      applyFilter: (store) => store.setSearch('witcher'),
      expectedQuery: 'search=witcher&page=1&pageSize=20',
    },
    {
      filter: 'platforms',
      applyFilter: (store) => store.setSeledctedPlatformIds([2]),
      expectedQuery: 'platformIds=2&page=1&pageSize=20',
    },
  ])(
    'should reset to the first page when $filter changes',
    async ({ applyFilter, expectedQuery }) => {
      const { store, requestSpy } = await setup();
      await loadSecondPage(store);
      requestSpy.mockClear();

      applyFilter(store);
      await waitForGames(store, [1, 2]);

      // Exactly one request: the new filter must never be combined with the old page
      expect(requestSpy.mock.calls).toEqual([[expectedQuery]]);
    },
  );

  it('should ignore platform ids that are not available', async () => {
    const { store } = await setup();

    store.setSeledctedPlatformIds([2, 999]);

    expect(store.selectedPlatformIdsValue()).toEqual([2]);
  });

  it('should expose error and stop paging when the next page fails', async () => {
    const { store } = await setup();
    worker.use(http.get(GAMES_URL, () => new HttpResponse(null, { status: 500 })));

    store.loadMore();
    await vi.waitFor(() => expect(store.gamesError()).toBeDefined());

    expect(gameIds(store)).toEqual([1, 2]);
    expect(store.hasMore()).toBe(false);
  });
});

function createGame(id: number): Game {
  return {
    id,
    slug: `test-game-${id}`,
    name: `test game ${id}`,
    released: '2000-01-01',
    backgroundImage: '',
    rating: 5,
    platforms: [],
  };
}

function gameIds(store: RxResourceGameHubStore): number[] {
  return store.games().map(({ id }) => id);
}

async function waitForGames(store: RxResourceGameHubStore, ids: number[]): Promise<void> {
  await vi.waitFor(() => {
    expect(store.areGamesLoading()).toBe(false);
    expect(gameIds(store)).toEqual(ids);
  });
}

async function loadSecondPage(store: RxResourceGameHubStore): Promise<void> {
  store.loadMore();
  await waitForGames(store, [1, 2, 3]);
}

interface SetupResult {
  store: RxResourceGameHubStore;
  requestSpy: Mock<(query: string) => void>;
}

async function setup(): Promise<SetupResult> {
  const requestSpy = vi.fn<(query: string) => void>();
  worker.use(
    http.get(`${environment.apiUrl}/platforms`, () => HttpResponse.json(TEST_PLATFORMS)),
    http.get(GAMES_URL, ({ request }) => {
      const params = new URL(request.url).searchParams;
      requestSpy(params.toString());
      const isFirstPage = params.get('page') === '1';
      return HttpResponse.json({
        items: isFirstPage ? [createGame(1), createGame(2)] : [createGame(3)],
        totalCount: TOTAL_COUNT,
        hasNext: isFirstPage,
      } satisfies PageResponse<Game>);
    }),
  );

  TestBed.configureTestingModule({ providers: [provideHttpClient()] });
  const store = TestBed.inject(RxResourceGameHubStore);
  await waitForGames(store, [1, 2]);
  await vi.waitFor(() => expect(store.platforms()).toEqual(TEST_PLATFORMS));

  return { store, requestSpy };
}
