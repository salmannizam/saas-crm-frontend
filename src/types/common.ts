export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
  meta?: PaginationMeta;
}

/** Stable error envelope returned by the backend global exception filter. */
export interface ApiErrorResponse {
  success: false;
  code: string;
  statusCode: number;
  message: string | string[];
  details?: Record<string, unknown>;
  timestamp: string;
  path: string;
}

export interface PaginationMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface PaginatedResponse<T> {
  items: T[];
  meta: PaginationMeta;
}

export interface QueryParams {
  page?: number;
  limit?: number;
  search?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  [key: string]: string | number | undefined;
}

export type EntityType = 
  | 'lead' 
  | 'customer' 
  | 'contact' 
  | 'deal' 
  | 'task' 
  | 'followup' 
  | 'note' 
  | 'comment' 
  | 'file' 
  | 'quotation' 
  | 'invoice';

export interface SelectOption {
  label: string;
  value: string;
}
