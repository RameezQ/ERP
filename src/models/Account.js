// models/Account.js
import mongoose from "mongoose";

const accountSchema = new mongoose.Schema(
  {
    accountName: {
      type: String,
      required: [true, "Account name is required"],
      trim: true,
      minlength: [3, "Account name must be at least 3 characters"],
      maxlength: [100, "Account name cannot exceed 100 characters"],
    },
    accountCode: {
      type: String,
      required: [true, "Account code is required"],
      trim: true,
      unique: false, // Will be unique per company
      match: [/^\d+$/, "Account code must contain only numbers"],
    },
    accountType: {
      type: String,
      required: [true, "Account type is required"],
      enum: ["asset", "liability", "equity", "revenue", "expense"],
    },
    detailType: {
      type: String,
      required: [true, "Detail type is required"],
      enum: [
        // Asset detail types
        "current_asset",
        "fixed_asset",
        "other_asset",
        "bank",
        "accounts_receivable",
        // Liability detail types
        "current_liability",
        "long_term_liability",
        "accounts_payable",
        "credit_card",
        // Equity detail types
        "equity",
        "retained_earnings",
        "owner_equity",
        // Revenue detail types
        "sales",
        "service_revenue",
        "other_income",
        // Expense detail types
        "operating_expense",
        "cost_of_goods_sold",
        "other_expense",
      ],
    },
    parentAccount: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Account",
      default: null,
    },
    openingBalance: {
      type: Number,
      default: 0,
      min: [0, "Opening balance cannot be negative"],
    },
    currentBalance: {
      type: Number,
      default: function () {
        return this.openingBalance;
      },
    },
    asOfDate: {
      type: Date,
      required: [true, "As of date is required"],
      default: Date.now,
    },
    description: {
      type: String,
      trim: true,
      maxlength: [500, "Description cannot exceed 500 characters"],
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    taxReporting: {
      type: Boolean,
      default: false,
    },
    companyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Company",
      required: [true, "Company ID is required"],
      index: true, // Add index for better query performance
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Created by is required"],
    },
    lastModifiedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
    // Accounting specific fields
    normalBalance: {
      type: String,
      enum: ["debit", "credit"],
      required: true,
      default: function () {
        // Set normal balance based on account type
        const debitTypes = ["asset", "expense"];
        const creditTypes = ["liability", "equity", "revenue"];

        if (debitTypes.includes(this.accountType)) {
          return "debit";
        } else if (creditTypes.includes(this.accountType)) {
          return "credit";
        }
        return "debit"; // Default fallback
      },
    },
    level: {
      type: Number,
      default: 0, // 0 = top level, 1 = sub account, etc.
    },
    fullPath: {
      type: String,
      default: "", // Full hierarchy path for easier querying
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Compound index for unique account codes per company
accountSchema.index({ accountCode: 1, companyId: 1 }, { unique: true });

// Index for efficient querying
accountSchema.index({ companyId: 1, accountType: 1 });
accountSchema.index({ companyId: 1, isActive: 1 });
accountSchema.index({ parentAccount: 1 });

// Virtual for sub-accounts
accountSchema.virtual("subAccounts", {
  ref: "Account",
  localField: "_id",
  foreignField: "parentAccount",
});

// Pre-save middleware to update level and full path
accountSchema.pre("save", async function (next) {
  try {
    // Update hierarchy information
    if (this.isModified("parentAccount") || this.isNew) {
      if (this.parentAccount) {
        // Ensure parent belongs to same company
        const parent = await mongoose.model("Account").findOne({
          _id: this.parentAccount,
          companyId: this.companyId,
        });

        if (!parent) {
          return next(
            new Error(
              "Parent account not found or belongs to different company"
            )
          );
        }

        // Check for circular reference
        if (parent._id.toString() === this._id.toString()) {
          return next(new Error("Account cannot be its own parent"));
        }

        this.level = parent.level + 1;
        this.fullPath = parent.fullPath
          ? `${parent.fullPath} > ${this.accountName}`
          : `${parent.accountName} > ${this.accountName}`;
      } else {
        this.level = 0;
        this.fullPath = this.accountName;
      }
    }

    // Update fullPath if account name changed
    if (this.isModified("accountName") && !this.isModified("parentAccount")) {
      if (this.parentAccount) {
        const parent = await mongoose
          .model("Account")
          .findById(this.parentAccount);
        if (parent) {
          this.fullPath = parent.fullPath
            ? `${parent.fullPath} > ${this.accountName}`
            : `${parent.accountName} > ${this.accountName}`;
        }
      } else {
        this.fullPath = this.accountName;
      }
    }

    next();
  } catch (error) {
    next(error);
  }
});

// Instance method to get account hierarchy
accountSchema.methods.getHierarchy = async function () {
  const hierarchy = [];
  let current = this;

  while (current) {
    hierarchy.unshift({
      _id: current._id,
      accountName: current.accountName,
      accountCode: current.accountCode,
    });

    if (current.parentAccount) {
      current = await mongoose.model("Account").findById(current.parentAccount);
    } else {
      current = null;
    }
  }

  return hierarchy;
};

// Static method to get chart of accounts tree
accountSchema.statics.getChartOfAccountsTree = async function (
  companyId,
  includeInactive = false
) {
  const query = { companyId };

  if (!includeInactive) {
    query.isActive = true;
  }

  const accounts = await this.find(query)
    .populate("parentAccount", "accountName accountCode")
    .sort({ accountCode: 1 });

  // Build tree structure
  const accountMap = {};
  const rootAccounts = [];

  // First pass: create map of all accounts
  accounts.forEach((account) => {
    accountMap[account._id] = {
      ...account.toObject(),
      children: [],
    };
  });

  // Second pass: build tree
  accounts.forEach((account) => {
    if (account.parentAccount) {
      const parent = accountMap[account.parentAccount._id];
      if (parent) {
        parent.children.push(accountMap[account._id]);
      }
    } else {
      rootAccounts.push(accountMap[account._id]);
    }
  });

  return rootAccounts;
};

// Method to validate account hierarchy (prevent circular references)
accountSchema.methods.validateHierarchy = async function (newParentId) {
  if (!newParentId) return true;

  // Check if newParentId is a descendant of this account
  const descendants = await this.constructor.find({
    fullPath: new RegExp(this.accountName),
    companyId: this.companyId,
  });

  return !descendants.some(
    (desc) => desc._id.toString() === newParentId.toString()
  );
};

const Account =
  mongoose.models.Account || mongoose.model("Account", accountSchema);

export default Account;
