// src/components/ui/Input.jsx
'use client';

import { forwardRef } from 'react';
import { Input as HeroInput } from '@heroui/react';
import { cn } from '../../lib/utils.js';

const Input = forwardRef(({ 
  className,
  error,
  label,
  description,
  startContent,
  endContent,
  isInvalid,
  errorMessage,
  ...props 
}, ref) => {
  return (
    <HeroInput
      ref={ref}
      label={label}
      description={description}
      isInvalid={isInvalid || !!error}
      errorMessage={errorMessage || error}
      startContent={startContent}
      endContent={endContent}
      classNames={{
        base: cn('max-w-full', className),
        mainWrapper: 'h-full',
        input: [
          'bg-transparent',
          'text-black/90 dark:text-white/90',
          'placeholder:text-default-700/50 dark:placeholder:text-white/60',
        ],
        innerWrapper: 'bg-transparent',
        inputWrapper: [
          'shadow-sm',
          'bg-default-200/50',
          'dark:bg-default/60',
          'backdrop-blur-xl',
          'backdrop-saturate-200',
          'hover:bg-default-200/70',
          'dark:hover:bg-default/70',
          'group-data-[focused=true]:bg-default-200/50',
          'dark:group-data-[focused=true]:bg-default/60',
          '!cursor-text',
        ],
      }}
      {...props}
    />
  );
});

Input.displayName = 'Input';

export { Input };
