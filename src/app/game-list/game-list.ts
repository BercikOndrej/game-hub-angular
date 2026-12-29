import { Component, inject, signal } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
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
import { Tooltip } from '../directives/tooltip/tooltip';
import { Button } from '../shared/button/button';
import { Card } from '../shared/card/card';
import { MultiselectBox } from '../shared/muiltiselect-box/multiselect-box';
import { RatingStars } from '../shared/rating-stars/rating-stars';
import RxResourceGameHubStore from '../stores/rx-resource-game-hub.store';
import { Platform } from '../types/games';
import { InfiniteScrollingDirective } from '../directives/InfiniteScrollingDirective';

const PLATFORM_ICON_MAP: Partial<Record<string, string>> = {
  Pc: 'simpleSteam',
  Playstation: 'simplePlaystation',
  Xbox: 'faBrandXbox',
  MacOs: 'simpleApplearcade',
  iOS: 'simpleApple',
  Linux: 'simpleLinux',
  Android: 'simpleAndroid',
  Web: 'simpleGooglechrome',
  Nintendo: 'faSolidGamepad',
};

@Component({
  imports: [
    Card,
    RatingStars,
    NgIcon,
    Tooltip,
    MultiselectBox,
    Button,
    InfiniteScrollingDirective,
  ],
  selector: 'app-game-list',
  templateUrl: './game-list.html',
  styleUrl: './game-list.css',
  providers: [
    provideIcons({
      simpleSteam,
      simpleLinux,
      simplePlaystation,
      simpleAndroid,
      simpleGooglechrome,
      simpleApple,
      simpleApplearcade,
      faBrandXbox,
      faSolidGamepad,
    }),
  ],
})
export class GameList {
  // Signal store

  // private store = inject(GameHubSignalStore);
  // protected games = linkedSignal(() => this.store.getGames());

  // Http resource store
  // protected store = inject(HttpResourcesGameHubStore);

  // Rx resource store
  protected readonly store = inject(RxResourceGameHubStore);

  protected readonly selectedPlatformIds = signal<number[]>([]);

  protected changeSelectedPlatforms = (values: number[]): void => {
    this.selectedPlatformIds.set(values);
  };

  protected filterGames(): void {
    this.store.setSeledctedPlatformIds(this.selectedPlatformIds());
  }

  protected getPlatformIcon(platform: Platform): string {
    if (platform.slug.includes('playstation')) {
      return PLATFORM_ICON_MAP['Playstation']!;
    }
    if (platform.slug.includes('pc')) {
      return PLATFORM_ICON_MAP['Pc']!;
    }
    if (platform.slug.includes('ios')) {
      return PLATFORM_ICON_MAP['iOS']!;
    }
    if (platform.slug.includes('mac')) {
      return PLATFORM_ICON_MAP['MacOs']!;
    }
    if (platform.slug.includes('nintendo')) {
      return PLATFORM_ICON_MAP['Nintendo']!;
    }
    if (platform.slug.includes('xbox')) {
      return PLATFORM_ICON_MAP['Xbox']!;
    }
    if (platform.slug.includes('android')) {
      return PLATFORM_ICON_MAP['Android']!;
    }
    if (platform.slug.includes('web')) {
      return PLATFORM_ICON_MAP['Web']!;
    }
    if (platform.slug.includes('linux')) {
      return PLATFORM_ICON_MAP['Linux']!;
    }
    return '';
  }

  // protected normalizePlatformIcons(platforms: readonly Platform[]): Record<string, string> {
  //   return platforms
  //     .map((platform) => {
  //       if (platform.slug.includes('playstation')) {
  //         return 'Playstation';
  //       }
  //       if (platform.slug.includes('windows')) {
  //         return 'Pc';
  //       }
  //       if (platform.slug.includes('macos')) {
  //         return 'MacOs';
  //       }
  //       if (platform.slug.includes('nintendo')) {
  //         return 'Nintendo';
  //       }
  //       if (platform.slug.includes('xbox')) {
  //         return 'Xbox';
  //       }
  //       if (platform.slug.includes('android')) {
  //         return 'Android';
  //       }
  //       if (platform.slug.includes('web')) {
  //         return 'Web';
  //       }
  //       if (platform.slug.includes('linux')) {
  //         return 'Linux';
  //       }
  //       return '';
  //     })
  //     .filter((key) => key in PLATFORM_ICON_MAP)
  // }
}
