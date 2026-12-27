import { http, HttpResponse } from 'msw';
import { environment } from '../../../environments/environment';

export const handlers = [
  http.get(`${environment.apiUrl}/genres`, () => HttpResponse.json([])),
  http.get('https://api.rawg.io/api/games', () => HttpResponse.json({ count: 0, results: [] })),
  http.get(`${environment.apiUrl}/platforms`, () => HttpResponse.json([])),
];
