// Reliable Chart of Accounts seeding script
import mongoose from "mongoose";

// MongoDB connection
const MONGODB_URI =
  process.env.MONGODB_URI ||
  "mongodb+srv://hashdecodes:xktir65MFVMM1GZk@cluster0.ksdv4.mongodb.net/gms?retryWrites=true&w=majority";

// Account Schema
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
        "current_asset",
        "fixed_asset",
        "other_asset",
        "bank",
        "accounts_receivable",
        "current_liability",
        "long_term_liability",
        "accounts_payable",
        "credit_card",
        "equity",
        "retained_earnings",
        "owner_equity",
        "sales",
        "service_revenue",
        "other_income",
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
    normalBalance: {
      type: String,
      enum: ["debit", "credit"],
      required: true,
      default: function () {
        const debitTypes = ["asset", "expense"];
        return debitTypes.includes(this.accountType) ? "debit" : "credit";
      },
    },
    level: {
      type: Number,
      default: 0,
    },
    fullPath: {
      type: String,
      default: "",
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

const Account =
  mongoose.models.Account || mongoose.model("Account", accountSchema);

// Company Schema (minimal for reference)
const companySchema = new mongoose.Schema({
  name: { type: String, required: true },
});
const Company =
  mongoose.models.Company || mongoose.model("Company", companySchema);

// User Schema (minimal for reference)
const userSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true },
});
const User = mongoose.models.User || mongoose.model("User", userSchema);

// Default Chart of Accounts
const defaultChartOfAccounts = [
  // Assets (1000-1999)
  {
    code: "1000",
    name: "ASSETS",
    type: "asset",
    detail: "other_asset",
    parent: null,
  },
  {
    code: "1100",
    name: "Current Assets",
    type: "asset",
    detail: "current_asset",
    parent: "1000",
  },
  {
    code: "1110",
    name: "Cash on Hand",
    type: "asset",
    detail: "bank",
    parent: "1100",
  },
  {
    code: "1120",
    name: "Bank Account",
    type: "asset",
    detail: "bank",
    parent: "1100",
  },
  {
    code: "1130",
    name: "Accounts Receivable",
    type: "asset",
    detail: "accounts_receivable",
    parent: "1100",
  },
  {
    code: "1140",
    name: "Inventory",
    type: "asset",
    detail: "current_asset",
    parent: "1100",
  },
  {
    code: "1200",
    name: "Fixed Assets",
    type: "asset",
    detail: "fixed_asset",
    parent: "1000",
  },
  {
    code: "1210",
    name: "Equipment",
    type: "asset",
    detail: "fixed_asset",
    parent: "1200",
  },
  {
    code: "1220",
    name: "Furniture & Fixtures",
    type: "asset",
    detail: "fixed_asset",
    parent: "1200",
  },
  {
    code: "1230",
    name: "Buildings",
    type: "asset",
    detail: "fixed_asset",
    parent: "1200",
  },

  // Liabilities (2000-2999)
  {
    code: "2000",
    name: "LIABILITIES",
    type: "liability",
    detail: "current_liability",
    parent: null,
  },
  {
    code: "2100",
    name: "Current Liabilities",
    type: "liability",
    detail: "current_liability",
    parent: "2000",
  },
  {
    code: "2110",
    name: "Accounts Payable",
    type: "liability",
    detail: "accounts_payable",
    parent: "2100",
  },
  {
    code: "2120",
    name: "Accrued Expenses",
    type: "liability",
    detail: "current_liability",
    parent: "2100",
  },
  {
    code: "2130",
    name: "Payroll Liabilities",
    type: "liability",
    detail: "current_liability",
    parent: "2100",
  },
  {
    code: "2200",
    name: "Long-term Liabilities",
    type: "liability",
    detail: "long_term_liability",
    parent: "2000",
  },
  {
    code: "2210",
    name: "Bank Loans",
    type: "liability",
    detail: "long_term_liability",
    parent: "2200",
  },

  // Equity (3000-3999)
  {
    code: "3000",
    name: "EQUITY",
    type: "equity",
    detail: "equity",
    parent: null,
  },
  {
    code: "3100",
    name: "Owner's Equity",
    type: "equity",
    detail: "owner_equity",
    parent: "3000",
  },
  {
    code: "3200",
    name: "Retained Earnings",
    type: "equity",
    detail: "retained_earnings",
    parent: "3000",
  },

  // Revenue (4000-4999)
  {
    code: "4000",
    name: "REVENUE",
    type: "revenue",
    detail: "sales",
    parent: null,
  },
  {
    code: "4100",
    name: "Sales Revenue",
    type: "revenue",
    detail: "sales",
    parent: "4000",
  },
  {
    code: "4200",
    name: "Service Revenue",
    type: "revenue",
    detail: "service_revenue",
    parent: "4000",
  },
  {
    code: "4300",
    name: "Other Income",
    type: "revenue",
    detail: "other_income",
    parent: "4000",
  },

  // Expenses (5000-5999)
  {
    code: "5000",
    name: "EXPENSES",
    type: "expense",
    detail: "operating_expense",
    parent: null,
  },
  {
    code: "5100",
    name: "Cost of Goods Sold",
    type: "expense",
    detail: "cost_of_goods_sold",
    parent: "5000",
  },
  {
    code: "5200",
    name: "Operating Expenses",
    type: "expense",
    detail: "operating_expense",
    parent: "5000",
  },
  {
    code: "5210",
    name: "Salaries & Wages",
    type: "expense",
    detail: "operating_expense",
    parent: "5200",
  },
  {
    code: "5220",
    name: "Rent Expense",
    type: "expense",
    detail: "operating_expense",
    parent: "5200",
  },
  {
    code: "5230",
    name: "Utilities Expense",
    type: "expense",
    detail: "operating_expense",
    parent: "5200",
  },
  {
    code: "5240",
    name: "Office Supplies",
    type: "expense",
    detail: "operating_expense",
    parent: "5200",
  },
  {
    code: "5250",
    name: "Marketing & Advertising",
    type: "expense",
    detail: "operating_expense",
    parent: "5200",
  },
  {
    code: "5300",
    name: "Other Expenses",
    type: "expense",
    detail: "other_expense",
    parent: "5000",
  },
];

async function connectDB() {
  console.log("🔌 Connecting to MongoDB...");
  await mongoose.connect(MONGODB_URI, {
    serverSelectionTimeoutMS: 10000,
    connectTimeoutMS: 10000,
  });
  console.log("✅ Connected to MongoDB");
}

async function seedChartOfAccounts() {
  try {
    await connectDB();

    // Find first available company and user
    const company = await Company.findOne();
    const user = await User.findOne();

    if (!company) {
      console.log("❌ No company found. Please create a company first.");
      process.exit(1);
    }

    if (!user) {
      console.log("❌ No user found. Please create a user first.");
      process.exit(1);
    }

    console.log(`📢 Using Company: ${company.name} (${company._id})`);
    console.log(`👤 Using User: ${user.name}`);
    console.log(`🏗️ Seeding ${defaultChartOfAccounts.length} accounts...`);

    // Clear existing accounts for this company
    const deleteResult = await Account.deleteMany({ companyId: company._id });
    console.log(`🗑️ Cleared ${deleteResult.deletedCount} existing accounts`);

    let inserted = 0;
    let updated = 0;
    let errors = 0;
    const accountMap = {};

    // First pass: Create accounts without parent references
    console.log("📝 Phase 1: Creating accounts...");
    for (const accountData of defaultChartOfAccounts) {
      try {
        const account = new Account({
          accountName: accountData.name,
          accountCode: accountData.code,
          accountType: accountData.type,
          detailType: accountData.detail,
          openingBalance: 0,
          asOfDate: new Date(),
          parentAccount: null, // Will be set in phase 2
          description: `Default ${accountData.name} account`,
          isActive: true,
          taxReporting: false,
          companyId: company._id,
          createdBy: user._id,
          level: 0,
          fullPath: accountData.name,
        });

        const savedAccount = await account.save();
        accountMap[accountData.code] = savedAccount._id;
        inserted++;

        console.log(`   ✅ ${accountData.code} - ${accountData.name}`);
      } catch (error) {
        errors++;
        console.log(`   ❌ ${accountData.code}: ${error.message}`);
      }
    }

    // Second pass: Update parent references and hierarchy
    console.log("🔗 Phase 2: Setting parent relationships...");
    for (const accountData of defaultChartOfAccounts) {
      if (
        accountData.parent &&
        accountMap[accountData.code] &&
        accountMap[accountData.parent]
      ) {
        try {
          const parent = await Account.findById(accountMap[accountData.parent]);
          if (parent) {
            await Account.findByIdAndUpdate(accountMap[accountData.code], {
              parentAccount: accountMap[accountData.parent],
              level: parent.level + 1,
              fullPath: `${parent.fullPath} > ${accountData.name}`,
            });
            console.log(`   🔗 ${accountData.code} -> ${accountData.parent}`);
            updated++;
          }
        } catch (error) {
          console.log(
            `   ❌ Error linking ${accountData.code}: ${error.message}`
          );
        }
      }
    }

    console.log("\n✅ CHART OF ACCOUNTS SEEDING COMPLETED!");
    console.log(`   📝 Accounts Created: ${inserted}`);
    console.log(`   🔄 Relationships Updated: ${updated}`);
    console.log(`   ❌ Errors: ${errors}`);
    console.log(`   📊 Total: ${defaultChartOfAccounts.length}`);

    // Final count
    const totalInDB = await Account.countDocuments({ companyId: company._id });
    console.log(`   💾 Total in database for company: ${totalInDB}`);
  } catch (error) {
    console.error("💥 SEEDING FAILED:", error);
  } finally {
    await mongoose.disconnect();
    console.log("🔌 Disconnected from MongoDB");
    process.exit(0);
  }
}

seedChartOfAccounts();
