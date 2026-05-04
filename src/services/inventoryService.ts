import type { SQLiteDatabase } from 'expo-sqlite';

import { getProductByBarcode, getProductById } from '../db/repositories/products';
import { createTransaction } from '../db/repositories/transactions';
import type {
  InventoryActionType,
  InventoryTransaction,
  Product,
  ProductFormValues,
} from '../types/inventory';
import { createId } from '../utils/createId';

export class DuplicateBarcodeError extends Error {
  existingProduct: Product;

  constructor(existingProduct: Product) {
    super('Barcode already exists');
    this.existingProduct = existingProduct;
  }
}

export async function createProduct(db: SQLiteDatabase, values: ProductFormValues) {
  const now = new Date().toISOString();
  const normalized = normalizeProductValues(values);

  // This exact lookup is the source of truth for barcode matching in local storage.
  // Future backend work can replace this repository call without changing screen behavior.
  const existingProduct = await getProductByBarcode(db, normalized.barcode);
  if (existingProduct) {
    throw new DuplicateBarcodeError(existingProduct);
  }

  const product: Product = {
    id: createId('product'),
    barcode: normalized.barcode,
    productName: normalized.productName,
    category: normalized.category,
    size: normalized.size,
    color: normalized.color,
    quantity: normalized.quantity,
    location: normalized.location,
    notes: normalized.notes,
    createdAt: now,
    updatedAt: now,
  };

  try {
    await db.withTransactionAsync(async () => {
      await db.runAsync(
        `
          INSERT INTO products (
            id,
            barcode,
            productName,
            category,
            size,
            color,
            quantity,
            location,
            notes,
            createdAt,
            updatedAt
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `,
        product.id,
        product.barcode,
        product.productName,
        product.category,
        product.size,
        product.color,
        product.quantity,
        product.location,
        product.notes,
        product.createdAt,
        product.updatedAt
      );

      await createInventoryHistory(db, {
        productId: product.id,
        barcode: product.barcode,
        actionType: 'created',
        quantityBefore: 0,
        quantityAfter: product.quantity,
      });
    });
  } catch (error) {
    const duplicate = await handlePotentialDuplicateBarcode(db, normalized.barcode, error);
    if (duplicate) {
      throw duplicate;
    }

    throw error;
  }

  return product;
}

export async function updateProduct(db: SQLiteDatabase, productId: string, values: ProductFormValues) {
  const currentProduct = await getRequiredProduct(db, productId);
  const normalized = normalizeProductValues(values);
  const existingProduct = await getProductByBarcode(db, normalized.barcode);

  if (existingProduct && existingProduct.id !== currentProduct.id) {
    throw new DuplicateBarcodeError(existingProduct);
  }

  const updatedProduct: Product = {
    ...currentProduct,
    barcode: normalized.barcode,
    productName: normalized.productName,
    category: normalized.category,
    size: normalized.size,
    color: normalized.color,
    quantity: normalized.quantity,
    location: normalized.location,
    notes: normalized.notes,
    updatedAt: new Date().toISOString(),
  };

  try {
    await db.withTransactionAsync(async () => {
      await db.runAsync(
        `
          UPDATE products
          SET barcode = ?,
              productName = ?,
              category = ?,
              size = ?,
              color = ?,
              quantity = ?,
              location = ?,
              notes = ?,
              updatedAt = ?
          WHERE id = ?
        `,
        updatedProduct.barcode,
        updatedProduct.productName,
        updatedProduct.category,
        updatedProduct.size,
        updatedProduct.color,
        updatedProduct.quantity,
        updatedProduct.location,
        updatedProduct.notes,
        updatedProduct.updatedAt,
        updatedProduct.id
      );

      await createInventoryHistory(db, {
        productId: updatedProduct.id,
        barcode: updatedProduct.barcode,
        actionType: 'edited',
        quantityBefore: currentProduct.quantity,
        quantityAfter: updatedProduct.quantity,
      });
    });
  } catch (error) {
    const duplicate = await handlePotentialDuplicateBarcode(db, normalized.barcode, error);
    if (duplicate && duplicate.existingProduct.id !== currentProduct.id) {
      throw duplicate;
    }

    throw error;
  }

  return updatedProduct;
}

export async function addToProductQuantity(db: SQLiteDatabase, productId: string, amount: number) {
  const product = await getRequiredProduct(db, productId);
  const nextQuantity = product.quantity + Math.max(0, amount);
  return updateQuantity(db, product, nextQuantity, 'add');
}

export async function removeFromProductQuantity(db: SQLiteDatabase, productId: string, amount: number) {
  const product = await getRequiredProduct(db, productId);
  const nextQuantity = Math.max(0, product.quantity - Math.max(0, amount));
  return updateQuantity(db, product, nextQuantity, 'remove');
}

export async function setProductQuantity(db: SQLiteDatabase, productId: string, nextQuantity: number) {
  const product = await getRequiredProduct(db, productId);
  const sanitizedQuantity = Math.max(0, Math.trunc(nextQuantity));
  return updateQuantity(db, product, sanitizedQuantity, 'set');
}

export async function deleteProduct(db: SQLiteDatabase, productId: string) {
  const product = await getRequiredProduct(db, productId);

  await db.withTransactionAsync(async () => {
    await db.runAsync('DELETE FROM products WHERE id = ?', product.id);
  });

  return product;
}

async function updateQuantity(
  db: SQLiteDatabase,
  product: Product,
  nextQuantity: number,
  actionType: InventoryActionType
) {
  const updatedAt = new Date().toISOString();
  const nextProduct: Product = {
    ...product,
    quantity: nextQuantity,
    updatedAt,
  };

  await db.withTransactionAsync(async () => {
    await db.runAsync(
      'UPDATE products SET quantity = ?, updatedAt = ? WHERE id = ?',
      nextQuantity,
      updatedAt,
      product.id
    );

    await createInventoryHistory(db, {
      productId: product.id,
      barcode: product.barcode,
      actionType,
      quantityBefore: product.quantity,
      quantityAfter: nextQuantity,
    });
  });

  return nextProduct;
}

async function createInventoryHistory(
  db: SQLiteDatabase,
  values: {
    productId: string;
    barcode: string;
    actionType: InventoryActionType;
    quantityBefore: number;
    quantityAfter: number;
  }
) {
  const transaction: InventoryTransaction = {
    id: createId('txn'),
    productId: values.productId,
    barcode: values.barcode,
    actionType: values.actionType,
    quantityBefore: values.quantityBefore,
    quantityAfter: values.quantityAfter,
    createdAt: new Date().toISOString(),
  };

  await createTransaction(db, transaction);
}

async function getRequiredProduct(db: SQLiteDatabase, productId: string) {
  const product = await getProductById(db, productId);

  if (!product) {
    throw new Error(`Product ${productId} was not found.`);
  }

  return product;
}

async function handlePotentialDuplicateBarcode(
  db: SQLiteDatabase,
  barcode: string,
  error: unknown
) {
  const message = error instanceof Error ? error.message : '';

  if (!message.includes('UNIQUE constraint failed: products.barcode')) {
    return null;
  }

  const existingProduct = await getProductByBarcode(db, barcode);
  return existingProduct ? new DuplicateBarcodeError(existingProduct) : null;
}

function normalizeProductValues(values: ProductFormValues) {
  const barcode = values.barcode.trim();
  const productName = values.productName.trim();

  if (!barcode) {
    throw new Error('Barcode is required.');
  }

  if (!productName) {
    throw new Error('Product name is required.');
  }

  const parsedQuantity = values.quantity.trim() ? Number.parseInt(values.quantity, 10) : 0;

  if (Number.isNaN(parsedQuantity) || parsedQuantity < 0) {
    throw new Error('Quantity must be a whole number that is 0 or higher.');
  }

  return {
    barcode,
    productName,
    category: values.category,
    size: values.size.trim(),
    color: values.color.trim(),
    quantity: parsedQuantity,
    location: values.location.trim(),
    notes: values.notes.trim(),
  };
}
