import { GameDto, GenreDto } from './dtos';
import { Game, Genre } from './games';

export const dtoToGame = (dto: GameDto): Game =>
  ({
    ...dto,
    backgroundImage: dto.background_image,
    platforms: dto.platforms.map(({ platform }) => platform),
  }) satisfies Game;
