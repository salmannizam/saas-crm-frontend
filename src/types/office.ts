export interface OfficeAddress {
  line1?: string;
  line2?: string;
  city?: string;
  state?: string;
  postalCode?: string;
  country?: string;
}

export interface Office {
  id: string;
  name: string;
  code: string;
  parentOfficeId: string | null;
  parentOffice?: { id: string; name: string; code: string } | null;
  address: OfficeAddress;
  status: 'active' | 'inactive';
}
