# Counter Management System

This system provides centralized auto-incrementing counters for all modules in the GMS application.

## Overview

The `Counter` model manages auto-incrementing sequences for various entities like tasks, reports, users, etc. This ensures unique, sequential numbering across the application.

## Files

- `src/models/Counter.js` - Main Counter model
- `src/utils/counterUtils.js` - Utility functions for counter management

## Usage

### Basic Usage

```javascript
import Counter from "../models/Counter.js";

// Get next sequence number
const nextTaskId = await Counter.getNextSequence("taskId");

// Get current sequence number
const currentValue = await Counter.getCurrentSequence("taskId");

// Reset counter
await Counter.resetSequence("taskId", 1000);
```

### Using Utility Functions

```javascript
import { CounterUtils } from "../utils/counterUtils.js";

// Get next sequence
const nextId = await CounterUtils.getNext("taskId");

// Reset counter
await CounterUtils.reset("taskId", 1);
```

### Adding Auto-Increment to a Model

```javascript
import mongoose from "mongoose";
import { CounterUtils } from "../utils/counterUtils.js";

const MySchema = new mongoose.Schema({
  myId: { type: Number, unique: true },
  // ... other fields
});

// Add auto-increment middleware
MySchema.pre(
  "save",
  CounterUtils.createAutoIncrementMiddleware("myId", "myCounter")
);

export default mongoose.model("MyModel", MySchema);
```

## Current Counters

- `taskId` - Auto-incrementing task IDs
- `reportNumber` - Auto-incrementing report numbers

## Management

### Viewing Counter Values

```javascript
// Check all counters
const counters = await Counter.find({});
console.log(counters);
```

### Manual Counter Management

```javascript
// Set a specific counter value
await Counter.findByIdAndUpdate("taskId", { seq: 500 });

// Delete a counter (resets to 0 on next use)
await Counter.findByIdAndDelete("oldCounter");
```

## Best Practices

1. **Consistent Naming**: Use descriptive counter names (e.g., `taskId`, `reportNumber`)
2. **Unique Fields**: Always mark auto-increment fields as `unique: true`
3. **Error Handling**: Wrap counter operations in try-catch blocks
4. **Testing**: Test counter operations in development before deploying

## Troubleshooting

### Counter Not Incrementing

- Check if the Counter model is properly imported
- Verify the counter name matches exactly
- Ensure database connection is working

### Duplicate Values

- This shouldn't happen due to MongoDB's atomic operations
- If duplicates occur, check for manual ID assignments bypassing the counter

### Resetting Counters

Use the reset function carefully as it will affect future numbering:

```javascript
// Reset task counter to start from 1001
await CounterUtils.reset("taskId", 1000);
```
