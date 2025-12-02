import {
  Dropdown,
  DropdownItem,
  DropdownMenu,
  DropdownTrigger,
  Progress,
} from "@heroui/react";
import {
  Award,
  Users,
  ClipboardCheck,
  CalendarCheck,
  Trophy,
  Briefcase,
  User,
  Building,
  BadgeDollarSign,
  Pencil,
  AlignRight,
  EllipsisVertical,
} from "lucide-react";
import PrimaryButton from "../../ui/PrimaryButton";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { SecButton } from "../../ui";
import Button from "../../ui/Button";

const EmployeeCard = ({ a }) => {
  const router = useRouter();
  const handleClick = () => {
    if (a?._id) {
      router.push(`/hr/employees/employeeDetails/${a._id}`);
    } else {
      console.warn("Employee a or ID is missing");
    }
  };
  const handleEdit = () => {
    if (a?._id) {
      router.push(`/hr/employees/${a._id}`);
    } else {
      console.warn("Employee a or ID is missing");
    }
  };
  console.log(a);
  return (
    <div className="bg-white shadow-md rounded-xl p-4 mt-10 max-w-6xl w-full">
      <div className="flex justify-between mb-4 gap-3">
        <h2 className="text-lg font-bold">
          {a.designation?.title || "Designation"}
        </h2>
        <div className="flex gap-2 items-center">
          <Dropdown>
            <DropdownTrigger>
              <Button variant="light" className="cursor-pointer">
                <EllipsisVertical />
              </Button>
            </DropdownTrigger>
            <DropdownMenu aria-label="Actions menu" variant="faded">
              {/* Month Selection */}
              <DropdownItem key="month-select" isReadOnly>
                <select className="text-sm border rounded px-2 py-1 w-full">
                  <option>May</option>
                  <option>June</option>
                  <option>July</option>
                </select>
              </DropdownItem>

              {/* Employee Status */}
              <DropdownItem key="status-select" isReadOnly>
                <select
                  className="text-sm border rounded px-2 py-1 w-full"
                  defaultValue={a.status || "active"}
                  onChange={(e) =>
                    console.log("Status changed to:", e.target.value)
                  }>
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                  <option value="terminated">Terminated</option>
                </select>
              </DropdownItem>

              {/* Edit */}
              <DropdownItem key="edit-btn" isReadOnly>
                <SecButton
                  size="sm"
                  onClick={handleEdit}
                  title="Edit"
                  className="w-full">
                  Edit
                </SecButton>
              </DropdownItem>

              {/* Details */}
              <DropdownItem key="details-btn" isReadOnly>
                <SecButton size="sm" onClick={handleClick} className="w-full">
                  Details
                </SecButton>
              </DropdownItem>

              {/* Delete Employee */}
              <DropdownItem
                key="delete-employee"
                className="text-danger"
                color="danger"
                isReadOnly>
                <PrimaryButton
                  size="sm"
                  className="w-full bg-red-500 hover:bg-red-600 text-white"
                  onClick={() => {
                    if (
                      confirm(`Are you sure you want to delete ${a.firstName}?`)
                    ) {
                      console.log("Deleting employee:", a._id);
                      // TODO: Add API call here
                    }
                  }}>
                  Delete Employee
                </PrimaryButton>
              </DropdownItem>
            </DropdownMenu>
          </Dropdown>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row gap-4">
        <div className="text-center w-full sm:w-[25%]">
          <img
            src={a.avatar?.url}
            alt={a.firstName}
            width={180}
            height={180}
            className=" m-2 rounded-lg object-cover mx-auto"
          />
          <p className="text-base font-bold mt-2">{a.firstName}</p>
        </div>

        <div className="w-full sm:w-[75%] space-y-4">
          {/* Top Stats */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-sm text-gray-700">
            <div>
              <p className="font-medium flex items-center gap-1">
                <Users size={16} /> Employees
              </p>
              <p className="text-xl font-bold">{a.employees}</p>
            </div>
            <div>
              <p className="font-medium flex items-center gap-1">
                <ClipboardCheck size={16} /> Tasks Completed
              </p>
              <p className="text-xl font-bold">
                {a.tasksCompleted} / {a.tasksAssign}
              </p>
            </div>
            <div>
              <p className="font-medium flex items-center gap-1">
                <CalendarCheck size={16} /> Attendance
              </p>
              <p className="text-xl font-bold">{a.attendance}</p>
            </div>
            <div>
              <p className="font-medium flex items-center gap-1">
                <Trophy size={16} /> Score
              </p>
              <p className="text-xl font-bold">
                {a.obtailScore}/{a.totalScore}
              </p>
            </div>
          </div>

          {/* Performance Progress Bar */}
          <div>
            <div className="flex justify-between mb-2 mt-2 items-center">
              <p className="text-lg font-bold flex items-center gap-1">
                <Briefcase size={20} /> Performance
              </p>
              <p className="text-lg font-bold text-gray-700">
                {a.performance}%
              </p>
            </div>
            <Progress
              isStriped
              aria-label="Loading..."
              className="w-full"
              color="primary"
              value={a.performance || "30"}
            />
          </div>

          {/* Bottom Stats */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-4 text-sm text-gray-700">
            <div>
              <p className="font-medium flex items-center gap-1">
                <Award size={16} /> Achievements
              </p>
              <p className="text-xl font-bold">{a.achievements}</p>
            </div>
            <div>
              <p className="font-medium flex items-center gap-1">
                <CalendarCheck size={16} /> Tenure
              </p>
              <p className="text-xl font-bold">{a.duration} Years</p>
            </div>
            <div>
              <p className="font-medium flex items-center gap-1">
                <User size={16} /> Employee ID
              </p>
              <p className="text-xl font-bold">{a.employeeId}</p>
            </div>
            <div>
              <p className="font-medium flex items-center gap-1">
                <Building size={16} /> Department
              </p>
              <p className="text-xl font-bold">{a.department?.title}</p>
            </div>
            <div>
              <p className="font-medium flex items-center gap-1">
                <BadgeDollarSign size={16} /> Dues
              </p>
              <p className="text-xl font-bold">{a.dues}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default EmployeeCard;
