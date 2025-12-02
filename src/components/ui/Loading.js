// src/components/ui/Loading.jsx
"use client";

import { motion } from "framer-motion";
import { cn } from "../../lib/utils.js";

const LoadingSpinner = ({ size = "default", className }) => {
  const sizeClasses = {
    sm: "h-4 w-4",
    default: "h-8 w-8",
    lg: "h-12 w-12",
    xl: "h-16 w-16",
  };

  return (
    <motion.div
      className={cn(
        "animate-spin rounded-full border-2 border-gray-300 border-t-blue-600",
        sizeClasses[size],
        className
      )}
      animate={{ rotate: 360 }}
      transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
    />
  );
};

const LoadingDots = ({ className }) => {
  return (
    <div className={cn("flex space-x-1", className)}>
      {[0, 1, 2].map((index) => (
        <motion.div
          key={index}
          className="h-2 w-2 bg-blue-600 rounded-full"
          animate={{
            scale: [1, 1.2, 1],
            opacity: [0.7, 1, 0.7],
          }}
          transition={{
            duration: 1,
            repeat: Infinity,
            delay: index * 0.2,
          }}
        />
      ))}
    </div>
  );
};

const LoadingPulse = ({ className }) => {
  return (
    <motion.div
      className={cn("h-8 w-8 bg-blue-600 rounded-full", className)}
      animate={{
        scale: [1, 1.2, 1],
        opacity: [0.7, 1, 0.7],
      }}
      transition={{
        duration: 1.5,
        repeat: Infinity,
      }}
    />
  );
};

const LoadingWave = ({ className }) => {
  return (
    <div className={cn("flex items-center space-x-1", className)}>
      {[0, 1, 2, 3, 4].map((index) => (
        <motion.div
          key={index}
          className="w-1 bg-blue-600 rounded-full"
          animate={{
            height: ["10px", "20px", "10px"],
          }}
          transition={{
            duration: 1,
            repeat: Infinity,
            delay: index * 0.1,
          }}
        />
      ))}
    </div>
  );
};

const LoadingScreen = ({
  type = "spinner",
  size = "default",
  text = "Loading...",
  className,
  fullScreen = false,
}) => {
  const LoadingComponent = {
    spinner: LoadingSpinner,
    dots: LoadingDots,
    pulse: LoadingPulse,
    wave: LoadingWave,
  }[type];

  const containerClasses = fullScreen
    ? "fixed inset-0 bg-white/80 backdrop-blur-sm z-50 flex items-center justify-center"
    : "flex items-center justify-center p-8";

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className={cn(containerClasses, className)}
    >
      <div className="flex flex-col items-center space-y-4 flex-1 w-full">
        <LoadingComponent size={size} />
        {text && (
          <motion.p
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="text-sm text-gray-600 font-medium"
          >
            {text}
          </motion.p>
        )}
      </div>
    </motion.div>
  );
};

const SkeletonLine = ({ className, width = "full" }) => {
  const widthClasses = {
    full: "w-full",
    "3/4": "w-3/4",
    "1/2": "w-1/1",
    "1/4": "w-1/4",
  };

  return (
    <motion.div
      className={cn(
        "h-4 bg-gray-200 rounded animate-pulse",
        widthClasses[width],
        className
      )}
      animate={{
        opacity: [0.5, 1, 0.5],
      }}
      transition={{
        duration: 1.5,
        repeat: Infinity,
      }}
    />
  );
};

const SkeletonCard = ({ className }) => {
  return (
    <div className={cn("p-4  border border-gray-200 rounded-lg max-w-7xl w-full ", className)}>
      <div className="space-y-3">
        <div className="flex items-center space-x-3">
          <motion.div
            className="h-10 w-10 bg-gray-200 rounded-full"
            animate={{ opacity: [0.5, 1, 0.5] }}
            transition={{ duration: 1.5, repeat: Infinity }}
          />
          <div className="space-y-2 flex-1">
            <SkeletonLine width="3/4" />
            <SkeletonLine width="1/2" />
          </div>
        </div>
        <div className="space-y-2">
          <SkeletonLine />
          <SkeletonLine width="3/4" />
          <SkeletonLine width="1/2" />
        </div>
      </div>
    </div>
  );
};
const loader = ({ className }) => {
  return (
    <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-blue-500 mx-auto"></div>
  );
};

const SkeletonTable = ({ rows = 5, cols = 4, className }) => {
  return (
    <div className={cn("space-y-3 w-full", className)}>
      {/* Header */}
      <div
        className="grid gap-4 w-full"
        style={{ gridTemplateColumns: `repeat(${cols}, 1fr)` }}
      >
        {Array(cols)
          .fill(0)
          .map((_, index) => (
            <SkeletonLine key={`header-${index}`} width="full" className="h-6" />
          ))}
      </div>

      {/* Rows */}
      {Array(rows)
        .fill(0)
        .map((_, rowIndex) => (
          <div
            key={`row-${rowIndex}`}
            className="grid gap-4 w-full"
            style={{ gridTemplateColumns: `repeat(${cols}, 1fr)` }}
          >
            {Array(cols)
              .fill(0)
              .map((_, colIndex) => (
                <SkeletonLine
                  key={`cell-${rowIndex}-${colIndex}`}
                  width={colIndex === 0 ? "full" : "full"}
                />
              ))}
          </div>
        ))}
    </div>
  );
};

export {
  LoadingSpinner,
  LoadingDots,
  LoadingPulse,
  LoadingWave,
  LoadingScreen,
  SkeletonLine,
  SkeletonCard,
  SkeletonTable,
  loader,
};

// Default export for backward compatibility
export default LoadingSpinner;
