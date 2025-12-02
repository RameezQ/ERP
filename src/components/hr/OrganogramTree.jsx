"use client";

import React, { useState } from "react";
import {
  UserIcon,
  PlusIcon,
  MinusIcon,
  UsersIcon,
} from "@heroicons/react/24/outline";
import { motion, AnimatePresence } from "framer-motion";

const EmployeeNode = ({ employee, level = 0, expandedNodes, onToggle }) => {
  const hasSubordinates = employee.children && employee.children.length > 0;
  const isExpanded = expandedNodes?.has(employee._id) || false;

  const getInitials = (name) => {
    if (!name) return "U";
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .substring(0, 2);
  };

  const nodeVariants = {
    hidden: { opacity: 0, scale: 0.8 },
    visible: { opacity: 1, scale: 1 },
    hover: { scale: 1.05, transition: { duration: 0.2 } },
  };

  return (
    <motion.div
      variants={nodeVariants}
      initial="hidden"
      animate="visible"
      whileHover="hover"
      className="flex flex-col items-center"
    >
      {/* Employee Node (Circle) */}
      <div className="flex flex-col items-center">
        {/* Main Circle */}
        <div
          className={`
          relative rounded-full flex flex-col items-center justify-center cursor-pointer transition-all duration-300 shadow-lg hover:shadow-xl
          ${
            level === 0
              ? "w-20 h-20 bg-gradient-to-br from-blue-500 to-blue-700 ring-4 ring-blue-200"
              : ""
          }
          ${
            level === 1
              ? "w-16 h-16 bg-gradient-to-br from-green-500 to-green-700 ring-3 ring-green-200"
              : ""
          }
          ${
            level === 2
              ? "w-14 h-14 bg-gradient-to-br from-purple-500 to-purple-700 ring-2 ring-purple-200"
              : ""
          }
          ${
            level >= 3
              ? "w-12 h-12 bg-gradient-to-br from-orange-500 to-orange-700 ring-2 ring-orange-200"
              : ""
          }
        `}
        >
          {/* Avatar or Initials */}
          {employee.avatar?.url ? (
            <img
              src={employee.avatar.url}
              alt={employee.fullName || employee.name}
              className="w-full h-full rounded-full object-cover"
            />
          ) : (
            <span
              className={`text-white font-bold ${
                level === 0
                  ? "text-lg"
                  : level === 1
                  ? "text-base"
                  : level === 2
                  ? "text-sm"
                  : "text-xs"
              }`}
            >
              {getInitials(employee.fullName || employee.name)}
            </span>
          )}

          {/* Subordinate Count Badge */}
          {hasSubordinates && (
            <div
              className={`
              absolute -top-1 -right-1 flex items-center justify-center rounded-full text-white font-bold
              ${level === 0 ? "w-6 h-6 bg-red-500 text-xs" : ""}
              ${level === 1 ? "w-5 h-5 bg-red-500 text-xs" : ""}
              ${level >= 2 ? "w-4 h-4 bg-red-500 text-xs" : ""}
            `}
            >
              {employee.children.length}
            </div>
          )}
        </div>

        {/* Employee Name */}
        <div
          className={`mt-2 text-center ${
            level === 0
              ? "max-w-24"
              : level === 1
              ? "max-w-20"
              : level >= 2
              ? "max-w-16"
              : ""
          }`}
        >
          <div
            className={`font-semibold text-gray-900 leading-tight ${
              level === 0
                ? "text-sm"
                : level === 1
                ? "text-xs"
                : level >= 2
                ? "text-xs"
                : ""
            }`}
          >
            {employee.fullName ||
              employee.name ||
              `${employee.firstName || ""} ${employee.lastName || ""}`.trim()}
          </div>

          {/* Designation (only for levels 0-1) */}
          {employee.designation?.name && level <= 1 && (
            <div
              className={`text-gray-600 font-medium ${
                level === 0 ? "text-xs" : "text-xs"
              } mt-1`}
            >
              {employee.designation.name}
            </div>
          )}
        </div>

        {/* Expand/Collapse Button */}
        {hasSubordinates && (
          <motion.button
            whileHover={{ scale: 1.2 }}
            whileTap={{ scale: 0.9 }}
            onClick={() => onToggle(employee._id)}
            className={`
              mt-1 flex items-center justify-center rounded-full bg-white shadow-lg border-2 transition-all duration-300
              ${
                level === 0
                  ? "w-6 h-6 border-blue-400 hover:bg-blue-50 text-blue-600"
                  : ""
              }
              ${
                level === 1
                  ? "w-5 h-5 border-green-400 hover:bg-green-50 text-green-600"
                  : ""
              }
              ${
                level >= 2
                  ? "w-4 h-4 border-purple-400 hover:bg-purple-50 text-purple-600"
                  : ""
              }
            `}
          >
            {isExpanded ? (
              <MinusIcon
                className={
                  level === 0
                    ? "h-3 w-3"
                    : level === 1
                    ? "h-2.5 w-2.5"
                    : "h-2 w-2"
                }
              />
            ) : (
              <PlusIcon
                className={
                  level === 0
                    ? "h-3 w-3"
                    : level === 1
                    ? "h-2.5 w-2.5"
                    : "h-2 w-2"
                }
              />
            )}
          </motion.button>
        )}
      </div>
    </motion.div>
  );
};

// Component for rendering hierarchical levels properly
const OrganogramLevel = ({ employees, level = 0, expandedNodes, onToggle }) => {
  const childrenVariants = {
    hidden: { opacity: 0, height: 0 },
    visible: {
      opacity: 1,
      height: "auto",
      transition: {
        duration: 0.3,
        staggerChildren: 0.1,
      },
    },
  };

  // Get all children from expanded nodes at this level
  const getExpandedChildren = () => {
    const children = [];
    employees.forEach((employee) => {
      if (
        employee.children &&
        employee.children.length > 0 &&
        expandedNodes.has(employee._id)
      ) {
        children.push(...employee.children);
      }
    });
    return children;
  };

  const expandedChildren = getExpandedChildren();

  return (
    <div className="flex flex-col items-center">
      {/* Current Level Nodes - All on same row */}
      <div className="flex flex-wrap justify-center items-start gap-8 mb-12">
        {employees.map((employee) => (
          <div key={employee._id} className="relative">
            <EmployeeNode
              employee={employee}
              level={level}
              expandedNodes={expandedNodes}
              onToggle={onToggle}
            />
            {/* Vertical line down from expanded nodes */}
            {employee.children &&
              employee.children.length > 0 &&
              expandedNodes.has(employee._id) && (
                <div className="absolute top-full left-1/2 transform -translate-x-1/2 w-0.5 h-6 bg-gray-400"></div>
              )}
          </div>
        ))}
      </div>

      {/* Children Level */}
      {expandedChildren.length > 0 && (
        <AnimatePresence>
          <motion.div
            variants={childrenVariants}
            initial="hidden"
            animate="visible"
            exit="hidden"
            className="w-full"
          >
            {/* Horizontal connecting line for multiple children */}
            {expandedChildren.length > 1 && (
              <div className="flex justify-center mb-6">
                <div
                  className="relative"
                  style={{
                    width: `${Math.min(expandedChildren.length * 100, 600)}px`,
                  }}
                >
                  <div className="h-0.5 bg-gray-400 w-full relative">
                    {expandedChildren.map((_, index) => (
                      <div
                        key={index}
                        className="absolute top-0 w-0.5 h-6 bg-gray-400"
                        style={{
                          left: `${
                            (100 / expandedChildren.length) * (index + 0.5)
                          }%`,
                          transform: "translateX(-50%)",
                        }}
                      />
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Single child vertical line */}
            {expandedChildren.length === 1 && (
              <div className="flex justify-center mb-6">
                <div className="w-0.5 h-6 bg-gray-400"></div>
              </div>
            )}

            {/* Render next level */}
            <OrganogramLevel
              employees={expandedChildren}
              level={level + 1}
              expandedNodes={expandedNodes}
              onToggle={onToggle}
            />
          </motion.div>
        </AnimatePresence>
      )}
    </div>
  );
};

const OrganogramTree = ({ hierarchy = [], loading = false }) => {
  const [expandedNodes, setExpandedNodes] = useState(new Set());

  const toggleNode = (nodeId) => {
    const newExpanded = new Set(expandedNodes);
    if (newExpanded.has(nodeId)) {
      newExpanded.delete(nodeId);
    } else {
      newExpanded.add(nodeId);
    }
    setExpandedNodes(newExpanded);
  };

  const expandAll = () => {
    const allNodes = new Set();
    const addAllNodes = (nodes) => {
      nodes.forEach((node) => {
        if (node.children && node.children.length > 0) {
          allNodes.add(node._id);
          addAllNodes(node.children);
        }
      });
    };
    addAllNodes(hierarchy);
    setExpandedNodes(allNodes);
  };

  const collapseAll = () => {
    setExpandedNodes(new Set());
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  if (!hierarchy || hierarchy.length === 0) {
    return (
      <div className="text-center py-12">
        <UsersIcon className="h-24 w-24 text-gray-300 mx-auto mb-4" />
        <h3 className="text-lg font-medium text-gray-900 mb-2">
          No organizational structure found
        </h3>
        <p className="text-gray-500">
          No employees with reporting relationships found in this company.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Control Buttons */}
      <div className="flex items-center justify-between">
        <div className="flex space-x-2">
          <button
            onClick={expandAll}
            className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors duration-200"
          >
            Expand All
          </button>
          <button
            onClick={collapseAll}
            className="px-4 py-2 bg-gray-500 text-white rounded-lg hover:bg-gray-600 transition-colors duration-200"
          >
            Collapse All
          </button>
        </div>

        <div className="text-sm text-gray-600">
          Total:{" "}
          {hierarchy.reduce((count, root) => {
            const countNodes = (node) => {
              let total = 1;
              if (node.children) {
                total += node.children.reduce(
                  (sum, child) => sum + countNodes(child),
                  0
                );
              }
              return total;
            };
            return count + countNodes(root);
          }, 0)}{" "}
          employees
        </div>
      </div>

      {/* Organogram Tree */}
      <div className="flex flex-col items-center space-y-12 py-8 overflow-x-auto">
        <OrganogramLevel
          employees={hierarchy}
          level={0}
          expandedNodes={expandedNodes}
          onToggle={toggleNode}
        />
      </div>
    </div>
  );
};

export default OrganogramTree;
