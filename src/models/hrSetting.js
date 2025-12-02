import mongoose from "mongoose";

const hrSettingSchema = new mongoose.Schema(
  {
    // ==================== COMPANY REFERENCE ====================
    company: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Company",
      required: true,
      index: true,
    },

    // ==================== WORKING HOURS CONFIGURATION ====================
    workingHours: {
      // Standard work schedule
      standardWorkDay: {
        startTime: {
          type: String,
          required: true,
          default: "09:00",
          match: /^([01]?[0-9]|2[0-3]):[0-5][0-9]$/, // HH:MM format validation
        },
        checkInStart: {
          type: String,
          required: true,
          default: "09:00",
          match: /^([01]?[0-9]|2[0-3]):[0-5][0-9]$/, // HH:MM format validation
        },
        endTime: {
          type: String,
          required: true,
          default: "18:00",
          match: /^([01]?[0-9]|2[0-3]):[0-5][0-9]$/,
        },
        totalHours: {
          type: Number,
          default: 8,
          min: 1,
          max: 24,
        },
        breakTime: {
          type: Number, // in minutes
          default: 60,
          min: 0,
        },
      },

      // Flexible hours
      flexibleHours: {
        enabled: {
          type: Boolean,
          default: false,
        },
        coreHours: {
          startTime: {
            type: String,
            default: "10:00",
          },
          endTime: {
            type: String,
            default: "16:00",
          },
        },
        earliestStartTime: {
          type: String,
          default: "07:00",
        },
        latestEndTime: {
          type: String,
          default: "20:00",
        },
      },

      // Weekly schedule
      weeklySchedule: {
        monday: {
          isWorkingDay: { type: Boolean, default: true },
          startTime: { type: String, default: "09:00" },
          endTime: { type: String, default: "18:00" },
        },
        tuesday: {
          isWorkingDay: { type: Boolean, default: true },
          startTime: { type: String, default: "09:00" },
          endTime: { type: String, default: "18:00" },
        },
        wednesday: {
          isWorkingDay: { type: Boolean, default: true },
          startTime: { type: String, default: "09:00" },
          endTime: { type: String, default: "18:00" },
        },
        thursday: {
          isWorkingDay: { type: Boolean, default: true },
          startTime: { type: String, default: "09:00" },
          endTime: { type: String, default: "18:00" },
        },
        friday: {
          isWorkingDay: { type: Boolean, default: true },
          startTime: { type: String, default: "09:00" },
          endTime: { type: String, default: "18:00" },
        },
        saturday: {
          isWorkingDay: { type: Boolean, default: false },
          startTime: { type: String, default: "09:00" },
          endTime: { type: String, default: "14:00" },
        },
        sunday: {
          isWorkingDay: { type: Boolean, default: false },
          startTime: { type: String, default: "09:00" },
          endTime: { type: String, default: "14:00" },
        },
      },
    },

    // ==================== ATTENDANCE POLICIES ====================
    attendancePolicy: {
      // Grace period for late arrival
      graceTime: {
        enabled: {
          type: Boolean,
          default: true,
        },
        minutes: {
          type: Number,
          default: 15,
          min: 0,
          max: 60,
        },
      },

      // Late arrival penalties
      lateArrival: {
        afterGracePeriod: {
          type: String,
          enum: ["warning", "halfDay", "absent", "deduction"],
          default: "warning",
        },
        deductionType: {
          type: String,
          enum: ["perMinute", "halfDay", "fullDay"],
          default: "perMinute",
        },
        deductionPerMinute: {
          type: Number,
          default: 0,
          min: 0,
        },
        daysLateForDeduction: {
          type: Number,
          default: 0,
          min: 0,
        },
      },

      // Early departure
      earlyDeparture: {
        allowedMinutes: {
          type: Number,
          default: 10,
          min: 0,
        },
        penaltyAfterAllowed: {
          type: String,
          enum: ["warning", "halfDay", "deduction"],
          default: "warning",
        },
      },

      // Minimum working hours
      minimumWorkingHours: {
        type: Number,
        default: 7.5,
        min: 1,
        max: 24,
      },

      // Auto checkout
      autoCheckout: {
        enabled: {
          type: Boolean,
          default: false,
        },
        time: {
          type: String,
          default: "20:00",
        },
      },
    },

    // ==================== OVERTIME CONFIGURATION ====================
    overtimePolicy: {
      enabled: {
        type: Boolean,
        default: true,
      },
      calculation: {
        type: String,
        enum: ["afterStandardHours", "afterMinimumHours", "dailyBasis"],
        default: "afterStandardHours",
      },
      rates: {
        normalRate: {
          type: Number,
          default: 1.0,
        },
        overtimeRate: {
          type: Number,
          default: 1.5,
        },
        holidayRate: {
          type: Number,
          default: 2.0,
        },
      },
      maximumOvertimePerDay: {
        type: Number,
        default: 4, // hours
        min: 0,
      },
    },

    // ==================== BREAK TIME CONFIGURATION ====================
    breakPolicy: {
      lunchBreak: {
        startTime: {
          type: String,
          default: "13:00",
        },
        endTime: {
          type: String,
          default: "14:00",
        },
        duration: {
          type: Number,
          default: 60, // minutes
        },
        mandatory: {
          type: Boolean,
          default: true,
        },
      },
      teaBreaks: [
        {
          name: {
            type: String,
            default: "Morning Tea",
          },
          startTime: {
            type: String,
            default: "10:30",
          },
          endTime: {
            type: String,
            default: "10:45",
          },
          duration: {
            type: Number,
            default: 15,
          },
        },
        {
          name: {
            type: String,
            default: "Evening Tea",
          },
          startTime: {
            type: String,
            default: "16:00",
          },
          endTime: {
            type: String,
            default: "16:15",
          },
          duration: {
            type: Number,
            default: 15,
          },
        },
      ],
    },

    // ==================== SHIFT CONFIGURATION ====================
    shifts: [
      {
        shiftName: {
          type: String,
          required: true,
        },
        shiftType: {
          type: String,
          enum: ["morning", "evening", "night", "rotational"],
          default: "morning",
        },
        startTime: {
          type: String,
          required: true,
        },
        endTime: {
          type: String,
          required: true,
        },
        bufferTime: {
          type: Number,
          default: 30, // minutes
        },
        isDefault: {
          type: Boolean,
          default: false,
        },
        workingDays: [
          {
            type: String,
            enum: [
              "monday",
              "tuesday",
              "wednesday",
              "thursday",
              "friday",
              "saturday",
              "sunday",
            ],
          },
        ],
      },
    ],

    // ==================== HOLIDAY CONFIGURATION ====================
    holidayPolicy: {
      weekends: [
        {
          type: String,
          enum: [
            "monday",
            "tuesday",
            "wednesday",
            "thursday",
            "friday",
            "saturday",
            "sunday",
          ],
        },
      ],
     
      // Alternative week off settings
      isAlternativeWeekOff: {
        type: Boolean,
        default: false,
      },
      alternativeWeekOffDate: {
        type: Date,
        default: null,
      },
      publicHolidays: [
        {
          name: {
            type: String,
            required: true,
          },
          date: {
            type: Date,
            required: true,
          },
          isRecurring: {
            type: Boolean,
            default: false,
          },
          type: {
            type: String,
            enum: ["national", "religious", "company"],
            default: "national",
          },
        },
      ],
    },

    // ==================== Advance / ADVANCE POLICY ====================
    advancePolicy: {
      enabled: { type: Boolean, default: true },
      startDay: { type: Number, min: 1, max: 31, default: 1 },
      endDay: { type: Number, min: 1, max: 31, default: 31 },
      capType: { type: String, enum: ["fixed", "percent"], default: "percent" },
      capValue: { type: Number, min: 0, default: 0 },
      maxAmount: { type: Number, min: 0, default: 0 },
      minMonthsBetweenAdvances: { type: Number, min: 0, default: 2 },
    },

    // ==================== LOCATION & GEOFENCING ====================
    locationPolicy: {
      geofencing: {
        enabled: {
          type: Boolean,
          default: false,
        },
        allowedLocations: [
          {
            name: {
              type: String,
              required: true,
            },
            latitude: {
              type: Number,
              required: true,
            },
            longitude: {
              type: Number,
              required: true,
            },
            radius: {
              type: Number,
              default: 100, // meters
            },
          },
        ],
      },
      workFromHome: {
        enabled: {
          type: Boolean,
          default: false,
        },
        requiresApproval: {
          type: Boolean,
          default: true,
        },
      },
    },

    // ==================== EMAIL SERVICE SETTINGS ====================
    emailServices: [
      {
        serviceName: {
          type: String,
          required: true,
          trim: true,
        },
        serviceType: {
          type: String,
          enum: [
            "smtp",
            "gmail",
            "outlook",
            "aws-ses",
            "sendgrid",
            "mailgun",
            "custom",
          ],
          default: "smtp",
        },
        isActive: {
          type: Boolean,
          default: true,
        },
        isDefault: {
          type: Boolean,
          default: false,
        },
        isVerified: {
          type: Boolean,
          default: false,
        },
        emailConfig: {
          fromName: { type: String, required: true },
          fromEmail: { type: String, required: true },
          replyTo: { type: String },
          templates: {
            header: { type: String, default: "" },
            footer: { type: String, default: "" },
            signature: { type: String, default: "" },
          },
          rateLimit: {
            perMinute: { type: Number, default: 60 },
            perHour: { type: Number, default: 1000 },
            perDay: { type: Number, default: 10000 },
          },
        },
        connectionSettings: {
          smtp: {
            host: { type: String },
            port: { type: Number, default: 587 },
            secure: { type: Boolean, default: false },
            requireTLS: { type: Boolean, default: true },
          },
          auth: {
            user: { type: String },
            password: { type: String, select: false }, // Encrypted
          },
          awsSes: {
            region: { type: String },
            accessKeyId: { type: String, select: false }, // Encrypted
            secretAccessKey: { type: String, select: false }, // Encrypted
            sourceArn: { type: String },
          },
          sendGrid: {
            apiKey: { type: String, select: false }, // Encrypted
          },
          mailgun: {
            apiKey: { type: String, select: false }, // Encrypted
            domain: { type: String },
            host: { type: String, default: "api.mailgun.net" },
          },
        },
        stats: {
          totalEmailsSent: { type: Number, default: 0 },
          totalEmailsFailed: { type: Number, default: 0 },
          thisMonthSent: { type: Number, default: 0 },
          lastUsed: { type: Date },
        },
        lastConnectionTest: {
          success: { type: Boolean, default: false },
          testedAt: { type: Date },
          error: { type: String },
        },
      },
    ],

    // ==================== NOTIFICATION SETTINGS ====================
    notifications: {
      lateArrivalAlert: {
        enabled: {
          type: Boolean,
          default: true,
        },
        recipients: [
          {
            type: String, // email addresses
          },
        ],
        emailServiceId: {
          type: String, // Reference to email service in emailServices array
        },
      },
      absenteeAlert: {
        enabled: {
          type: Boolean,
          default: true,
        },
        recipients: [
          {
            type: String,
          },
        ],
        emailServiceId: {
          type: String,
        },
      },
      overtimeAlert: {
        enabled: {
          type: Boolean,
          default: true,
        },
        thresholdHours: {
          type: Number,
          default: 2,
        },
        emailServiceId: {
          type: String,
        },
      },
      leaveRequest: {
        enabled: {
          type: Boolean,
          default: true,
        },
        recipients: [
          {
            type: String,
          },
        ],
        emailServiceId: {
          type: String,
        },
      },
      employeeCreated: {
        enabled: {
          type: Boolean,
          default: true,
        },
        recipients: [
          {
            type: String,
          },
        ],
        emailServiceId: {
          type: String,
        },
      },
    },

    // ==================== SYSTEM SETTINGS ====================
    systemSettings: {
      timezone: {
        type: String,
        default: "Asia/Karachi",
      },
      dateFormat: {
        type: String,
        enum: ["DD/MM/YYYY", "MM/DD/YYYY", "YYYY-MM-DD"],
        default: "DD/MM/YYYY",
      },
      timeFormat: {
        type: String,
        enum: ["12", "24"],
        default: "24",
      },
      weekStartsOn: {
        type: String,
        enum: ["monday", "sunday"],
        default: "monday",
      },
    },

    // ==================== AUDIT FIELDS ====================
    isActive: {
      type: Boolean,
      default: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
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
hrSettingSchema.virtual("totalWorkingHoursPerWeek").get(function () {
  let totalHours = 0;
  const schedule = this.workingHours.weeklySchedule;

  Object.keys(schedule).forEach((day) => {
    if (schedule[day].isWorkingDay) {
      const start = new Date(`2000-01-01 ${schedule[day].startTime}`);
      const end = new Date(`2000-01-01 ${schedule[day].endTime}`);
      const hours = (end - start) / (1000 * 60 * 60);
      totalHours += hours;
    }
  });

  return totalHours;
});

hrSettingSchema.virtual("workingDaysPerWeek").get(function () {
  const schedule = this.workingHours.weeklySchedule;
  return Object.keys(schedule).filter(
    (day) => schedule[day].isWorkingDay
  ).length;
});

// ==================== INDEXES ====================
hrSettingSchema.index({ company: 1 }, { unique: true });
hrSettingSchema.index({ createdAt: -1 });
hrSettingSchema.index({ isActive: 1 });

// ==================== PRE-SAVE MIDDLEWARE ====================
hrSettingSchema.pre("save", function (next) {
  // Validate time formats
  const timeRegex = /^([01]?[0-9]|2[0-3]):[0-5][0-9]$/;

  // Validate standard work day times
  if (!timeRegex.test(this.workingHours.standardWorkDay.startTime)) {
    return next(new Error("Invalid start time format. Use HH:MM format."));
  }

  if (!timeRegex.test(this.workingHours.standardWorkDay.endTime)) {
    return next(new Error("Invalid end time format. Use HH:MM format."));
  }

  // Ensure only one default shift exists
  const defaultShifts = this.shifts.filter((shift) => shift.isDefault);
  if (defaultShifts.length > 1) {
    return next(new Error("Only one shift can be set as default."));
  }

  // Set default shift if none exists
  if (this.shifts.length > 0 && defaultShifts.length === 0) {
    this.shifts[0].isDefault = true;
  }

  next();
});

// ==================== STATIC METHODS ====================
hrSettingSchema.statics.getCompanySettings = function (companyId) {
  return this.findOne({ company: companyId, isActive: true })
    .populate("company", "companyName")
    .populate("createdBy", "name email")
    .populate("updatedBy", "name email");
};

hrSettingSchema.statics.getWorkingHours = function (companyId, dayOfWeek) {
  return this.findOne({ company: companyId, isActive: true }).then(
    (settings) => {
      if (!settings) return null;

      const day = dayOfWeek.toLowerCase();
      return settings.workingHours.weeklySchedule[day];
    }
  );
};

hrSettingSchema.statics.createDefaultSettings = function (
  companyId,
  createdById
) {
  return this.create({
    company: companyId,
    createdBy: createdById,
    shifts: [
      {
        shiftName: "Regular Day Shift",
        shiftType: "morning",
        startTime: "09:00",
        endTime: "18:00",
        isDefault: true,
        workingDays: ["monday", "tuesday", "wednesday", "thursday", "friday"],
      },
    ],
    holidayPolicy: {
      weekends: ["saturday", "sunday"],
      isAlternateWeekend: false,
      isAlternativeWeekOff: false,
      alternativeWeekOffDate: null,
    },
  });
};

hrSettingSchema.statics.getEmployeeShift = function (
  companyId,
  employeeShiftType
) {
  return this.findOne({ company: companyId, isActive: true }).then(
    (settings) => {
      if (!settings) return null;

      return settings.shifts.find(
        (shift) => shift.shiftType === employeeShiftType
      );
    }
  );
};

hrSettingSchema.statics.getEmployeeWorkingHours = function (
  companyId,
  employeeShiftType,
  dayOfWeek
) {
  return this.findOne({ company: companyId, isActive: true }).then(
    (settings) => {
      if (!settings) return null;

      // First try to find employee's specific shift
      const employeeShift = settings.shifts.find(
        (shift) =>
          shift.shiftType === employeeShiftType &&
          shift.workingDays.includes(dayOfWeek.toLowerCase())
      );

      if (employeeShift) {
        return {
          startTime: employeeShift.startTime,
          endTime: employeeShift.endTime,
          isWorkingDay: true,
          shiftType: employeeShift.shiftType,
          bufferTime: employeeShift.bufferTime || 30,
        };
      }

      // Fallback to standard schedule
      const day = dayOfWeek.toLowerCase();
      const standardSchedule = settings.workingHours.weeklySchedule[day];

      return standardSchedule
        ? {
            startTime: standardSchedule.startTime,
            endTime: standardSchedule.endTime,
            isWorkingDay: standardSchedule.isWorkingDay,
            shiftType: "morning",
            bufferTime: 30,
          }
        : null;
    }
  );
};

// ==================== INSTANCE METHODS ====================
hrSettingSchema.methods.isWorkingDay = function (dayOfWeek) {
  const day = dayOfWeek.toLowerCase();
  return this.workingHours.weeklySchedule[day]?.isWorkingDay || false;
};

hrSettingSchema.methods.getShiftForTime = function (time) {
  return this.shifts.find((shift) => {
    const shiftStart = new Date(`2000-01-01 ${shift.startTime}`);
    const shiftEnd = new Date(`2000-01-01 ${shift.endTime}`);
    const checkTime = new Date(`2000-01-01 ${time}`);

    return checkTime >= shiftStart && checkTime <= shiftEnd;
  });
};

hrSettingSchema.methods.getShiftByType = function (shiftType) {
  return this.shifts.find((shift) => shift.shiftType === shiftType);
};

hrSettingSchema.methods.getShiftsForEmployee = function (employeeShiftType) {
  return this.shifts.filter((shift) => shift.shiftType === employeeShiftType);
};

hrSettingSchema.methods.getEmployeeShiftForDay = function (
  employeeShiftType,
  dayOfWeek
) {
  const day = dayOfWeek.toLowerCase();
  return this.shifts.find(
    (shift) =>
      shift.shiftType === employeeShiftType && shift.workingDays.includes(day)
  );
};

hrSettingSchema.methods.calculateWorkingHoursForEmployee = function (
  checkIn,
  checkOut,
  employeeShiftType
) {
  if (!checkIn || !checkOut) return 0;

  const start = new Date(`2000-01-01 ${checkIn}`);
  const end = new Date(`2000-01-01 ${checkOut}`);
  let hours = (end - start) / (1000 * 60 * 60);

  // Handle overnight shifts (e.g., night shifts)
  if (hours < 0) {
    hours += 24; // Add 24 hours for overnight shifts
  }

  // Get employee's specific shift to determine break time
  const employeeShift = this.getShiftByType(employeeShiftType);
  let breakHours = this.workingHours.standardWorkDay.breakTime / 60; // default break time

  // You could customize break time per shift type if needed
  if (employeeShift) {
    // For now, use standard break time, but this could be customized per shift
    // breakHours = employeeShift.breakTime ? employeeShift.breakTime / 60 : breakHours;
  }

  return Math.max(0, hours - breakHours);
};

hrSettingSchema.methods.calculateWorkingHours = function (checkIn, checkOut) {
  if (!checkIn || !checkOut) return 0;

  const start = new Date(`2000-01-01 ${checkIn}`);
  const end = new Date(`2000-01-01 ${checkOut}`);
  const hours = (end - start) / (1000 * 60 * 60);

  // Subtract break time
  const breakHours = this.workingHours.standardWorkDay.breakTime / 60;
  return Math.max(0, hours - breakHours);
};

export default mongoose.models.HrSetting ||
  mongoose.model("HrSetting", hrSettingSchema);
