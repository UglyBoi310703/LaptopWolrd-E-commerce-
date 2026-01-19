export interface Address {
  id: string;
  userId: string;
  fullName: string;
  phone: string;
  city: string;
  district: string;
  ward: string;
  address: string;
  notes?: string;
  isDefault: boolean;
  createdAt: string;
}

export interface CreateAddressDTO {
  fullName: string;
  phone: string;
  city: string;
  district: string;
  ward: string;
  address: string;
  notes?: string;
  isDefault?: boolean;
}
