import type { SQLiteDatabase } from 'expo-sqlite';

import type { Product } from '../../types/inventory';

export async function getProductById(db: SQLiteDatabase, id: string) {
  return (await db.getFirstAsync<Product>(
    'SELECT * FROM products WHERE id = ? LIMIT 1',
    id
  )) ?? null;
}

export async function getProductByBarcode(db: SQLiteDatabase, barcode: string) {
  return (await db.getFirstAsync<Product>(
    'SELECT * FROM products WHERE barcode = ? LIMIT 1',
    barcode
  )) ?? null;
}

export async function searchProducts(db: SQLiteDatabase, searchTerm = '') {
  const normalizedSearch = searchTerm.trim();

  if (!normalizedSearch) {
    return db.getAllAsync<Product>('SELECT * FROM products ORDER BY productName COLLATE NOCASE ASC');
  }

  const likeValue = `%${normalizedSearch}%`;

  return db.getAllAsync<Product>(
    `
      SELECT *
      FROM products
      WHERE productName LIKE $query
        OR barcode LIKE $query
        OR size LIKE $query
        OR color LIKE $query
        OR category LIKE $query
      ORDER BY productName COLLATE NOCASE ASC
    `,
    { $query: likeValue }
  );
}
