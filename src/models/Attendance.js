import mongoose from "mongoose";

const attendanceSchema = new mongoose.Schema(
  {
    // ==================== EMPLOYEE INFORMATION ====================
    employee: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    removed: {
      type: Boolean,
      default: false,
    },
    department: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Department",
    },
    company: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Company",
    },
    empNo: {
      type: String,
      required: true,
      index: true,
    },
    name: { type: String },
    // ==================== DATE INFORMATION ====================
    date: {
      type: Date,
      required: true,
      index: true,
    },
    month: {
      type: Number,
      required: true,
      min: 1,
      max: 12,
    },
    year: {
      type: Number,
      required: true,
    },
    dayOfWeek: {
      type: String,
      default: "-",
    },

    // ==================== TIME TRACKING ====================
    checkIn: {
      type: String,
      default: "--",
    },
    checkOut: {
      type: String,
      default: "--",
    },
    scheduledIn: {
      type: String,
      default: "09:00",
    },
    scheduledOut: {
      type: String,
      default: "18:00",
    },

    // Break Times
    breakTimes: [
      {
        breakStart: {
          type: String,
          default: null,
        },
        breakEnd: {
          type: String,
          default: null,
        },
        breakDuration: {
          type: Number, // in minutes
          default: 0,
        },
        breakType: {
          type: String,
          enum: ["lunch", "tea", "prayer", "other"],
          default: "other",
        },
      },
    ],

    // ==================== WORK HOURS CALCULATION ====================
    totalHours: {
      type: Number,
      default: 0,
    },
    regularHours: {
      type: Number,
      default: 0,
    },
    overtimeHours: {
      type: Number,
      default: 0,
    },
    lateMinutes: {
      type: Number,
      default: 0,
    },
    earlyLeaveMinutes: {
      type: Number,
      default: 0,
    },
    isManualEditCheckIn: {
      type: Boolean,
      default: false,
    },
    isManualEditCheckOut: {
      type: Boolean,
      default: false,
    },
    //==================== ATTENDANCE STATUS ====================//
    status: {
      type: String,
      enum: [
        "present",
        "absent",
        "late",
        "halfDay",
        "leave",
        "holiday",
        "weekend",
        "weekOff",
        "onDuty",
        "workFromHome",
        "sick",
        "publicHoliday",
        "alternativeWeekOff",
      ],
      required: true,
      default: "absent",
    },

    // ==================== LOCATION TRACKING ====================
    location: {
      checkInLocation: {
        latitude: Number,
        longitude: Number,
        address: String,
        timestamp: Date,
      },
      checkOutLocation: {
        latitude: Number,
        longitude: Number,
        address: String,
        timestamp: Date,
      },
      workFromHome: {
        type: Boolean,
        default: false,
      },
    },
    // ==================== SHIFT INFORMATION ====================
    shift: {
      shiftName: {
        type: String,
        enum: ["morning", "evening", "night", "rotational"],
        default: "morning",
      },
      shiftStartTime: {
        type: String,
        default: "09:00",
      },
      shiftEndTime: {
        type: String,
        default: "18:00",
      },
      isFlexible: {
        type: Boolean,
        default: false,
      },
    },

    // ==================== COMPANY INFORMATION ====================
    company: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Company",
    },

    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// ==================== VIRTUAL FIELDS ====================
attendanceSchema.virtual("totalWorkHours").get(function () {
  const totalBreakMinutes =
    this.breakTimes?.reduce(
      (total, breakTime) => total + (breakTime.breakDuration || 0),
      0
    ) || 0;
  return this.totalHours - totalBreakMinutes / 60;
});

attendanceSchema.virtual("isLate").get(function () {
  return this.lateMinutes > 0;
});

attendanceSchema.virtual("hasEarlyLeave").get(function () {
  return this.earlyLeaveMinutes > 0;
});

// ==================== INDEXES ====================
attendanceSchema.index({ empNo: 1, date: 1 }, { unique: true });
attendanceSchema.index({ employee: 1, month: 1, year: 1 });
attendanceSchema.index({ company: 1, date: 1 });
attendanceSchema.index({ department: 1, date: 1 });
attendanceSchema.index({ status: 1, date: 1 });
attendanceSchema.index({ createdAt: -1 });

// ==================== PRE-SAVE MIDDLEWARE ====================
attendanceSchema.pre("save", function (next) {
  // Set date-related fields
  if (this.isNew || this.isModified("date")) {
    const date = new Date(this.date);
    this.month = date.getMonth() + 1;
    this.year = date.getFullYear();
    this.dayOfWeek = date.toLocaleDateString("en-US", { weekday: "long" });
  }

  // Calculate work hours and overtime
  if (
    this.checkIn &&
    this.checkOut &&
    this.checkIn !== "--" &&
    this.checkOut !== "--"
  ) {
    const checkInTime = new Date(`2000-01-01 ${this.checkIn}`);
    const checkOutTime = new Date(`2000-01-01 ${this.checkOut}`);
    const diffMs = checkOutTime - checkInTime;
    this.totalHours = diffMs / (1000 * 60 * 60);

    // Calculate late minutes
    const scheduledInTime = new Date(`2000-01-01 ${this.scheduledIn}`);
    if (checkInTime > scheduledInTime) {
      this.lateMinutes = (checkInTime - scheduledInTime) / (1000 * 60);
    }

    // Calculate early leave minutes
    const scheduledOutTime = new Date(`2000-01-01 ${this.scheduledOut}`);
    if (checkOutTime < scheduledOutTime) {
      this.earlyLeaveMinutes = (scheduledOutTime - checkOutTime) / (1000 * 60);
    }

    // Calculate overtime
    const standardHours = 8;
    if (this.totalHours > standardHours) {
      this.overtimeHours = this.totalHours - standardHours;
      this.regularHours = standardHours;
    } else {
      this.regularHours = this.totalHours;
      this.overtimeHours = 0;
    }
  }

  next();
});

// ==================== STATIC METHODS ====================
attendanceSchema.statics.getMonthlyAttendance = function (empNo, month, year) {
  return this.find({
    empNo,
    month,
    year,
  })
    .sort({ date: 1 })
    .populate("employee", "name empNo")
    .populate("company", "companyName")
    .populate("department", "title")
    .populate("designation", "title");
};

export default mongoose.models.Attendance ||
  mongoose.model("Attendance", attendanceSchema);
