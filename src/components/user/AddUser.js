"use client";

import { useState, useEffect } from "react";
import { useFormik } from "formik";
import * as Yup from "yup";
import {
  Input,
  Select,
  SelectItem,
  Button,
  Card,
  CardHeader,
  CardBody,
  CardFooter,
  Chip,
  Pagination,
} from "@heroui/react";
import {
  UserPlus,
  Mail,
  Lock,
  Shield,
  Eye,
  EyeOff,
  Check,
  Copy,
  Search,
  TvMinimal,
  ChevronRight,
  ChevronLeft,
} from "lucide-react";
import { ListLayout } from "../layouts";
import { userMetaData } from "@/utils/metaData";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { SkeletonCard } from "../ui/Loading";
import InputField from "../reports/InputFiled";

const AddUserPage = ({ id }) => {
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [employees, setEmployees] = useState([]);
  const [loadingEmployees, setLoadingEmployees] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [totalPages, setTotalPages] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const isEdit = Boolean(id);
  const router = useRouter();

  const formik = useFormik({
    initialValues: {
      email: "",
      password: "",
      role: "employee",
    },
    validationSchema: Yup.object({
      email: Yup.string().email("Invalid email").required("Email is required"),
      password: isEdit
        ? Yup.string().min(8, "Minimum 8 characters")
        : Yup.string().min(8, "Minimum 8 characters"),

      role: Yup.string().required("Role is required"),
    }),
    onSubmit: async (values, { resetForm }) => {
      setLoading(true);
      try {
        const payload = {
          email: values.email,
          password: values.password,
          role: values.role,
          isUser: true, // Mark as user when creating login credentials
        };

        const res = await fetch(isEdit ? `/api/users/${id}` : "/api/users", {
          method: isEdit ? "PUT" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });

        const data = await res.json();
        // Handle success
        if (res.ok) {
          toast.success(
            data.message ||
              `User ${isEdit ? "updated" : "created"} successfully`
          );
          resetForm();
          fetchEmployees();
          router.push("/admin/user");
        } else {
          // Handle all error cases (400, 409, 500, etc.)
          toast.error(data.error || data.message || "Something went wrong");
        }
      } catch (err) {
        console.error("Error saving user:", err);
        toast.error("Network error. Please try again.");
      } finally {
        setLoading(false);
      }
    },
  });

  const fetchEmployees = async () => {
    try {
      setLoadingEmployees(true);

      const url = `/api/employees?search=${encodeURIComponent(
        searchQuery
      )}&page=${currentPage}&pageSize=10`;
      const res = await fetch(url);
      const data = await res.json();
      if (res.ok && data.success) {
        setEmployees(data.employees || []);
        setTotalPages(data.pagination?.pages || 1);
      } else {
        toast.error(data.error || "Failed to fetch employees");
      }
    } catch (err) {
      console.error("Error fetching employees:", err);
      toast.error("Failed to load employee list");
    } finally {
      setLoadingEmployees(false);
    }
  };

  useEffect(() => {
    fetchEmployees();
  }, [searchQuery, currentPage]);

  useEffect(() => {
    if (isEdit) {
      setLoading(true);
      fetch(`/api/users/${id}`)
        .then((res) => res.json())
        .then((data) => {
          console.log("Fetched user data:", data);
          if (data) {
            formik.setValues({
              email: data.email || "",
              password: "",
              role: data.role || "employee",
            });
          }
        })
        .catch(() => toast.error("Failed to fetch user"))
        .finally(() => setLoading(false));
    }
  }, [id]);

  return (
    <ListLayout
      metaData={userMetaData}
      isForm={true}
      isEdit={isEdit}
      showBack={true}
      showHome={true}
    >
      <div className=" flex w-full gap-6">
        <Card className="w-full max-w-full shadow-2xl border-0">
          <CardHeader className="text-center flex  justify-center  pb-8">
            <div className="flex flex-col items-center space-y-3">
              <div className="p-3 bg-primary-100 rounded-full">
                <UserPlus className="w-8 h-8 text-primary-600" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-gray-900">
                  Employees List
                </h1>
                <p className="text-gray-500 mt-1">Set up system access</p>
              </div>
            </div>
          </CardHeader>
          <CardBody>
            <div className="relative mb-2 mx-6">
              <InputField
                size="sm"
                placeholder="Search employees..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                startContent={<Search className="w-4 h-4 text-gray-400" />}
                className="min-w-[280px]"
              />
            </div>
            {loadingEmployees ? (
              <div>
                <SkeletonCard className="h-96" />
              </div>
            ) : employees.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                No employees found
              </div>
            ) : (
              <div className="px-6 pb-6">
                <div className="space-y-2">
                  <h1 className="text-xl font-semibold text-gray-900">
                    Employees List
                  </h1>
                  <div className="space-y-3 max-h-[400px] overflow-y-auto pr-2">
                    {employees.map((employee) => (
                      <div
                        key={employee._id}
                        onClick={() => {
                          if (employee.email) {
                            formik.setValues({
                              email: employee.email,
                              password: "",
                              role: "employee",
                            });
                            toast.info("Email Added Successfully");
                          } else {
                            toast.error("No Email Found");
                          }
                        }}
                        className="p-4 border border-gray-200 rounded-lg hover:border-primary-300 hover:shadow-lg hover:bg-gray-50 transition-all cursor-pointer"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <h3 className="font-semibold text-gray-900">
                              {employee.firstName || "N/A"}
                            </h3>
                            <h3 className="inline-block bg-blue-50 text-blue-700 text-xs font-medium px-2.5 py-1 rounded-full border border-blue-200">
                              {employee.designation?.title || "N/A"}
                            </h3>
                          </div>

                          {employee.isEmployeeToUser && (
                            <Chip
                              size="sm"
                              color="success"
                              variant="flat"
                              startContent={<Check className="w-3 h-3" />}
                            >
                              User Added
                            </Chip>
                          )}
                        </div>
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2 text-sm text-gray-600">
                            <Mail className="w-3.5 h-3.5" />
                            <span>{employee.email || "No email"}</span>
                            <Button
                              isIconOnly
                              size="sm"
                              variant="light"
                              onPress={() => {
                                if (employee.email) {
                                  navigator.clipboard.writeText(employee.email);
                                  toast.success("Email copied to clipboard!");
                                } else {
                                  toast.error("No email to copy");
                                }
                              }}
                            >
                              <Copy className="w-3 h-3" />
                            </Button>
                          </div>
                          <div className="flex items-center gap-2 text-sm text-gray-600">
                            <TvMinimal className="w-3.5 h-3.5" />
                            <span>
                              {employee.department?.title || "No Department"}
                            </span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="flex items-center justify-between gap-4 pt-4">
                  <div className="flex items-center gap-2">
                    <Button
                      size="sm"
                      variant="flat"
                      isIconOnly
                      onPress={() =>
                        setCurrentPage(Math.max(1, currentPage - 1))
                      }
                      isDisabled={currentPage === 1 || loading}
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </Button>

                    <span className="text-sm text-gray-600 px-2">
                      Page {currentPage} of {totalPages}
                    </span>

                    <Button
                      size="sm"
                      variant="flat"
                      isIconOnly
                      onPress={() =>
                        setCurrentPage(Math.min(totalPages, currentPage + 1))
                      }
                      isDisabled={currentPage === totalPages || loading}
                    >
                      <ChevronRight className="w-4 h-4" />
                    </Button>
                  </div>

                  {totalPages > 1 && (
                    <Pagination
                      size="sm"
                      total={totalPages}
                      page={currentPage}
                      onChange={setCurrentPage}
                      showControls={false}
                      className="hidden sm:flex"
                      isDisabled={loading}
                    />
                  )}
                </div>
              </div>
            )}
          </CardBody>
        </Card>
        <Card className="w-full max-w-lg shadow-2xl border-0">
          <CardHeader className="text-center flex  justify-center  pb-8">
            <div className="flex flex-col items-center space-y-3">
              <div className="p-3 bg-primary-100 rounded-full">
                <UserPlus className="w-8 h-8 text-primary-600" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-gray-900">
                  {isEdit ? "Edit User" : "Create User"}
                </h1>
                <p className="text-gray-500 mt-1">
                  {isEdit ? "Update login credentials" : "Set up system access"}
                </p>
              </div>
            </div>
          </CardHeader>

          <form onSubmit={formik.handleSubmit}>
            <CardBody className="space-y-8 px-8">
              <div className="space-y-2">
                <Input
                  label="Email Address"
                  type="email"
                  placeholder="user@company.com"
                  variant="bordered"
                  radius="lg"
                  size="lg"
                  startContent={
                    <Mail className="w-4 h-4 text-gray-400 flex-shrink-0" />
                  }
                  classNames={{
                    label: "text-sm font-medium text-gray-700 pb-1",
                    input: "text-base pl-3",
                    inputWrapper:
                      "h-14 border-gray-300 hover:border-gray-400 focus-within:!border-primary-500",
                    innerWrapper: "gap-3",
                  }}
                  {...formik.getFieldProps("email")}
                  isInvalid={formik.touched.email && !!formik.errors.email}
                  errorMessage={formik.touched.email && formik.errors.email}
                  description="Enter user's login email address"
                />
              </div>

              <div className="space-y-2">
                <Input
                  label="Password"
                  type={showPassword ? "text" : "password"}
                  placeholder={
                    isEdit ? "Password (Optional)" : "Create secure password"
                  }
                  variant="bordered"
                  radius="lg"
                  size="lg"
                  startContent={
                    <Lock className="w-4 h-4 text-gray-400 flex-shrink-0" />
                  }
                  endContent={
                    <button
                      className="focus:outline-none"
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      aria-label={
                        showPassword ? "Hide password" : "Show password"
                      }
                    >
                      {showPassword ? (
                        <EyeOff className="w-4 h-4 text-gray-400 hover:text-gray-600" />
                      ) : (
                        <Eye className="w-4 h-4 text-gray-400 hover:text-gray-600" />
                      )}
                    </button>
                  }
                  classNames={{
                    label: "text-sm font-medium text-gray-700 pb-1",
                    input: "text-base pl-3 pr-10",
                    inputWrapper:
                      "h-14 border-gray-300 hover:border-gray-400 focus-within:!border-primary-500",
                    innerWrapper: "gap-3",
                  }}
                  {...formik.getFieldProps("password")}
                  isInvalid={
                    formik.touched.password && !!formik.errors.password
                  }
                  errorMessage={
                    formik.touched.password && formik.errors.password
                  }
                />
              </div>

              {/* <div className="space-y-2">
                <Select
                  label="User Role"
                  placeholder="Choose user role"
                  variant="bordered"
                  radius="lg"
                  size="lg"
                  startContent={
                    <Shield className="w-4 h-4 text-gray-400 flex-shrink-0" />
                  }
                  classNames={{
                    label: "text-sm font-medium text-gray-700 pb-1",
                    trigger:
                      "h-14 border-gray-300 hover:border-gray-400 data-[open=true]:border-primary-500",
                    value: "text-base pl-3",
                    innerWrapper: "gap-3",
                  }}
                  selectedKeys={formik.values.role ? [formik.values.role] : []}
                  onSelectionChange={(keys) => {
                    formik.setFieldValue("role", Array.from(keys)[0] || "");
                  }}
                  isInvalid={formik.touched.role && !!formik.errors.role}
                  errorMessage={formik.touched.role && formik.errors.role}
                >
                  <SelectItem key="employee">Employee</SelectItem>
                  <SelectItem key="hr">HR Manager</SelectItem>
                  <SelectItem key="admin">Administrator</SelectItem>
                </Select>
              </div> */}
            </CardBody>

            <CardFooter className="flex flex-col space-y-3 px-8 pt-6">
              <Button
                type="submit"
                color="primary"
                size="lg"
                className="w-full font-semibold"
                isLoading={loading}
                disabled={loading}
              >
                {isEdit ? "Update User" : "Create User"}
              </Button>

              <Button
                type="button"
                variant="light"
                size="lg"
                className="w-full"
                onPress={() => router.push("/admin/user")}
                disabled={loading}
              >
                Cancel
              </Button>
            </CardFooter>
          </form>
        </Card>
      </div>
    </ListLayout>
  );
};

export default function AddUser({ id }) {
  return <AddUserPage id={id} />;
}
