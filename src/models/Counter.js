import mongoose from "mongoose";

// Counter schema for auto-incrementing IDs across all modules
const CounterSchema = new mongoose.Schema(
  {
    _id: { type: String, required: true }, // e.g., "taskId", "reportNumber", "userId", etc.
    seq: { type: Number, default: 0 },
  },
  {
    timestamps: true,
  }
);

// Static method to get next sequence number
CounterSchema.statics.getNextSequence = async function (counterName) {
  try {
    const counter = await this.findByIdAndUpdate(
      counterName,
      { $inc: { seq: 1 } },
      {
        new: true,
        upsert: true,
        setDefaultsOnInsert: true,
      }
    );
    return counter.seq;
  } catch (error) {
    throw new Error(
      `Error getting next sequence for ${counterName}: ${error.message}`
    );
  }
};

// Static method to get current sequence number
CounterSchema.statics.getCurrentSequence = async function (counterName) {
  try {
    const counter = await this.findById(counterName);
    return counter ? counter.seq : 0;
  } catch (error) {
    throw new Error(
      `Error getting current sequence for ${counterName}: ${error.message}`
    );
  }
};

// Static method to reset sequence
CounterSchema.statics.resetSequence = async function (
  counterName,
  startValue = 0
) {
  try {
    const counter = await this.findByIdAndUpdate(
      counterName,
      { seq: startValue },
      {
        new: true,
        upsert: true,
        setDefaultsOnInsert: true,
      }
    );
    return counter.seq;
  } catch (error) {
    throw new Error(
      `Error resetting sequence for ${counterName}: ${error.message}`
    );
  }
};

// Instance method to increment
CounterSchema.methods.increment = async function () {
  this.seq += 1;
  await this.save();
  return this.seq;
};

export default mongoose.models.Counter ||
  mongoose.model("Counter", CounterSchema);
