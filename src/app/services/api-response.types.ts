export interface ApiResponse<T> {
  header: { code: number; message: string };
  response: T | null;
}

export class ApiError extends Error {
  constructor(public readonly code: number, message: string) {
    super(message);
    this.name = 'ApiError';
  }
}
