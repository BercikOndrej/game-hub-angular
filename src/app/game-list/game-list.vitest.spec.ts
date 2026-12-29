import { AnyHandler, http, HttpResponse } from 'msw';
import { worker } from '../testing/mock/browser';
import { render } from 'vitest-browser-angular';
import { GameList } from './game-list';
import { provideHttpClient } from '@angular/common/http';
import { page } from 'vitest/browser';
import { environment } from '../../environments/environment';
import { Game, Platform } from '../types/games';
import { PageResponse } from '../types/page-response';
import { faBrandXbox } from '@ng-icons/font-awesome/brands';
import { faSolidGamepad } from '@ng-icons/font-awesome/solid';
import {
  simpleAndroid,
  simpleApple,
  simpleApplearcade,
  simpleGooglechrome,
  simpleLinux,
  simplePlaystation,
  simpleSteam,
} from '@ng-icons/simple-icons';

const GAMES_URL = `${environment.apiUrl}/games/pagination`;

const TEST_GAMES: Game[] = [
  {
    id: 1,
    slug: 'test-game-1',
    name: 'test game 1',
    released: '2000-01-01',
    backgroundImage: '',
    rating: 5,
    platforms: [{ id: 1, name: 'PC', slug: 'pc' }],
  },
  {
    id: 2,
    slug: 'test-game-2',
    name: 'test game 2',
    released: '2000-01-01',
    backgroundImage: '',
    rating: 1,
    platforms: [{ id: 2, name: 'PlayStation', slug: 'playstation' }],
  },
];

const TEST_PLATFORMS: Platform[] = [
  { id: 1, name: 'PC', slug: 'pc' },
  { id: 2, name: 'PlayStation', slug: 'playstation' },
];

describe('Game list', async () => {
  it('should display games', async () => {
    worker.use(http.get(GAMES_URL, () => HttpResponse.json(toPage(TEST_GAMES))));
    await setup();

    await expect.element(page.getByText('test game 1')).toBeVisible();
    await expect.element(page.getByText('test game 2')).toBeVisible();
  });

  it('should display info message when no games are unavailable', async () => {
    worker.use(http.get(GAMES_URL, () => HttpResponse.json(toPage([]))));
    await setup();

    await expect.element(page.getByText('No games are available')).toBeVisible();
  });

  it('should display warning message while error occurs during games loading', async () => {
    worker.use(http.get(GAMES_URL, () => HttpResponse.error()));

    await setup();

    await expect.element(page.getByText(/Error occurs:.*\/games/)).toBeVisible();
  });

  it('should display warning message while error occurs during platforms loading', async () => {
    worker.use(http.get(`${environment.apiUrl}/platforms`, () => HttpResponse.error()));

    await setup();

    await expect.element(page.getByText(/Error occurs:.*\/platforms/)).toBeVisible();
  });

  it('should display only games for selected platform after filtering', async () => {
    const gamesRequestSpy = vi.fn<(platformIds: string[]) => void>();

    const handlers: AnyHandler[] = [
      http.get(`${environment.apiUrl}/platforms`, () => HttpResponse.json(TEST_PLATFORMS)),
      http.get(GAMES_URL, ({ request }) => {
        const platformIds: string[] = new URL(request.url).searchParams.getAll('platformIds');
        gamesRequestSpy(platformIds);
        return HttpResponse.json(toPage(platformIds.includes('2') ? [TEST_GAMES[1]] : TEST_GAMES));
      }),
    ];
    worker.use(...handlers);

    await setup();

    await expect.element(page.getByText('test game 1')).toBeVisible();
    await expect.element(page.getByText('test game 2')).toBeVisible();

    await page.getByRole('button', { name: 'Select platforms' }).click();
    await expect.element(page.getByRole('listbox', { name: 'Platforms' })).toBeVisible();
    await page.getByRole('option', { name: 'PlayStation' }).click();
    await closeOverlay();
    // Label switches from "Select platforms" to "N platforms selected"
    await expect
      .element(page.getByRole('button', { name: '1 platforms selected' }))
      .toHaveAttribute('aria-expanded', 'false');
    await page.getByRole('button', { name: 'Filter', exact: true }).click();

    await vi.waitFor(() => expect(gamesRequestSpy).toHaveBeenLastCalledWith(['2']));
    await expect.element(page.getByText('test game 1', { exact: true })).not.toBeInTheDocument();
    await expect.element(page.getByText('test game 2', { exact: true })).toBeVisible();
  });

  it.each([
    { slug: 'pc', icon: simpleSteam },
    { slug: 'playstation5', icon: simplePlaystation },
    { slug: 'xbox-one', icon: faBrandXbox },
    { slug: 'ios', icon: simpleApple },
    { slug: 'macos', icon: simpleApplearcade },
    { slug: 'nintendo-switch', icon: faSolidGamepad },
    { slug: 'android', icon: simpleAndroid },
    { slug: 'web', icon: simpleGooglechrome },
    { slug: 'linux', icon: simpleLinux },
  ])('should display proper icon for platform $slug', async ({ slug, icon }) => {
    useGameWithPlatforms([{ id: 1, name: slug, slug }]);
    await setup();

    await expect.element(page.getByText('test game 1')).toBeVisible();
    await vi.waitFor(() => expect(renderedIconPaths()).toEqual([iconPath(icon)]));
  });

  it('should display icon for each platform of the same family', async () => {
    useGameWithPlatforms([
      { id: 1, name: 'PlayStation 4', slug: 'playstation4' },
      { id: 2, name: 'PlayStation 5', slug: 'playstation5' },
    ]);
    await setup();

    await expect.element(page.getByText('test game 1')).toBeVisible();
    const path = iconPath(simplePlaystation);
    await vi.waitFor(() => expect(renderedIconPaths()).toEqual([path, path]));
  });

  it('should display game without icon when its platform is unknown', async () => {
    useGameWithPlatforms([{ id: 1, name: 'Dreamcast', slug: 'dreamcast' }]);
    await setup();

    await expect.element(page.getByText('test game 1')).toBeVisible();
    expect(renderedIconPaths()).toEqual([]);
  });
});

function useGameWithPlatforms(platforms: Platform[]): void {
  worker.use(
    http.get(GAMES_URL, () => HttpResponse.json(toPage([{ ...TEST_GAMES[0], platforms }]))),
  );
}

// Compare the drawn shape, because ng-icon only logs a warning when the icon is not registered
function renderedIconPaths(): (string | null)[] {
  return [...document.querySelectorAll('.footer__platform-container ng-icon path')].map((path) =>
    path.getAttribute('d'),
  );
}

function iconPath(svg: string): string | null {
  const path = new DOMParser().parseFromString(svg, 'text/html').querySelector('path');
  if (!path) {
    throw new Error('Icon has no path');
  }
  return path.getAttribute('d');
}

function toPage(items: Game[]): PageResponse<Game> {
  return { items, totalCount: items.length, hasNext: false };
}

async function setup(): Promise<void> {
  await render(GameList, { providers: [provideHttpClient()] });
}

async function closeOverlay(): Promise<void> {
  // CDK backdrop covers the trigger while open, so close it the way a user would
  const backdrop = document.querySelector('.cdk-overlay-backdrop');
  if (!(backdrop instanceof HTMLElement)) {
    throw new Error('Overlay backdrop not found');
  }
  await page.elementLocator(backdrop).click({ position: { x: 1, y: 1 } });
}
