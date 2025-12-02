import { Button } from "@heroui/react";
import React from "react";

const PrimaryButton = ({ children, onPress, ...props }) => {
  return (
    <Button color="primary" variant="shadow" onPress={onPress} {...props}>
      {children}
    </Button>
  );
};

export default PrimaryButton;
