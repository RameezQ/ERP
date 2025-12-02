"use client";
import { motion } from "framer-motion";
import {
  Users,
  Building2,
  Layers,
  User,
  Bell,
  Pencil,
  Loader2,
  Trash2,
  Crown,
  ChevronDown,
  ChevronRight,
  GitBranch,
  List,
} from "lucide-react";
import { useState } from "react";

// True Node component - circular nodes with connecting lines
const TreeNode = ({
  member,
  isLead = false,
  children,
  hasChildren = false,
}) => {
  return (
    <div className="flex flex-col items-center relative">
      {/* The actual node - circular */}
      <motion.div
        initial={{ scale: 0, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: "spring", stiffness: 300, damping: 20 }}
        className={`relative z-10 rounded-full border-4 p-4 min-w-[120px] text-center shadow-lg ${
          isLead
            ? "bg-gradient-to-br from-amber-100 to-amber-200 border-amber-400"
            : "bg-gradient-to-br from-blue-100 to-blue-200 border-blue-400"
        }`}
      >
        {/* Role Icon */}
        <div className="flex justify-center mb-2">
          <div
            className={`p-2 rounded-full ${
              isLead
                ? "bg-amber-200 text-amber-700"
                : "bg-blue-200 text-blue-700"
            }`}
          >
            {isLead ? (
              <Crown className="w-5 h-5" />
            ) : (
              <User className="w-5 h-5" />
            )}
          </div>
        </div>

        {/* Member Info */}
        <div className="text-center">
          <div className="font-semibold text-sm text-gray-900 leading-tight">
            {member.userId?.firstName}
          </div>
          <div className="font-semibold text-sm text-gray-900 leading-tight">
            {member.userId?.lastName}
          </div>
          {isLead && (
            <div className="text-xs bg-amber-300 text-amber-800 rounded-full px-2 py-1 mt-1 font-medium">
              HOD
            </div>
          )}
          <div className="text-xs text-gray-600 mt-1 truncate max-w-[100px]">
            {member.userId?.email?.split("@")[0]}
          </div>

          {member.notifications?.length > 0 && (
            <div className="flex justify-center mt-1">
              <Bell size={10} className="text-blue-500" />
            </div>
          )}
        </div>
      </motion.div>

      {/* Vertical connecting line going down */}
      {hasChildren && <div className="w-px h-8 bg-gray-400 relative z-0"></div>}
    </div>
  );
};

// Tree structure component
const TeamTreeStructure = ({ team }) => {
  const hasLeads = team.leads?.length > 0;
  const hasMembers = team.members?.length > 0;

  return (
    <div className="py-8">
      <div className="flex flex-col items-center space-y-8">
        {/* Department Root Node */}
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          className="relative z-10 rounded-full border-4 border-purple-400 bg-gradient-to-br from-purple-100 to-purple-200 p-6 shadow-lg"
        >
          <div className="flex flex-col items-center text-center">
            <Layers className="w-8 h-8 text-purple-700 mb-2" />
            <div className="font-bold text-purple-900">Department</div>
            <div className="text-sm text-purple-700 max-w-[150px] truncate">
              {team.departmentId?.title || "N/A"}
            </div>
          </div>
        </motion.div>

        {/* Vertical line from department */}
        {(hasLeads || hasMembers) && (
          <div className="w-px h-8 bg-gray-400"></div>
        )}

        {/* HODs/Leads Level */}
        {hasLeads && (
          <div className="relative flex flex-col items-center">
            {/* Lead Nodes */}
            <div className="flex gap-12 justify-center items-center">
              {team.leads.map((lead, index) => (
                <div key={lead.userId?._id || index} className="relative">
                  {/* Vertical line from parent */}
                  {team.leads.length > 1 && (
                    <div className="absolute -top-8 left-1/2 transform -translate-x-1/2 w-px h-8 bg-gray-400"></div>
                  )}

                  <TreeNode
                    member={lead}
                    isLead={true}
                    hasChildren={hasMembers}
                  />
                </div>
              ))}
            </div>

            {/* Horizontal line connecting all leads - positioned after nodes */}
            {team.leads.length > 1 && (
              <div
                className="absolute h-px bg-gray-400"
                style={{
                  top: "-8px",
                  left: "50%",
                  transform: "translateX(-50%)",
                  width: `${(team.leads.length - 1) * 192}px`, // 192px = 12 * 16 (gap-12 in rem)
                }}
              ></div>
            )}

            {/* Connecting lines to members */}
            {hasMembers && (
              <>
                {/* Horizontal line collecting from all leads */}
                {team.leads.length > 0 && (
                  <div
                    className="mx-auto h-px bg-gray-400 mt-8"
                    style={{ width: "200px" }}
                  ></div>
                )}

                {/* Vertical line down to members */}
                <div className="w-px h-8 bg-gray-400 mx-auto"></div>
              </>
            )}
          </div>
        )}

        {/* Team Members Level */}
        {hasMembers && (
          <div className="relative flex flex-col items-center">
            {/* Calculate how many members to show per row for proper distribution */}
            {(() => {
              const membersPerRow = Math.min(team.members.length, 5);
              const rows = Math.ceil(team.members.length / membersPerRow);

              return (
                <>
                  {Array.from({ length: rows }, (_, rowIndex) => {
                    const startIndex = rowIndex * membersPerRow;
                    const endIndex = Math.min(
                      startIndex + membersPerRow,
                      team.members.length
                    );
                    const rowMembers = team.members.slice(startIndex, endIndex);

                    return (
                      <div
                        key={rowIndex}
                        className="relative flex gap-8 justify-center items-center mb-8"
                      >
                        {rowMembers.map((member, memberIndex) => (
                          <div
                            key={member.userId?._id || memberIndex}
                            className="relative"
                          >
                            {/* Vertical line from parent (only for first row) */}
                            {rowIndex === 0 && rowMembers.length > 1 && (
                              <div className="absolute -top-8 left-1/2 transform -translate-x-1/2 w-px h-8 bg-gray-400"></div>
                            )}

                            <TreeNode member={member} isLead={false} />
                          </div>
                        ))}

                        {/* Horizontal line connecting members in this row */}
                        {rowIndex === 0 && rowMembers.length > 1 && (
                          <div
                            className="absolute h-px bg-gray-400"
                            style={{
                              top: "-8px",
                              left: "50%",
                              transform: "translateX(-50%)",
                              width: `${(rowMembers.length - 1) * 128}px`, // 128px = 8 * 16 (gap-8 in rem)
                            }}
                          ></div>
                        )}
                      </div>
                    );
                  })}
                </>
              );
            })()}

            {/* Show count if more members */}
            {team.members.length > 10 && (
              <div className="text-center mt-4 text-gray-500 text-sm">
                ... and {team.members.length - 10} more members
              </div>
            )}
          </div>
        )}

        {/* Empty State */}
        {!hasLeads && !hasMembers && (
          <div className="text-center py-8 text-gray-500">
            <GitBranch className="w-12 h-12 mx-auto mb-3 opacity-50" />
            <p className="font-medium">No team structure</p>
            <p className="text-sm">Add leads and members to see the tree</p>
          </div>
        )}
      </div>
    </div>
  );
};

// Org Chart View Component
const OrgChartView = ({ team }) => {
  const hasLeads = team.leads?.length > 0;
  const hasMembers = team.members?.length > 0;

  return (
    <div className="space-y-6">
      {/* Department Level */}
      <div className="text-center">
        <div className="inline-block p-4 bg-gradient-to-r from-purple-100 to-purple-200 rounded-xl border-2 border-purple-300">
          <div className="flex items-center gap-3">
            <Layers className="w-6 h-6 text-purple-700" />
            <div>
              <div className="font-bold text-purple-900">Department</div>
              <div className="text-sm text-purple-700">
                {team.departmentId?.title || "N/A"}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Connection Line */}
      {hasLeads && (
        <div className="flex justify-center">
          <div className="w-px h-8 bg-gray-400"></div>
        </div>
      )}

      {/* HOD/Leads Level */}
      {hasLeads && (
        <>
          <div className="flex justify-center gap-4 flex-wrap">
            {team.leads.map((lead, index) => (
              <motion.div
                key={lead.userId?._id || index}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
                className="relative"
              >
                <div className="p-4 bg-gradient-to-r from-amber-100 to-orange-100 rounded-xl border-2 border-amber-300 min-w-[200px]">
                  <div className="flex items-center gap-3 mb-2">
                    <Crown className="w-5 h-5 text-amber-700" />
                    <span className="text-xs bg-amber-200 text-amber-800 px-2 py-1 rounded-full font-medium">
                      HOD/Lead
                    </span>
                  </div>
                  <div className="font-bold text-amber-900">
                    {lead.userId?.firstName} {lead.userId?.lastName}
                  </div>
                  <div className="text-sm text-amber-700">
                    {lead.userId?.email}
                  </div>
                  {lead.notifications?.length > 0 && (
                    <div className="flex items-center gap-1 text-amber-600 mt-2">
                      <Bell size={12} />
                      <span className="text-xs">
                        {lead.notifications.join(", ")}
                      </span>
                    </div>
                  )}
                </div>

                {/* Connection line down to members */}
                {hasMembers && (
                  <div className="absolute top-full left-1/2 transform -translate-x-1/2 w-px h-8 bg-gray-400"></div>
                )}
              </motion.div>
            ))}
          </div>

          {/* Horizontal line connecting to members */}
          {hasMembers && (
            <div className="flex justify-center">
              <div className="w-32 h-px bg-gray-400"></div>
            </div>
          )}
        </>
      )}

      {/* Team Members Level */}
      {hasMembers && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {team.members.map((member, index) => (
            <motion.div
              key={member.userId?._id || index}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                delay: (team.leads?.length || 0) * 0.1 + index * 0.1,
              }}
              className="p-3 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-xl border-2 border-blue-300"
            >
              <div className="flex items-center gap-2 mb-2">
                <User className="w-4 h-4 text-blue-600" />
                <span className="text-xs bg-blue-200 text-blue-800 px-2 py-1 rounded-full font-medium">
                  Member
                </span>
              </div>
              <div className="font-medium text-blue-900">
                {member.userId?.firstName} {member.userId?.lastName}
              </div>
              <div className="text-sm text-blue-700">
                {member.userId?.email}
              </div>
              {member.notifications?.length > 0 && (
                <div className="flex items-center gap-1 text-blue-600 mt-2">
                  <Bell size={12} />
                  <span className="text-xs">
                    {member.notifications.join(", ")}
                  </span>
                </div>
              )}
            </motion.div>
          ))}
        </div>
      )}

      {/* Empty State */}
      {!hasLeads && !hasMembers && (
        <div className="text-center py-8 text-gray-500">
          <GitBranch className="w-12 h-12 mx-auto mb-3 opacity-50" />
          <p className="font-medium">No organizational structure</p>
          <p className="text-sm">Add leads and members to see the org chart</p>
        </div>
      )}
    </div>
  );
};

// Team Hierarchy Component
const TeamHierarchy = ({
  team,
  isExpanded,
  onToggle,
  viewMode = "hierarchy",
  onViewModeChange,
}) => {
  const hasLeads = team.leads?.length > 0;
  const hasMembers = team.members?.length > 0;

  return (
    <div className="space-y-4">
      {/* Hierarchy Header */}
      <div className="flex items-center justify-between p-3 bg-gray-100 rounded-xl">
        <div
          className="flex items-center gap-3 cursor-pointer hover:bg-gray-200 rounded-lg p-2 -m-2 transition-colors"
          onClick={onToggle}
        >
          {isExpanded ? (
            <ChevronDown className="w-5 h-5 text-gray-600" />
          ) : (
            <ChevronRight className="w-5 h-5 text-gray-600" />
          )}
          <Users className="w-5 h-5 text-blue-600" />
          <span className="font-medium text-gray-900">Team Structure</span>
          <span className="text-sm text-gray-500">
            ({(team.leads?.length || 0) + (team.members?.length || 0)} members)
          </span>
        </div>

        {/* View Mode Toggle */}
        {isExpanded && (
          <div className="flex items-center gap-2">
            <button
              onClick={(e) => {
                e.stopPropagation();
                // Toggle between hierarchy and orgchart views
                const currentMode = viewMode || "hierarchy";
                onViewModeChange?.(
                  currentMode === "hierarchy" ? "orgchart" : "hierarchy"
                );
              }}
              className={`p-2 rounded-lg transition-colors ${
                viewMode === "hierarchy"
                  ? "bg-blue-200 text-blue-700"
                  : "bg-gray-200 text-gray-600 hover:bg-gray-300"
              }`}
              title="List View"
            >
              <List className="w-4 h-4" />
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation();
                const currentMode = viewMode || "hierarchy";
                onViewModeChange?.(
                  currentMode === "hierarchy" ? "orgchart" : "hierarchy"
                );
              }}
              className={`p-2 rounded-lg transition-colors ${
                viewMode === "orgchart"
                  ? "bg-blue-200 text-blue-700"
                  : "bg-gray-200 text-gray-600 hover:bg-gray-300"
              }`}
              title="Org Chart View"
            >
              <GitBranch className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>

      {/* Team Structure Content */}
      {isExpanded && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: "auto" }}
          exit={{ opacity: 0, height: 0 }}
          className="mt-4"
        >
          {viewMode === "orgchart" ? (
            <OrgChartView team={team} />
          ) : (
            <TeamTreeStructure team={team} />
          )}
        </motion.div>
      )}
    </div>
  );
};

export default function TeamCard({ teams }) {
  // Handle both array and object with data property
  const teamsArray = Array.isArray(teams) ? teams : teams?.data || [];
  const [expandedTeams, setExpandedTeams] = useState(new Set());
  const [viewModes, setViewModes] = useState(new Map()); // Track view mode per team

  const toggleTeamExpansion = (teamId) => {
    setExpandedTeams((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(teamId)) {
        newSet.delete(teamId);
      } else {
        newSet.add(teamId);
      }
      return newSet;
    });
  };

  const toggleViewMode = (teamId) => {
    setViewModes((prev) => {
      const newMap = new Map(prev);
      const currentMode = newMap.get(teamId) || "hierarchy";
      newMap.set(
        teamId,
        currentMode === "hierarchy" ? "orgchart" : "hierarchy"
      );
      return newMap;
    });
  };

  if (!teamsArray || teamsArray.length === 0) {
    return <p className="text-center text-gray-500 w-full">No teams found</p>;
  }

  return (
    <div className="space-y-6">
      {teamsArray.map((team, index) => (
        <motion.div
          key={team._id || index}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: index * 0.1, duration: 0.3 }}
          className="group border border-gray-200 p-6 rounded-2xl shadow-lg bg-white hover:shadow-xl hover:border-blue-200 transition-all duration-300"
        >
          <div className="flex flex-col lg:flex-row items-start gap-6">
            {/* Left Icon Section */}
            <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-blue-50 to-blue-100 border-2 border-blue-200 flex items-center justify-center shrink-0 group-hover:border-blue-300 transition-colors duration-300">
              <Users className="w-10 h-10 text-blue-600" />
            </div>

            {/* Team Info */}
            <div className="flex-1 space-y-6 w-full">
              {/* Header Section */}
              <div className="flex justify-between">
                <div className="flex flex-col sm:flex-row justify-between items-start gap-4">
                  <h3 className="text-2xl font-bold text-gray-900 group-hover:text-blue-700 transition-colors duration-200">
                    {team.teamName || team.name}
                  </h3>
                </div>
                {/* Action Buttons */}
                <div className="flex gap-2">
                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    className="p-3 text-blue-600 hover:text-blue-800 hover:bg-blue-50 rounded-xl transition-all duration-200 border border-blue-200 hover:border-blue-300"
                    title="Edit Company"
                  >
                    <Pencil size={18} />
                  </motion.button>

                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => handleDelete(item)}
                    // disabled={deletingId === item._id}
                    className="p-3 text-red-600 hover:text-red-800 hover:bg-red-50 rounded-xl transition-all duration-200 border border-red-200 hover:border-red-300 disabled:opacity-50"
                    title="Delete Company"
                  >
                    <Trash2 size={18} />
                    {/* {deletingId === item._id ? (
                      <Loader2 size={18} className="animate-spin" />
                    ) : (
                      <Trash2 size={18} />
                    )} */}
                  </motion.button>
                </div>
              </div>

              {/* Info Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {/* Company */}
                <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-xl hover:bg-gray-100 transition">
                  <div className="p-2 bg-blue-100 rounded-lg">
                    <Building2 className="w-4 h-4 text-blue-600" />
                  </div>
                  <div>
                    <span className="text-xs font-semibold text-gray-500 uppercase">
                      Company
                    </span>
                    <p className="text-sm font-medium text-gray-900">
                      {team.companyId?.companyName || "N/A"}
                    </p>
                  </div>
                </div>

                {/* Department */}
                <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-xl hover:bg-gray-100 transition">
                  <div className="p-2 bg-purple-100 rounded-lg">
                    <Layers className="w-4 h-4 text-purple-600" />
                  </div>
                  <div>
                    <span className="text-xs font-semibold text-gray-500 uppercase">
                      Department
                    </span>
                    <p className="text-sm font-medium text-gray-900">
                      {team.departmentId?.title || "N/A"}
                    </p>
                  </div>
                </div>

                {/* Team Leads */}
                <div className="flex flex-col gap-2 p-3 bg-gray-50 rounded-xl hover:bg-gray-100 transition">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-green-100 rounded-lg">
                      <User className="w-4 h-4 text-green-600" />
                    </div>
                    <span className="text-xs font-semibold text-gray-500 uppercase">
                      Team Leads
                    </span>
                  </div>
                  {team.leads?.length > 0 ? (
                    <ul className="mt-2 space-y-1 text-sm text-gray-700">
                      {team.leads.map((lead) => (
                        <li
                          key={lead.userId?._id}
                          className="flex items-center gap-2 bg-gray-50 px-3 py-1 rounded-lg"
                        >
                          <span>
                            {lead.userId?.firstName} {lead.userId?.lastName}
                          </span>
                          <span className="text-gray-400 text-xs">
                            ({lead.userId?.email})
                          </span>
                          {lead.notifications?.length > 0 && (
                            <span className="flex items-center gap-1 text-blue-500 ml-2">
                              <Bell size={12} />
                              {lead.notifications.join(", ")}
                            </span>
                          )}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-sm text-gray-400 italic mt-1">
                      No leads
                    </p>
                  )}
                </div>
              </div>

              {/* Team Hierarchy */}
              <div className="border-t border-gray-100 pt-6">
                <TeamHierarchy
                  team={team}
                  isExpanded={expandedTeams.has(team._id)}
                  onToggle={() => toggleTeamExpansion(team._id)}
                  viewMode={viewModes.get(team._id) || "hierarchy"}
                  onViewModeChange={(mode) => {
                    setViewModes((prev) => {
                      const newMap = new Map(prev);
                      newMap.set(team._id, mode);
                      return newMap;
                    });
                  }}
                />
              </div>
            </div>
          </div>
        </motion.div>
      ))}
    </div>
  );
}
