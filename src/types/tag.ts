export interface Tag {
  _id: string;
  name: string;
  color?: string;
  modules: string[];
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CreateTagData {
  name: string;
  color?: string;
  modules?: string[];
  isActive?: boolean;
}

export type UpdateTagData = Partial<CreateTagData>;