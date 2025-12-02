export const metadata = {
  title: "Dashboard - GMS",
  description: "Main dashboard overview",
};

export default function DashboardPage() {
  return (
    <div className="space-y-6">
      <div className="bg-white rounded-lg shadow p-6">
        <h2 className="text-2xl font-bold mb-4">Welcome to GMS Dashboard!</h2>
        <p className="text-gray-600">This is your main dashboard overview.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-semibold mb-2">Quick Stats</h3>
          <p className="text-gray-600">
            Your dashboard statistics will appear here.
          </p>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-semibold mb-2">Recent Activity</h3>
          <p className="text-gray-600">Recent activities will be shown here.</p>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-semibold mb-2">System Status</h3>
          <p className="text-gray-600">
            System status information will appear here.
          </p>
        </div>
      </div>
    </div>
  );
}
