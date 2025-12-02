"use client";
import { ListLayout } from "@/components/layouts";
import React, { useState, useEffect } from "react";
import { Button, Input, Select, SelectItem, Checkbox } from "@heroui/react";
import { Plus, X, Users, UserPlus, Bell } from "lucide-react";
import { SecButton } from "@/components/ui";
import { team } from "@/utils/metaData";
import { Formik, Field } from "formik";
import * as Yup from "yup";

// Validation schema for the form
const teamValidationSchema = Yup.object().shape({
  teamName: Yup.string().required("Team name is required"),
  selectedCompany: Yup.string().required("Company is required"),
  selectedDepartment: Yup.string().required("Department is required"),
});

const Page = () => {
  const [selectedTeamLeads, setSelectedTeamLeads] = useState([]);
  const [selectedTeamMembers, setSelectedTeamMembers] = useState([]);

  const [selectedLead, setSelectedLead] = useState(new Set());
  const [selectedMember, setSelectedMember] = useState(new Set());
  const [notifyLead, setNotifyLead] = useState(false);
  const [notifyMember, setNotifyMember] = useState(false);

  const [leadNotifyTypes, setLeadNotifyTypes] = useState(new Set());
  const [memberNotifyTypes, setMemberNotifyTypes] = useState(new Set());

  const [companies, setCompanies] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [employees, setEmployees] = useState([]);

  const notifyTypes = [
    { key: "email", label: "Email" },
    { key: "sms", label: "SMS" },
    { key: "push", label: "Push Notification" },
  ];

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [companiesRes, departmentsRes, employeesRes] = await Promise.all([
          fetch("/api/setup/companies"),
          fetch("/api/setup/departments"),
          fetch("/api/employees"),
        ]);

        const companiesData = await companiesRes.json();
        const departmentsData = await departmentsRes.json();
        const employeesData = await employeesRes.json();

        setCompanies(companiesData?.companies || companiesData || []);
        setDepartments(departmentsData?.departments || departmentsData || []);
        setEmployees(employeesData?.employees || employeesData || []);
      } catch (err) {
        console.error("❌ Error fetching form data:", err);
        setCompanies([]);
        setDepartments([]);
        setEmployees([]);
      }
    };

    fetchData();
  }, []);

  const handleSaveLead = () => {
    const leadId = Array.from(selectedLead)[0];
    if (leadId) {
      setSelectedTeamLeads((prev) => [
        ...prev,
        {
          userId: leadId,
          notifications: notifyLead ? Array.from(leadNotifyTypes) : [],
        },
      ]);
      setSelectedLead(new Set());
      setNotifyLead(false);
      setLeadNotifyTypes(new Set());
    }
  };

  const handleSaveMember = () => {
    const memberId = Array.from(selectedMember)[0];
    if (memberId) {
      setSelectedTeamMembers((prev) => [
        ...prev,
        {
          userId: memberId,
          notifications: notifyMember ? Array.from(memberNotifyTypes) : [],
        },
      ]);
      setSelectedMember(new Set());
      setNotifyMember(false);
      setMemberNotifyTypes(new Set());
    }
  };

  const getEmployeeName = (id) => {
    const employee = employees.find((emp) => emp._id === id);
    return employee ? (
      <>
        <strong> Name: </strong> {employee.firstName} &nbsp;{" "}
        <strong>Email:</strong> {employee.email}
      </>
    ) : (
      "Unknown"
    );
  };

  const resetForm = () => {
    // This function will be handled by Formik's resetForm method
    setSelectedTeamLeads([]);
    setSelectedTeamMembers([]);
    setSelectedLead(new Set());
    setSelectedMember(new Set());
    setNotifyLead(false);
    setNotifyMember(false);
    setLeadNotifyTypes(new Set());
    setMemberNotifyTypes(new Set());
  };

  const initialValues = {
    teamName: "",
    selectedCompany: new Set(),
    selectedDepartment: new Set(),
  };

  const handleFinalSave = async (values, { resetForm: formikReset }) => {
    const payload = {
      teamName: values.teamName,
      companyId: Array.from(values.selectedCompany)[0],
      departmentId: Array.from(values.selectedDepartment)[0],
      leads: selectedTeamLeads,
      members: selectedTeamMembers,
    };

    const res = await fetch("/api/setup/team", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    if (res.ok) {
      alert("Team saved successfully!");
      formikReset();
      setSelectedTeamLeads([]);
      setSelectedTeamMembers([]);
    } else {
      alert("Failed to save team.");
    }
  };

  return (
    <ListLayout showBack={true} showHome={true} metaData={team} isForm={true}>
      <div className="flex justify-center min-h-screen bg-gray-50 p-8 font-sans">
        <div className="w-full max-w-4xl space-y-10">
          <Formik
            initialValues={initialValues}
            validationSchema={teamValidationSchema}
            onSubmit={handleFinalSave}
          >
            {({
              handleSubmit,
              values,
              handleChange,
              setFieldValue,
              errors,
              touched,
              resetForm: formikResetForm,
            }) => (
              <form
                onSubmit={handleSubmit}
                className="bg-white rounded-3xl shadow-2xl p-8 space-y-8 border border-gray-100"
              >
                {/* Team Info Section */}
                <div className="space-y-6">
                  <h2 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
                    <Users className="text-gray-400" /> Team Information
                  </h2>
                  <div className="grid md:grid-cols-3 gap-6">
                    <Input
                      label="Team Name"
                      placeholder="Marketing Mavens"
                      name="teamName"
                      value={values.teamName}
                      onChange={handleChange}
                      isInvalid={touched.teamName && !!errors.teamName}
                      errorMessage={touched.teamName && errors.teamName}
                      className="w-full"
                    />
                    <Select
                      label="Company"
                      placeholder="Select company"
                      selectedKeys={values.selectedCompany}
                      onSelectionChange={(keys) =>
                        setFieldValue("selectedCompany", keys)
                      }
                      isInvalid={
                        touched.selectedCompany && !!errors.selectedCompany
                      }
                      errorMessage={
                        touched.selectedCompany && errors.selectedCompany
                      }
                    >
                      {companies.map((company) => (
                        <SelectItem key={company._id}>
                          {company.companyName}
                        </SelectItem>
                      ))}
                    </Select>
                    <Select
                      label="Department"
                      placeholder="Select department"
                      selectedKeys={values.selectedDepartment}
                      onSelectionChange={(keys) =>
                        setFieldValue("selectedDepartment", keys)
                      }
                      isInvalid={
                        touched.selectedDepartment &&
                        !!errors.selectedDepartment
                      }
                      errorMessage={
                        touched.selectedDepartment && errors.selectedDepartment
                      }
                    >
                      {departments.map((dep) => (
                        <SelectItem key={dep._id}>{dep.title}</SelectItem>
                      ))}
                    </Select>
                  </div>
                </div>

                {/* Team Leads Section */}
                <hr className="border-gray-200" />
                <div className="space-y-6">
                  <h2 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
                    <UserPlus className="text-gray-400" /> Team Leads
                  </h2>
                  <div className="flex flex-wrap items-center gap-4">
                    <div className="flex-1 min-w-[150px]">
                      <Select
                        size="sm"
                        label="Add Lead"
                        placeholder="Choose a lead"
                        selectedKeys={selectedLead}
                        onSelectionChange={setSelectedLead}
                      >
                        {employees
                          .filter(
                            (emp) =>
                              !selectedTeamLeads.some(
                                (l) => l.userId === emp._id
                              ) &&
                              !selectedTeamMembers.some(
                                (m) => m.userId === emp._id
                              )
                          )
                          .map((emp) => (
                            <SelectItem key={emp._id} value={emp._id}>
                              {emp.firstName}
                            </SelectItem>
                          ))}
                      </Select>
                    </div>
                    <div className="flex items-center gap-2">
                      <Checkbox
                        isSelected={notifyLead}
                        onValueChange={setNotifyLead}
                        className="self-center"
                      >
                        Notify
                      </Checkbox>
                      {notifyLead && (
                        <div className="flex-1 min-w-[150px]">
                          <Select
                            size="sm"
                            label="Notification Types"
                            selectionMode="multiple"
                            placeholder="Select types"
                            selectedKeys={leadNotifyTypes}
                            onSelectionChange={setLeadNotifyTypes}
                          >
                            {notifyTypes.map((t) => (
                              <SelectItem key={t.key}>{t.label}</SelectItem>
                            ))}
                          </Select>
                        </div>
                      )}
                      <SecButton
                        size="sm"
                        onPress={handleSaveLead}
                        disabled={selectedLead.size === 0}
                      >
                        <Plus size={16} /> Add
                      </SecButton>
                    </div>
                  </div>

                  {selectedTeamLeads.length > 0 && (
                    <div className="flex flex-wrap gap-2 mt-4">
                      {selectedTeamLeads.map((lead) => (
                        <div
                          key={lead.userId}
                          className="relative flex flex-col items-center gap-2 bg-gray-100 rounded-lg p-4 text-sm text-gray-700"
                        >
                          <button
                            onClick={() =>
                              setSelectedTeamLeads((prev) =>
                                prev.filter((l) => l.userId !== lead.userId)
                              )
                            }
                            className="absolute top-1 right-1 text-gray-400 hover:text-red-500 transition-colors p-1 rounded-full"
                          >
                            <X size={14} />
                          </button>
                          <span>{getEmployeeName(lead.userId)}</span>
                          {lead.notifications.length > 0 && (
                            <span className="text-blue-500 flex items-center gap-1">
                              <Bell size={12} />
                              <span className="capitalize">
                                {lead.notifications.join(", ")}
                              </span>
                            </span>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Team Members Section */}
                <hr className="border-gray-200" />
                <div className="space-y-6">
                  <h2 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
                    <UserPlus className="text-gray-400" /> Team Members
                  </h2>
                  <div className="flex flex-wrap items-center gap-4">
                    <div className="flex-1 min-w-[150px]">
                      <Select
                        size="sm"
                        label="Add Member"
                        placeholder="Choose a member"
                        selectedKeys={selectedMember}
                        onSelectionChange={setSelectedMember}
                      >
                        {employees
                          .filter(
                            (emp) =>
                              !selectedTeamMembers.some(
                                (m) => m.userId === emp._id
                              ) &&
                              !selectedTeamLeads.some(
                                (l) => l.userId === emp._id
                              )
                          )
                          .map((emp) => (
                            <SelectItem key={emp._id} value={emp._id}>
                              {emp.firstName}
                            </SelectItem>
                          ))}
                      </Select>
                    </div>
                    <div className="flex items-center gap-2">
                      <Checkbox
                        isSelected={notifyMember}
                        onValueChange={setNotifyMember}
                        className="self-center"
                      >
                        Notify
                      </Checkbox>
                      {notifyMember && (
                        <div className="flex-1 min-w-[150px]">
                          <Select
                            size="sm"
                            label="Notification Types"
                            selectionMode="multiple"
                            placeholder="Select types"
                            selectedKeys={memberNotifyTypes}
                            onSelectionChange={setMemberNotifyTypes}
                          >
                            {notifyTypes.map((t) => (
                              <SelectItem key={t.key}>{t.label}</SelectItem>
                            ))}
                          </Select>
                        </div>
                      )}
                      <SecButton
                        size="sm"
                        onPress={handleSaveMember}
                        disabled={selectedMember.size === 0}
                      >
                        <Plus size={16} /> Add
                      </SecButton>
                    </div>
                  </div>

                  {selectedTeamMembers.length > 0 && (
                    <div className="flex flex-wrap gap-2 mt-4">
                      {selectedTeamMembers.map((member) => (
                        <div
                          key={member.userId}
                          className="flex items-center gap-2 bg-gray-100 rounded-full px-4 py-2 text-sm text-gray-700"
                        >
                          <span>{getEmployeeName(member.userId)}</span>
                          {member.notifications.length > 0 && (
                            <span className="text-blue-500 flex items-center gap-1">
                              <Bell size={12} />
                              <span className="capitalize">
                                {member.notifications.join(", ")}
                              </span>
                            </span>
                          )}
                          <button
                            onClick={() =>
                              setSelectedTeamMembers((prev) =>
                                prev.filter((m) => m.userId !== member.userId)
                              )
                            }
                            className="text-gray-400 hover:text-red-500 transition-colors"
                          >
                            <X size={14} />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <footer className="flex justify-end gap-4 mt-8">
                  <Button
                    onPress={() => formikResetForm()}
                    className="bg-gray-200 text-gray-800 hover:bg-gray-300"
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    className="bg-blue-600 text-white hover:bg-blue-700"
                  >
                    Save Team
                  </Button>
                </footer>
              </form>
            )}
          </Formik>
        </div>
      </div>
    </ListLayout>
  );
};
export default Page;
