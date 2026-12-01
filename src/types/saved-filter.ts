export interface SavedFilter {
  id: string;
  name: string;
  module: string;
  filters: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
  isDefault?: boolean;
  createdBy?: string | { _id: string };
}

export interface CreateSavedFilterData {
  name: string;
  module: string;
  filters: Record<string, unknown>;
  isDefault?: boolean;
}
