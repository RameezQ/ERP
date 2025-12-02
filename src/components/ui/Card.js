// src/components/ui/Card.jsx
"use client";

import { forwardRef } from "react";
import { motion } from "framer-motion";
import { cn } from "../../lib/utils.js";

const Card = forwardRef(
  (
    {
      className,
      children,
      hoverable = false,
      clickable = false,
      onClick,
      animate = false,
      ...props
    },
    ref
  ) => {
    const baseClasses = "rounded-lg border border-gray-200 bg-white shadow-sm";
    const hoverClasses = hoverable
      ? "hover:shadow-md transition-shadow duration-200"
      : "";
    const clickableClasses = clickable
      ? "cursor-pointer hover:shadow-md transition-all duration-200 active:scale-95"
      : "";

    const cardClasses = cn(
      baseClasses,
      hoverClasses,
      clickableClasses,
      className
    );

    if (animate) {
      return (
        <motion.div
          ref={ref}
          className={cardClasses}
          onClick={onClick}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          whileHover={hoverable ? { y: -2 } : undefined}
          whileTap={clickable ? { scale: 0.98 } : undefined}
          {...props}
        >
          {children}
        </motion.div>
      );
    }

    return (
      <div ref={ref} className={cardClasses} onClick={onClick} {...props}>
        {children}
      </div>
    );
  }
);

const CardHeader = forwardRef(({ className, children, ...props }, ref) => (
  <div
    ref={ref}
    className={cn("flex flex-col space-y-1.5 p-6", className)}
    {...props}
  >
    {children}
  </div>
));

const CardTitle = forwardRef(({ className, children, ...props }, ref) => (
  <h3
    ref={ref}
    className={cn(
      "text-2xl font-semibold leading-none tracking-tight",
      className
    )}
    {...props}
  >
    {children}
  </h3>
));

const CardDescription = forwardRef(({ className, children, ...props }, ref) => (
  <p ref={ref} className={cn("text-sm text-gray-600", className)} {...props}>
    {children}
  </p>
));

const CardContent = forwardRef(({ className, children, ...props }, ref) => (
  <div ref={ref} className={cn("p-6 pt-0", className)} {...props}>
    {children}
  </div>
));

const CardFooter = forwardRef(({ className, children, ...props }, ref) => (
  <div
    ref={ref}
    className={cn("flex items-center p-6 pt-0", className)}
    {...props}
  >
    {children}
  </div>
));

Card.displayName = "Card";
CardHeader.displayName = "CardHeader";
CardTitle.displayName = "CardTitle";
CardDescription.displayName = "CardDescription";
CardContent.displayName = "CardContent";
CardFooter.displayName = "CardFooter";

export {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
};

export default Card;
