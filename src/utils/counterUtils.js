import Counter from "../models/Counter.js";

/**
 * Utility functions for managing auto-increment counters
 */
export const CounterUtils = {
  /**
   * Get the next sequence number for a counter
   * @param {string} counterName - Name of the counter (e.g., 'taskId', 'reportNumber')
   * @returns {Promise<number>} Next sequence number
   */
  async getNext(counterName) {
    return await Counter.getNextSequence(counterName);
  },

  /**
   * Get the current sequence number for a counter
   * @param {string} counterName - Name of the counter
   * @returns {Promise<number>} Current sequence number
   */
  async getCurrent(counterName) {
    return await Counter.getCurrentSequence(counterName);
  },

  /**
   * Reset a counter to a specific value
   * @param {string} counterName - Name of the counter
   * @param {number} startValue - Value to reset to (default: 0)
   * @returns {Promise<number>} New sequence number
   */
  async reset(counterName, startValue = 0) {
    return await Counter.resetSequence(counterName, startValue);
  },

  /**
   * Pre-save middleware function for auto-incrementing fields
   * @param {string} fieldName - Name of the field to increment (e.g., 'taskId')
   * @param {string} counterName - Name of the counter
   * @returns {Function} Pre-save middleware function
   */
  createAutoIncrementMiddleware(fieldName, counterName) {
    return async function (next) {
      if (this.isNew) {
        try {
          this[fieldName] = await Counter.getNextSequence(counterName);
        } catch (error) {
          return next(error);
        }
      }
      next();
    };
  },
};

export default CounterUtils;
