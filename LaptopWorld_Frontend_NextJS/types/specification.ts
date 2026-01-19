export type SpecificationType = 'text' | 'number' | 'select';

export interface SpecificationField {
  key: string;
  label: string;
  type: SpecificationType;
  required: boolean;
  unit?: string;
  options?: string[];
  order: number;
}

export type ProductSpecifications = Record<string, string>;
