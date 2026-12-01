export interface CatalogItemData { sku: string; name: string; kind: 'product' | 'service'; category?: string; unit: string; currency: string; price: number; isActive: boolean; }
export interface CatalogItem extends CatalogItemData { _id: string; updatedAt: string; }
