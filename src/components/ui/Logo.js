// src/components/ui/Logo.jsx
"use client";

import { motion } from "framer-motion";
import { cn } from "../../lib/utils.js";

const GMSLogo = ({
  size = "default",
  variant = "full",
  className,
  animated = true,
}) => {
  const sizeClasses = {
    sm: "h-8 w-8",
    default: "h-12 w-12",
    lg: "h-16 w-16",
    xl: "h-24 w-24",
  };

  const textSizeClasses = {
    sm: "text-lg",
    default: "text-2xl",
    lg: "text-3xl",
    xl: "text-4xl",
  };

  const logoAnimation = {
    initial: { scale: 0, rotate: -180 },
    animate: {
      scale: 1,
      rotate: 0,
      transition: {
        type: "spring",
        stiffness: 260,
        damping: 20,
      },
    },
  };

  const textAnimation = {
    initial: { opacity: 0, x: -20 },
    animate: {
      opacity: 1,
      x: 0,
      transition: {
        delay: 0.2,
        duration: 0.5,
      },
    },
  };

  const LogoIcon = ({ className }) => (
    <motion.div
      className={cn(
        "relative rounded-xl bg-gradient-to-br from-blue-600 to-purple-600 flex items-center justify-center shadow-lg",
        sizeClasses[size],
        className
      )}
      {...(animated ? logoAnimation : {})}
    >
      {/* Main GMS Text */}
      <span className="text-white font-bold text-xs sm:text-sm md:text-base">
        GMS
      </span>

      {/* Decorative elements */}
      <div className="absolute -top-1 -right-1 h-3 w-3 bg-yellow-400 rounded-full opacity-80" />
      <div className="absolute -bottom-1 -left-1 h-2 w-2 bg-green-400 rounded-full opacity-60" />
    </motion.div>
  );

  if (variant === "icon") {
    return <LogoIcon className={className} />;
  }

  return (
    <div className={cn("flex items-center space-x-3", className)}>
      <LogoIcon />
      {variant === "full" && (
        <motion.div
          className="flex flex-col"
          {...(animated ? textAnimation : {})}
        >
          <span
            className={cn(
              "font-bold text-gray-900 leading-tight",
              textSizeClasses[size]
            )}
          >
            GMS
          </span>
          <span className="text-xs text-gray-600 -mt-1">
            Group Management System
          </span>
        </motion.div>
      )}
    </div>
  );
};

const LoadingLogo = ({ size = "default", className }) => {
  const sizeClasses = {
    sm: "h-8 w-8",
    default: "h-12 w-12",
    lg: "h-16 w-16",
    xl: "h-24 w-24",
  };

  return (
    <motion.div
      className={cn(
        "relative rounded-xl bg-gradient-to-br from-blue-600 to-purple-600 flex items-center justify-center shadow-lg",
        sizeClasses[size],
        className
      )}
      animate={{
        rotate: [0, 360],
        scale: [1, 1.1, 1],
      }}
      transition={{
        rotate: {
          duration: 2,
          repeat: Infinity,
          ease: "linear",
        },
        scale: {
          duration: 1,
          repeat: Infinity,
          ease: "easeInOut",
        },
      }}
    >
      <span className="text-white font-bold text-xs sm:text-sm md:text-base">
        GMS
      </span>

      {/* Animated dots */}
      {[0, 1, 2].map((index) => (
        <motion.div
          key={index}
          className="absolute h-1 w-1 bg-white rounded-full"
          style={{
            top: "20%",
            right: "20%",
            transformOrigin: "4px 16px",
          }}
          animate={{
            rotate: [0, 360],
            opacity: [0.3, 1, 0.3],
          }}
          transition={{
            duration: 1.5,
            repeat: Infinity,
            delay: index * 0.2,
          }}
        />
      ))}
    </motion.div>
  );
};

export { GMSLogo, LoadingLogo };
