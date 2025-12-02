// app/(main)/dashboard/page.js
"use client";

import { motion } from "framer-motion";
import { useQuery } from "@tanstack/react-query";
import {
  UsersIcon,
  UserGroupIcon,
  ChartBarIcon,
  ArrowTrendingUpIcon,
  ArrowTrendingDownIcon,
  ClockIcon,
} from "@heroicons/react/24/outline";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/Card";
import { LoadingScreen, SkeletonCard } from "@/components/ui/Loading";
import { useAuth } from "@/lib/useAuth";
import { api } from "@/lib/api/client";
import { formatDate } from "@/lib/utils";
import { PrimaryButton } from "@/components/ui";
import LeaveForm from "@/components/actions/LeaveForm";

const StatCard = ({
  title,
  value,
  icon: Icon,
  trend,
  trendValue,
  color = "blue",
}) => {
  const colorClasses = {
    blue: "from-blue-500 to-blue-600",
    green: "from-green-500 to-green-600",
    yellow: "from-yellow-500 to-yellow-600",
    red: "from-red-500 to-red-600",
    purple: "from-purple-500 to-purple-600",
  };

  return (
    <Card hoverable animate className="overflow-hidden cursor-pointer">
      <CardContent className="p-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-gray-600">{title}</p>
            <p className="text-3xl font-bold text-gray-900">{value}</p>z
            {trend && (
              <div className="flex items-center mt-2">
                {trend === "up" ? (
                  <ArrowTrendingUpIcon className="h-4 w-4 text-green-500 mr-1" />
                ) : (
                  <ArrowTrendingDownIcon className="h-4 w-4 text-red-500 mr-1" />
                )}
                <span
                  className={`text-sm font-medium ${
                    trend === "up" ? "text-green-600" : "text-red-600"
                  }`}
                >
                  {trendValue}% from last month
                </span>
              </div>
            )}
          </div>
          <div
            className={`p-3 rounded-full bg-gradient-to-r ${colorClasses[color]}`}
          >
            <Icon className="h-6 w-6 text-white" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

const RecentActivityCard = ({ activities, isLoading }) => {
  if (isLoading) {
    return <SkeletonCard className="h-96" />;
  }

  return (
    <Card animate>
      <CardHeader>
        <CardTitle className="flex items-center">
          <ClockIcon className="h-5 w-5 mr-2" />
          Recent Activity
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {activities?.slice(0, 5).map((activity, index) => (
            <motion.div
              key={activity._id}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: index * 0.1 }}
              className="flex items-center space-x-3 p-3 rounded-lg hover:bg-gray-50 transition-colors"
            >
              <div className="flex-shrink-0">
                <div className="h-8 w-8 rounded-full bg-blue-100 flex items-center justify-center">
                  <span className="text-blue-600 text-sm font-medium">
                    {activity.action.charAt(0).toUpperCase()}
                  </span>
                </div>
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-gray-900">
                  {activity.action}
                </p>
                <p className="text-sm text-gray-500 truncate">
                  {activity.details}
                </p>
              </div>
              <div className="flex-shrink-0">
                <span className="text-xs text-gray-400">
                  {formatDate(activity.timestamp)}
                </span>
              </div>
            </motion.div>
          ))}
          {(!activities || activities.length === 0) && (
            <div className="text-center py-8">
              <ClockIcon className="h-12 w-12 text-gray-300 mx-auto mb-2" />
              <p className="text-gray-500">No recent activity</p>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
};

export default function DashboardPage() {
  const { user, permissions } = useAuth();

  const { data: stats, isLoading: statsLoading } = useQuery({
    queryKey: ["dashboard", "stats"],
    queryFn: () => api.dashboard.getStats(),
    select: (data) => data.data,
  });

  const { data: activities, isLoading: activitiesLoading } = useQuery({
    queryKey: ["dashboard", "activity"],
    queryFn: () => api.dashboard.getRecentActivity(),
    select: (data) => data.data,
  });

  const { data: employeesByDepartment, isLoading: departmentLoading } =
    useQuery({
      queryKey: ["dashboard", "employees-by-department"],
      queryFn: () => api.dashboard.getEmployeesByDepartment(),
      select: (data) => data.data,
      enabled: permissions.canViewReports,
    });

  if (statsLoading) {
    return <LoadingScreen text="Loading dashboard..." />;
  }

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1,
      },
    },
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0 },
  };

  return (
    <motion.div
      className="space-y-6"
      variants={containerVariants}
      initial="hidden"
      animate="visible"
    >
      {/* Welcome Section */}
      <motion.div variants={itemVariants}>
        <div className="bg-gradient-to-r from-blue-600 to-purple-600 rounded-lg p-6 text-white">
          <h1 className="text-2xl font-bold">Welcome back, {user?.name}! 👋</h1>
          <p className="text-blue-100 mt-1">
            Here&apos;s what&apos;s happening with your team today.
          </p>
        </div>
      </motion.div>

      {/* Stats Grid */}
      <motion.div
        className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6"
        variants={itemVariants}
      >
        <StatCard
          title="Total Employees"
          value={stats?.totalEmployees || 0}
          icon={UsersIcon}
          trend="up"
          trendValue={8}
          color="blue"
        />
        <StatCard
          title="Active Employees"
          value={stats?.activeEmployees || 0}
          icon={UserGroupIcon}
          trend="up"
          trendValue={12}
          color="green"
        />
        <StatCard
          title="Total Users"
          value={stats?.totalUsers || 0}
          icon={UserGroupIcon}
          trend="down"
          trendValue={3}
          color="purple"
        />
        <StatCard
          title="Recent Joinings"
          value={stats?.recentJoinings || 0}
          icon={ArrowTrendingUpIcon}
          trend="up"
          trendValue={15}
          color="yellow"
        />
      </motion.div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Activity */}
        <motion.div className="lg:col-span-2" variants={itemVariants}>
          <RecentActivityCard
            activities={activities}
            isLoading={activitiesLoading}
          />
        </motion.div>

        {/* Department Statistics */}
        <motion.div variants={itemVariants}>
          <Card animate>
            <CardHeader>
              <CardTitle className="flex items-center">
                <ChartBarIcon className="h-5 w-5 mr-2" />
                Department Overview
              </CardTitle>
            </CardHeader>
            <CardContent>
              {departmentLoading ? (
                <div className="space-y-3">
                  {[1, 2, 3, 4].map((i) => (
                    <div key={i} className="animate-pulse">
                      <div className="h-4 bg-gray-200 rounded mb-2"></div>
                      <div className="h-2 bg-gray-100 rounded"></div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="space-y-4">
                  {employeesByDepartment?.map((dept, index) => (
                    <motion.div
                      key={dept.department}
                      initial={{ opacity: 0, x: 20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: index * 0.1 }}
                      className="flex items-center justify-between"
                    >
                      <span className="text-sm font-medium text-gray-700">
                        {dept.department}
                      </span>
                      <span className="text-sm text-gray-500">
                        {dept.count} employees
                      </span>
                    </motion.div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>
      </div>

      {/* Quick Actions */}
      {permissions.canCreateEmployees && (
        <motion.div variants={itemVariants}>
          <Card animate>
            <CardHeader>
              <CardTitle>Quick Actions</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <motion.a
                  href="/hr/employees/addEmployee"
                  className="p-4 border-2 border-dashed border-gray-300 rounded-lg hover:border-blue-500 hover:bg-blue-50 transition-colors group"
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                >
                  <div className="text-center">
                    <UsersIcon className="h-8 w-8 text-gray-400 group-hover:text-blue-500 mx-auto mb-2" />
                    <p className="text-sm font-medium text-gray-700 group-hover:text-blue-700">
                      Add New Employee
                    </p>
                  </div>
                </motion.a>

                <motion.a
                  href="/hr/employees"
                  className="p-4 border-2 border-dashed border-gray-300 rounded-lg hover:border-green-500 hover:bg-green-50 transition-colors group"
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                >
                  <div className="text-center">
                    <UserGroupIcon className="h-8 w-8 text-gray-400 group-hover:text-green-500 mx-auto mb-2" />
                    <p className="text-sm font-medium text-gray-700 group-hover:text-green-700">
                      View All Employees
                    </p>
                  </div>
                </motion.a>

                {permissions.canViewReports && (
                  <motion.a
                    href="/reports"
                    className="p-4 border-2 border-dashed border-gray-300 rounded-lg hover:border-purple-500 hover:bg-purple-50 transition-colors group"
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                  >
                    <div className="text-center">
                      <ChartBarIcon className="h-8 w-8 text-gray-400 group-hover:text-purple-500 mx-auto mb-2" />
                      <p className="text-sm font-medium text-gray-700 group-hover:text-purple-700">
                        View Reports
                      </p>
                    </div>
                  </motion.a>
                )}
              </div>
            </CardContent>
          </Card>
        </motion.div>
      )}

      {/* <LeaveForm /> */}
    </motion.div>
  );
}
