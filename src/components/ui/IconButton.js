"use client";
import { Button } from "@heroui/react";
import React from "react";

const IconButton = ({ children, ...props }) => {
  return (
    <Button color="primary"  className="!w-12 py-3 outline-none " isIconOnly aria-label="Like" size="sm" {...props} >
      {children}
    </Button>
  );
};

export default IconButton;
