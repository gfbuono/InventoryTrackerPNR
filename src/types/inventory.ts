export type ProductCategory =
  | 'Jacket'
  | 'Pants'
  | 'Shirt'
  | 'Vest'
  | 'Shoes'
  | 'Tie'
  | 'Accessory'
  | 'Other';

export type InventoryActionType = 'created' | 'add' | 'remove' | 'set' | 'edited';

export interface Product {
  id: string;
  barcode: string;
  productName: string;
  category: ProductCategory;
  size: string;
  color: string;
  quantity: number;
  location: string;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface InventoryTransaction {
  id: string;
  productId: string;
  barcode: string;
  actionType: InventoryActionType;
  quantityBefore: number;
  quantityAfter: number;
  createdAt: string;
}

export interface InventoryTransactionWithProduct extends InventoryTransaction {
  productName: string;
}

export interface ProductFormValues {
  barcode: string;
  productName: string;
  category: ProductCategory;
  size: string;
  color: string;
  quantity: string;
  location: string;
  notes: string;
}
