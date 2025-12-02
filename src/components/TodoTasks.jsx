"use client";
import { useState, useEffect } from "react";
import {
  Card,
  CardBody,
  CardHeader,
  Button,
  Input,
  Textarea,
  Select,
  SelectItem,
  Chip,
  Modal,
  ModalContent,
  ModalHeader,
  ModalBody,
  ModalFooter,
  useDisclosure,
  Checkbox,
  Spinner,
  Tabs,
  Tab,
} from "@heroui/react";
import {
  Plus,
  Search,
  Calendar,
  Clock,
  CheckCircle2,
  Circle,
  AlertCircle,
  Trash2,
  Edit,
  Filter,
  TrendingUp,
} from "lucide-react";
import apiClient from "@/lib/api/apiClient";
import ConfirmModal from "@/components/ui/ConfirmModal";
import SearchableEmployeeSelect from "./ui/SearchableEmployeeSelect";
import { useAuth } from "@/lib/useAuth";

export default function TodoTasks() {
  const [todos, setTodos] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [priorityFilter, setPriorityFilter] = useState("all");
  const [selectedDate, setSelectedDate] = useState(
    new Date().toISOString().split("T")[0]
  );
  const [isConfirmModalOpen, setisConfirmModalOpen] = useState(false);
  const { isOpen, onOpen, onClose } = useDisclosure();
  const [editingTodo, setEditingTodo] = useState(null);
  const [todoToDelete, setTodoToDelete] = useState(null);
  const [selectedUser, setSelectedUser] = useState(null);
  const { permissions } = useAuth();
  const { isAdmin } = permissions;
  console.log(isAdmin, "view search filter");
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    priority: "medium",
    dueDate: new Date().toISOString().split("T")[0],
    tags: [],
  });

  const fetchTodos = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: "1",
        pageSize: "100",
      });
      if (statusFilter !== "all") params.set("status", statusFilter);
      if (priorityFilter !== "all") params.set("priority", priorityFilter);
      if (selectedDate) params.set("date", selectedDate);
      if (searchQuery) params.set("search", searchQuery);
      if (selectedUser?._id) params.set("user", selectedUser._id);
      const response = await apiClient.get(`/todos?${params.toString()}`);
      setTodos(response.data?.todos || []);
    } catch (error) {
      console.error("Failed to fetch todos:", error);
    } finally {
      setLoading(false);
    }
  };

  const fetchStats = async () => {
    try {
      const response = await apiClient.get("/todos/stats");
      setStats(response.data?.stats || null);
    } catch (error) {
      console.error("Failed to fetch stats:", error);
    }
  };

  useEffect(() => {
    fetchTodos();
    fetchStats();
  }, [statusFilter, priorityFilter, selectedDate, searchQuery, selectedUser]);

  // Create or update todo
  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingTodo) {
        await apiClient.put(`/todos/${editingTodo._id}`, formData);
      } else {
        await apiClient.post("/todos", formData);
      }
      fetchTodos();
      fetchStats();
      handleCloseModal();
    } catch (error) {
      console.error("Failed to save todo:", error);
      alert(error.response?.data?.message || "Failed to save todo");
    }
  };

  // Update todo status
  const updateStatus = async (todoId, newStatus) => {
    try {
      await apiClient.patch(`/todos/${todoId}/status`, { status: newStatus });
      fetchTodos();
      fetchStats();
    } catch (error) {
      console.error("Failed to update status:", error);
    }
  };

  // Delete todo
  const handleConfirmDelete = async () => {
    if (!todoToDelete?._id) return;

    try {
      await apiClient.delete(`/todos/${todoToDelete._id}`);
      fetchTodos();
      fetchStats();
    } catch (error) {
      console.error("Failed to delete todo:", error);
      alert(error.response?.data?.message || "Failed to delete todo");
    } finally {
      setisConfirmModalOpen(false);
      setTodoToDelete(null);
    }
  };

  const handleCancelDelete = () => {
    setisConfirmModalOpen(false);
    setTodoToDelete(null);
  };

  // Open modal for ed
  const handleEdit = (todo) => {
    setEditingTodo(todo);
    setFormData({
      title: todo.title,
      description: todo.description || "",
      priority: todo.priority,
      dueDate: new Date(todo.dueDate).toISOString().split("T")[0],
      tags: todo.tags || [],
    });
    onOpen();
  };

  // Close modal and reset form
  const handleCloseModal = () => {
    setEditingTodo(null);
    setFormData({
      title: "",
      description: "",
      priority: "medium",
      dueDate: new Date().toISOString().split("T")[0],
      tags: [],
    });
    onClose();
  };

  // Priority colors
  const getPriorityColor = (priority) => {
    switch (priority) {
      case "high":
        return "danger";
      case "medium":
        return "warning";
      case "low":
        return "success";
      default:
        return "default";
    }
  };

  // Status icons
  const getStatusIcon = (status) => {
    switch (status) {
      case "completed":
        return <CheckCircle2 className="w-5 h-5 text-green-600" />;
      case "in-progress":
        return <Clock className="w-5 h-5 text-blue-600" />;
      default:
        return <Circle className="w-5 h-5 text-gray-400" />;
    }
  };

  return (
    <div className="max-w-7xl mx-auto">
      {/* Header */}
      <div className="mb-6  bg-gradient-to-r from-indigo-600 via-purple-600 to-blue-600 rounded-xl p-4 text-white shadow-2xl overflow-hidden">
        <h1 className="text-3xl font-bold text-white mb-2">My Todos</h1>
        <p className="text-white">Manage your daily tasks efficiently</p>
      </div>

      {/* Stats Cards */}
      {stats && (
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4 mb-6">
          <Card>
            <CardBody className="p-4 cursor-pointer">
              <p className="text-sm text-gray-600 mb-1">Total</p>
              <p className="text-2xl font-bold text-gray-900">{stats.total}</p>
            </CardBody>
          </Card>
          <Card>
            <CardBody className="p-4 cursor-pointer">
              <p className="text-sm text-green-600 mb-1">Completed</p>
              <p className="text-2xl font-bold text-green-600">
                {stats.completed}
              </p>
            </CardBody>
          </Card>
          <Card>
            <CardBody className="p-4 cursor-pointer">
              <p className="text-sm text-blue-600 mb-1">In Progress</p>
              <p className="text-2xl font-bold text-blue-600">
                {stats.inProgress}
              </p>
            </CardBody>
          </Card>
          <Card>
            <CardBody className="p-4 cursor-pointer">
              <p className="text-sm text-gray-600 mb-1">Pending</p>
              <p className="text-2xl font-bold text-gray-600">
                {stats.pending}
              </p>
            </CardBody>
          </Card>
          <Card>
            <CardBody className="p-4 cursor-pointer">
              <p className="text-sm text-purple-600 mb-1">Today</p>
              <p className="text-2xl font-bold text-purple-600">
                {stats.todayTodos}
              </p>
            </CardBody>
          </Card>
          <Card>
            <CardBody className="p-4 cursor-pointer">
              <p className="text-sm text-red-600 mb-1">Overdue</p>
              <p className="text-2xl font-bold text-red-600">{stats.overdue}</p>
            </CardBody>
          </Card>
        </div>
      )}

      {/* Filters and Search */}
      <Card className="mb-6">
        <CardBody>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <Input
              placeholder="Search todos..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              startContent={<Search className="w-4 h-4 text-gray-400" />}
            />
            <Input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              startContent={<Calendar className="w-4 h-4 text-gray-400" />}
            />
            <Select
              selectedKeys={[statusFilter]}
              onSelectionChange={(keys) => setStatusFilter(Array.from(keys)[0])}
              placeholder="Filter by status">
              <SelectItem key="all">All Status</SelectItem>
              <SelectItem key="pending">Pending</SelectItem>
              <SelectItem key="in-progress">In Progress</SelectItem>
              <SelectItem key="completed">Completed</SelectItem>
            </Select>
            <Select
              selectedKeys={[priorityFilter]}
              onSelectionChange={(keys) =>
                setPriorityFilter(Array.from(keys)[0])
              }
              placeholder="Filter by priority">
              <SelectItem key="all">All Priority</SelectItem>
              <SelectItem key="high">High</SelectItem>
              <SelectItem key="medium">Medium</SelectItem>
              <SelectItem key="low">Low</SelectItem>
            </Select>
            {isAdmin && (
              <SearchableEmployeeSelect
                value={selectedUser?._id || ""}
                selectedEmployee={selectedUser}
                onSelectionChange={(empNo, employee) => {
                  setSelectedUser(employee);
                }}
                placeholder="Filter by employee..."
                className="w-full"
              />
            )}
          </div>
        </CardBody>
      </Card>

      {/* Add Todo Button */}
      <div className="mb-4">
        <Button
          color="primary"
          startContent={<Plus className="w-4 h-4" />}
          onPress={onOpen}>
          Add New Todo
        </Button>
      </div>

      {/* Todos List */}
      <Card>
        <CardBody className="p-0">
          {loading ? (
            <div className="flex items-center justify-center p-12">
              <Spinner size="lg" />
            </div>
          ) : todos.length === 0 ? (
            <div className="flex flex-col items-center justify-center p-12 text-gray-500">
              <Circle className="w-12 h-12 mb-4" />
              <p className="text-lg">No todos found</p>
              <p className="text-sm">Create your first todo to get started</p>
            </div>
          ) : (
            <div className="divide-y">
              {todos.map((todo) => (
                <div
                  key={todo._id}
                  className={`p-4 hover:bg-gray-50 transition-colors cursor-pointer ${
                    todo.isOverdue ? "bg-red-50" : ""
                  }`}>
                  <div className="flex items-start gap-3">
                    {/* Status Icon */}
                    <button
                      onClick={() => {
                        const nextStatus =
                          todo.status === "pending"
                            ? "in-progress"
                            : todo.status === "in-progress"
                            ? "completed"
                            : "pending";
                        updateStatus(todo._id, nextStatus);
                      }}
                      className="mt-1 flex-shrink-0 cursor-pointer ">
                      {getStatusIcon(todo.status)}
                    </button>
                    {/* Content */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2 mb-1">
                        <h3
                          className={`font-semibold text-gray-900  pt-1${
                            todo.status === "completed"
                              ? "line-through text-gray-500"
                              : ""
                          }`}>
                          {todo.title}
                          {console.log(todo, "all todo")}
                        </h3>

                        <div className="flex items-center gap-2 flex-shrink-0">
                          <Button
                            isIconOnly
                            size="sm"
                            variant="light"
                            onPress={() => handleEdit(todo)}>
                            <Edit className="w-4 h-4" />
                          </Button>
                          <Button
                            isIconOnly
                            size="sm"
                            variant="light"
                            color="danger"
                            onPress={() => {
                              setTodoToDelete(todo);
                              setisConfirmModalOpen(true);
                            }}>
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>

                      {todo.description && (
                        <p className="text-sm text-gray-600 mb-2">
                          {todo.description}
                        </p>
                      )}
                      <div className="flex items-center justify-between">
                        <div className="flex flex-wrap items-center gap-2">
                          <Chip
                            size="sm"
                            color={getPriorityColor(todo.priority)}
                            variant="flat">
                            {todo.priority}
                          </Chip>
                          <Chip
                            size="sm"
                            variant="flat"
                            startContent={<Calendar className="w-3 h-3" />}>
                            {new Date(todo.dueDate).toLocaleDateString()}
                          </Chip>
                          {todo.isOverdue && (
                            <Chip
                              size="sm"
                              color="danger"
                              variant="flat"
                              startContent={
                                <AlertCircle className="w-3 h-3" />
                              }>
                              Overdue
                            </Chip>
                          )}
                          <Chip
                            size="sm"
                            variant="bordered"
                            className={`mt-1 flex-shrink-0 cursor-pointer  rounded-md text-white font-medium transition-colors ${
                              todo.status === "pending"
                                ? "bg-yellow-500 hover:bg-yellow-600"
                                : todo.status === "in-progress"
                                ? "bg-blue-500 hover:bg-blue-600"
                                : "bg-green-500 hover:bg-green-600"
                            }`}>
                            {todo.status}
                          </Chip>
                        </div>
                        {todo.user.name && (
                          <p className="text-sm text-gray-600 mb-2 border border-gray-200 p-2 rounded-full bg-gray-100">
                            {todo.user?.name}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardBody>
      </Card>

      {/* Add/Edit Todo Modal */}
      <Modal isOpen={isOpen} onClose={handleCloseModal} size="2xl">
        <ModalContent>
          <form onSubmit={handleSubmit}>
            <ModalHeader>
              {editingTodo ? "Edit Todo" : "Add New Todo"}
            </ModalHeader>
            <ModalBody>
              <div className="space-y-4">
                <Input
                  label="Title"
                  placeholder="Enter todo title"
                  value={formData.title}
                  onChange={(e) =>
                    setFormData({ ...formData, title: e.target.value })
                  }
                  isRequired
                  variant="bordered"
                />
                <Textarea
                  label="Description"
                  placeholder="Enter description (optional)"
                  value={formData.description}
                  onChange={(e) =>
                    setFormData({ ...formData, description: e.target.value })
                  }
                  variant="bordered"
                  minRows={3}
                />
                <div className="grid grid-cols-2 gap-4">
                  <Select
                    label="Priority"
                    selectedKeys={[formData.priority]}
                    onSelectionChange={(keys) =>
                      setFormData({
                        ...formData,
                        priority: Array.from(keys)[0],
                      })
                    }
                    variant="bordered">
                    <SelectItem key="low">Low</SelectItem>
                    <SelectItem key="medium">Medium</SelectItem>
                    <SelectItem key="high">High</SelectItem>
                  </Select>
                  <Input
                    type="date"
                    label="Due Date"
                    value={formData.dueDate}
                    onChange={(e) =>
                      setFormData({ ...formData, dueDate: e.target.value })
                    }
                    variant="bordered"
                  />
                </div>
              </div>
            </ModalBody>
            <ModalFooter>
              <Button variant="light" onPress={handleCloseModal}>
                Cancel
              </Button>
              <Button color="primary" type="submit">
                {editingTodo ? "Update" : "Create"}
              </Button>
            </ModalFooter>
          </form>
        </ModalContent>
      </Modal>
      {/* Delete Confirmation Modal */}
      <ConfirmModal
        isOpen={isConfirmModalOpen}
        onConfirm={handleConfirmDelete}
        onOpenChange={setisConfirmModalOpen}
        title="Delete Account"
        message={`Are you sure you want to delete This action cannot be undone.`}
        confirmText="Delete Account"
        cancelText="Cancel"
        isDangerous={true}
      />
    </div>
  );
}
