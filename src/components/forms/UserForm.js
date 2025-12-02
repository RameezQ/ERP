import { Input } from "@heroui/react";
import React, { useState } from "react";
import Button from "../ui/Button";
import apiClient from "@/lib/api/apiClient";
import axios from "axios";
import { toast } from "sonner";
import { PrimaryButton } from "../ui";
const UserForm = () => {
  // const [name, setName] = useState();
  // const [email, setEmail] = useState();
  const [loading, setLoading] = useState();
  const [error, setError] = useState();
  const [formData, setFormData] = useState({
    name: "",
    email: "",
  });
  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });
  };
  const handleSubmit = async () => {
    setLoading(true);
    try {
      await new Promise((resolve) => setTimeout(resolve, 1000)); // wait 1s
      let response = { data:{ ...formData, id: Date.now(), status: 200 }};

      console.log("Fake API response:", response.data);

      if (response.data.status === 200) {
        toast.success("submitted");
      } else {
        console.log("object");

        throw new Error("Server returned error");
      }
    } catch (error) {
      console.log("Error:", error);
      toast.error("error occurred");
    } finally {
      setLoading(false);
      setFormData({ name: "", email: "" });
    }
  };

  return (
    <div>
      <Input
        label="Name"
        name="name"
        value={formData.name}
        onChange={handleChange}
      />
      <Input
        label="Email"
        name="email"
        value={formData.email}
        onChange={handleChange}
      />
      <PrimaryButton onClick={handleSubmit} isLoading={loading}>
        Submit
      </PrimaryButton>
      {/* <Button onClick={() => handleSubmit()}>Submit2</Button> */}
      {/* <Button onClick={handleSubmit("test")}>Submit4</Button> */}
    </div>
    // <form>
    //   <Input label="Name" />
    //     <Input label="Email" />
    //     <Button onclick={handelSubmit}>Submit</Button>
    // </form>
  );
};
export default UserForm;
