import type { SQLiteDatabase } from 'expo-sqlite';

import type { InventoryTransaction, InventoryTransactionWithProduct } from '../../types/inventory';

export async function createTransaction(
  db: SQLiteDatabase,
  transaction: InventoryTransaction
) {
  await db.runAsync(
    `
      INSERT INTO inventory_transactions (
        id,
        productId,
        barcode,
        actionType,
        quantityBefore,
        quantityAfter,
        createdAt
      ) VALUES (?, ?, ?, ?, ?, ?, ?)
    `,
    transaction.id,
    transaction.productId,
    transaction.barcode,
    transaction.actionType,
    transaction.quantityBefore,
    transaction.quantityAfter,
    transaction.createdAt
  );
}

export async function getTransactions(db: SQLiteDatabase, productId?: string) {
  if (productId) {
    return db.getAllAsync<InventoryTransactionWithProduct>(
      `
        SELECT
          inventory_transactions.*,
          products.productName
        FROM inventory_transactions
        INNER JOIN products ON products.id = inventory_transactions.productId
        WHERE inventory_transactions.productId = ?
        ORDER BY inventory_transactions.createdAt DESC
      `,
      productId
    );
  }

  return db.getAllAsync<InventoryTransactionWithProduct>(`
    SELECT
      inventory_transactions.*,
      products.productName
    FROM inventory_transactions
    INNER JOIN products ON products.id = inventory_transactions.productId
    ORDER BY inventory_transactions.createdAt DESC
  `);
}
