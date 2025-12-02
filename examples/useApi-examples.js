// examples/useApi-examples.js
// This file shows different ways to use the generic useApi hook

import { useApi, useUsers, useCompanies } from "@/hooks/useApi";
import { useState } from "react";

// Example 1: Simple GET request with auto-fetch
function UsersList() {
  const { data: users, loading, error, refetch } = useUsers();

  if (loading) return <div>Loading users...</div>;
  if (error) return <div>Error: {error}</div>;

  return (
    <div>
      <button onClick={refetch}>Refresh Users</button>
      {users.map((user) => (
        <div key={user._id}>{user.name}</div>
      ))}
    </div>
  );
}

// Example 2: Manual fetch (no auto-fetch)
function ManualFetchExample() {
  const { data, loading, fetch } = useApi("/api/users", { autoFetch: false });

  return (
    <div>
      <button onClick={() => fetch()}>Load Users</button>
      {loading && <div>Loading...</div>}
      {data && <div>Loaded {data.length} users</div>}
    </div>
  );
}

// Example 3: POST request
function CreateUser() {
  const { post, loading } = useApi("/api/users");
  const [userData, setUserData] = useState({ name: "", email: "" });

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const newUser = await post(userData);
      console.log("User created:", newUser);
      setUserData({ name: "", email: "" });
    } catch (error) {
      console.error("Failed to create user:", error);
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      <input
        value={userData.name}
        onChange={(e) => setUserData({ ...userData, name: e.target.value })}
        placeholder="Name"
      />
      <input
        value={userData.email}
        onChange={(e) => setUserData({ ...userData, email: e.target.value })}
        placeholder="Email"
      />
      <button type="submit" disabled={loading}>
        {loading ? "Creating..." : "Create User"}
      </button>
    </form>
  );
}

// Example 4: Dynamic endpoint based on state
function UserDetails() {
  const [selectedUserId, setSelectedUserId] = useState(null);

  const { data: userDetails, loading } = useApi(
    selectedUserId ? `/api/users/${selectedUserId}` : null,
    {
      autoFetch: !!selectedUserId,
      dependencies: [selectedUserId],
    }
  );

  return (
    <div>
      <select onChange={(e) => setSelectedUserId(e.target.value)}>
        <option value="">Select a user</option>
        <option value="123">User 123</option>
        <option value="456">User 456</option>
      </select>

      {loading && <div>Loading user details...</div>}
      {userDetails && <div>User: {userDetails.name}</div>}
    </div>
  );
}

// Example 5: PUT/UPDATE request
function UpdateUser({ userId }) {
  const { data: user, put, loading } = useApi(`/api/users/${userId}`);
  const [formData, setFormData] = useState({});

  const handleUpdate = async () => {
    try {
      const updatedUser = await put(formData);
      console.log("User updated:", updatedUser);
    } catch (error) {
      console.error("Failed to update user:", error);
    }
  };

  return (
    <div>
      {user && (
        <div>
          <h3>Update {user.name}</h3>
          <input
            value={formData.name || user.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            placeholder="Name"
          />
          <button onClick={handleUpdate} disabled={loading}>
            {loading ? "Updating..." : "Update User"}
          </button>
        </div>
      )}
    </div>
  );
}

// Example 6: DELETE request
function DeleteUser({ userId }) {
  const { delete: deleteUser, loading } = useApi(`/api/users/${userId}`);

  const handleDelete = async () => {
    if (confirm("Are you sure?")) {
      try {
        await deleteUser();
        console.log("User deleted");
      } catch (error) {
        console.error("Failed to delete user:", error);
      }
    }
  };

  return (
    <button onClick={handleDelete} disabled={loading}>
      {loading ? "Deleting..." : "Delete User"}
    </button>
  );
}

// Example 7: With filters/query parameters
function FilteredUsers() {
  const [filters, setFilters] = useState({ role: "", department: "" });
  const { data: users, loading } = useUsers(filters);

  return (
    <div>
      <select
        value={filters.role}
        onChange={(e) => setFilters({ ...filters, role: e.target.value })}
      >
        <option value="">All Roles</option>
        <option value="admin">Admin</option>
        <option value="user">User</option>
      </select>

      <select
        value={filters.department}
        onChange={(e) => setFilters({ ...filters, department: e.target.value })}
      >
        <option value="">All Departments</option>
        <option value="hr">HR</option>
        <option value="it">IT</option>
      </select>

      {loading && <div>Loading filtered users...</div>}
      {users && <div>Found {users.length} users</div>}
    </div>
  );
}

// Example 8: Custom transform data
function TransformedData() {
  const { data: processedUsers } = useApi("/api/users", {
    transformData: (users) =>
      users.map((user) => ({
        ...user,
        displayName: `${user.name} (${user.role})`,
        isAdmin: user.role === "admin",
      })),
  });

  return (
    <div>
      {processedUsers?.map((user) => (
        <div key={user._id} style={{ color: user.isAdmin ? "red" : "black" }}>
          {user.displayName}
        </div>
      ))}
    </div>
  );
}

export {
  UsersList,
  ManualFetchExample,
  CreateUser,
  UserDetails,
  UpdateUser,
  DeleteUser,
  FilteredUsers,
  TransformedData,
};
