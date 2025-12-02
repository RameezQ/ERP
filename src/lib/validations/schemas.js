import * as Yup from "yup";

export const employeeSchema = Yup.object().shape({
  name: Yup.string().required("Name is required"),
  email: Yup.string().email("Invalid email").required("Email is required"),
  department: Yup.string().required("Department is required"),
  designation: Yup.string().required("Designation is required"),
  phone: Yup.string().required("Phone is required"),
  cnic: Yup.string().required("CNIC is required"),
});

export const departmentSchema = Yup.object().shape({
  name: Yup.string().required("Department name is required"),
  description: Yup.string(),
});

export const companySchema = Yup.object().shape({
  name: Yup.string().required("Company name is required"),
  address: Yup.string().required("Address is required"),
});
