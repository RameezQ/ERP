# Inventory Module - Quick Start Guide

## Installation & Setup

### 1. Run Database Migrations

The models are already created. Ensure your MongoDB connection is working.

### 2. Seed Initial Data

```bash
node scripts/seedInventory.js
```

This creates:

- 6 sample categories
- 3 sample suppliers
- 5 sample items

### 3. Access the Module

Navigate to: `/business/inventory`

## File Structure

```
✅ Models Created:
   - src/models/InventoryCategory.js
   - src/models/InventoryItem.js
   - src/models/InventorySupplier.js
   - src/models/InventoryTransaction.js

✅ API Routes Created:
   - src/app/api/inventory/items/
   - src/app/api/inventory/categories/
   - src/app/api/inventory/suppliers/
   - src/app/api/inventory/transactions/

✅ Hooks Created:
   - src/hooks/useInventory.js

✅ Components Created:
   - src/components/inventory/InventoryItemsTable.js
   - src/components/inventory/InventoryItemForm.js
   - src/components/inventory/StockAnalytics.js
   - src/components/inventory/TransactionsTable.js
   - src/components/inventory/index.js

✅ Pages Created:
   - src/app/(main)/business/inventory/page.js (Items)
   - src/app/(main)/business/inventory/categories/page.js
   - src/app/(main)/business/inventory/transactions/page.js

✅ Navigation Updated:
   - src/data/sidebarModules.js (with nested menu)

✅ Documentation:
   - docs/INVENTORY_MODULE_DOCUMENTATION.md
```

## Quick Usage Examples

### Using Hooks in Components

```javascript
import { useInventoryItems, useStockAnalytics } from "@/hooks/useInventory";

// Get items with filters
const { data, isLoading, create, update, remove } = useInventoryItems({
  company: companyId,
  search: "laptop",
  page: 1,
  category: categoryId,
});

// Get analytics
const { data: analytics } = useStockAnalytics(companyId);
```

### Creating a Transaction

```javascript
await fetch("/api/inventory/transactions", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    item: itemId,
    type: "purchase",
    quantity: 100,
    company: companyId,
    createdBy: userId,
    supplier: supplierId,
    unitPrice: 50,
    totalAmount: 5000,
  }),
});
```

### Stock Status

Items automatically calculate stock status:

- **Critical**: Stock ≤ Reorder Level
- **Low**: Stock ≤ Min Stock Level
- **Normal**: Normal range
- **Overstocked**: Stock ≥ Max Stock Level

## Key Features

✅ Complete CRUD operations for items, categories, and suppliers
✅ Real-time stock tracking with automatic updates
✅ Transaction history for all inventory movements
✅ Stock analytics dashboard
✅ Low stock alerts
✅ Hierarchical categories
✅ Multi-company support
✅ Advanced filtering and search
✅ Pagination support
✅ Responsive UI components

## API Endpoints

| Endpoint                      | Method | Description        |
| ----------------------------- | ------ | ------------------ |
| `/api/inventory/items`        | GET    | List items         |
| `/api/inventory/items`        | POST   | Create item        |
| `/api/inventory/items/:id`    | GET    | Get item           |
| `/api/inventory/items/:id`    | PUT    | Update item        |
| `/api/inventory/items/:id`    | DELETE | Delete item        |
| `/api/inventory/categories`   | GET    | List categories    |
| `/api/inventory/categories`   | POST   | Create category    |
| `/api/inventory/suppliers`    | GET    | List suppliers     |
| `/api/inventory/suppliers`    | POST   | Create supplier    |
| `/api/inventory/transactions` | GET    | List transactions  |
| `/api/inventory/transactions` | POST   | Create transaction |

## Transaction Types

- `purchase` - Stock in from purchase
- `sale` - Stock out from sale
- `return` - Return to/from supplier
- `adjustment` - Manual stock correction
- `transfer` - Location transfer
- `damage` - Damaged items write-off
- `loss` - Lost items write-off
- `production` - Manufactured items
- `consumption` - Used in production

## Permissions

The module automatically generates these permissions:

- `inventory.view`
- `inventory_items.view`
- `inventory_categories.view`
- `inventory_transactions.view`

## Next Steps

1. **Run seed script** to populate test data
2. **Update permissions** in your role management
3. **Customize forms** based on your needs
4. **Add validation** as required
5. **Integrate** with other modules (accounting, sales, etc.)

## Support

See full documentation: `docs/INVENTORY_MODULE_DOCUMENTATION.md`
