export interface SearchResult {
  id: string;
  type: 'LEAD' | 'CUSTOMER' | 'CONTACT' | 'DEAL' | 'TASK' | 'QUOTATION' | 'INVOICE' | 'USER';
  title: string;
  subtitle: string;
  url: string;
  metadata?: Record<string, string>;
}

export interface GlobalSearchResponse {
  results: SearchResult[];
  total: number;
}