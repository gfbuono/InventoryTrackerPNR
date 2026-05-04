# Store Inventory Tracker MVP

An Expo + React Native MVP for a small store inventory workflow where the product database is built as items are scanned.

The app uses:

- Expo Router for screen navigation
- `expo-camera` with `CameraView` for barcode scanning
- `expo-sqlite` for local offline data storage
- TypeScript throughout the project

SQLite was chosen over AsyncStorage because this MVP needs structured product records, unique barcode lookups, transaction history, and searchable inventory queries. That makes it a cleaner local foundation, and the service/repository split also makes a later move to Supabase easier.

## Features

- Home screen with scan, inventory, and manual add actions
- Barcode scan flow:
  - existing barcode opens the saved product
  - new barcode opens the Barcode not found create flow
- Manual product creation
- Unique barcode enforcement
- Product detail screen with quantity controls
- Inventory transaction history for create, add, remove, set quantity, and edit actions
- Inventory list search by product name, barcode, size, color, and category
- Low stock warning when quantity is `1` or `0`

## Project structure

```text
app/
  _layout.tsx
  index.tsx
  scan.tsx
  inventory.tsx
  history.tsx
  product/
    create.tsx
    [id].tsx
    edit/
      [id].tsx
components/
  AppButton.tsx
  FormField.tsx
  ProductForm.tsx
  QuantityModal.tsx
  Screen.tsx
src/
  constants/
  db/
    migrations.ts
    repositories/
  services/
  types/
  utils/
```

## Windows PowerShell commands

If you already have Node.js installed:

```powershell
cd C:\Users\grego\InventoryTrackerPNW
npm install
npx expo start
```

Helpful platform shortcuts:

```powershell
npx expo start --android
npx expo start --web
```

If you want to create the project from scratch in another folder with the current Expo template first, Expo's docs currently recommend:

```powershell
npx create-expo-app@latest --template default@sdk-55
```

I generated the files in this workspace manually, so for this folder you only need `npm install` and `npx expo start`.

## How to run on a phone

1. Start the dev server:

```powershell
npx expo start
```

2. Install Expo Go on your phone.
3. Scan the QR code from the terminal or browser.
4. Grant camera permission when prompted.

## Manual test checklist

### 1. New barcode flow

1. Open `Scan Barcode`.
2. Scan a barcode that does not exist in the local database.
3. Confirm the app opens the `Barcode not found` create screen.
4. Save the product.
5. Confirm the product detail screen opens and a `created` history entry exists.

### 2. Existing barcode flow

1. Scan the same barcode again.
2. Confirm the app opens the existing product detail screen instead of the create screen.

### 3. Duplicate barcode protection

1. Try to create another product using the same barcode.
2. Confirm the app shows an error and opens the existing product record.

### 4. Quantity changes

1. Tap `Add 1`.
2. Tap `Remove 1`.
3. Tap `Set Quantity` and enter a new number.
4. Confirm quantity never goes below `0`.
5. Confirm each change creates a history row with `before` and `after` values.

### 5. Inventory search

1. Open `View Inventory`.
2. Search by:
   - product name
   - barcode
   - size
   - color
   - category
3. Confirm low stock items show the warning badge when quantity is `1` or `0`.

## Notes for future Supabase migration

The main swap points are:

- `src/db/repositories/*` for storage access
- `src/services/inventoryService.ts` for business rules

That means you can replace the SQLite repository functions with Supabase calls later while keeping most screen code intact.

## Reference notes

This project uses the currently recommended Expo barcode approach from the Expo Camera docs:

- `expo-camera` + `CameraView`
- `onBarcodeScanned`
- `barcodeScannerSettings`

Expo's older `expo-barcode-scanner` package is deprecated in the docs in favor of `expo-camera`.
