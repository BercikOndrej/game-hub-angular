import { http, HttpResponse } from 'msw';
import { environment } from '../../../environments/environment';

export const handlers = [
  http.get(`${environment.apiUrl}/genres`, () => HttpResponse.json([])),
  http.get(`${environment.apiUrl}/games/pagination`, () =>
    HttpResponse.json({ items: [], totalCount: 0, hasNext: false }),
  ),
  http.get(`${environment.apiUrl}/platforms`, () => HttpResponse.json([])),
];
