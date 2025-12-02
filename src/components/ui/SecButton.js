"use client";
import { Button } from "@heroui/react";
import React from "react";

const SecButton = ({ children, ...props }) => {
  return (
    <Button color="primary" variant="ghost" {...props}>
      {children}
    </Button>
  );
};

export default SecButton;
