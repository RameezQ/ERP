"use client";
import React, { useState, useEffect } from "react";
import {
  Card,
  CardBody,
  Button,
  Switch,
  Spinner,
  Chip,
  Tooltip,
} from "@heroui/react";
import {
  ChevronRightIcon,
  ChevronDownIcon,
  BuildingOfficeIcon,
  BanknotesIcon,
  CreditCardIcon,
  ChartBarIcon,
  CurrencyDollarIcon,
  ArrowPathIcon,
} from "@heroicons/react/24/outline";
import { toast } from "sonner";
import { useCompanyContext } from "@/providers/CompanyProvider";
import EditAccountDrawer from "./EditAccountDrawer";
import ConfirmModal from "../ui/ConfirmModal";

const AccountTypeIcon = ({ type, size = 16 }) => {
  const icons = {
    asset: (
      <BuildingOfficeIcon
        className={`w-${size / 4} h-${size / 4} text-green-600`}
      />
    ),
    liability: (
      <CreditCardIcon className={`w-${size / 4} h-${size / 4} text-red-600`} />
    ),
    equity: (
      <ChartBarIcon className={`w-${size / 4} h-${size / 4} text-blue-600`} />
    ),
    revenue: (
      <CurrencyDollarIcon
        className={`w-${size / 4} h-${size / 4} text-emerald-600`}
      />
    ),
    expense: (
      <BanknotesIcon
        className={`w-${size / 4} h-${size / 4} text-orange-600`}
      />
    ),
  };
  return (
    icons[type] || (
      <ChartBarIcon className={`w-${size / 4} h-${size / 4} text-gray-500`} />
    )
  );
};

const AccountTypeColor = {
  asset: "success",
  liability: "danger",
  equity: "primary",
  revenue: "success",
  expense: "warning",
};

const TreeNode = ({
  account,
  level = 0,
  onToggle,
  isExpanded,
  expandedNodes,
  onEdit,
  onDelete,
}) => {
  const hasChildren = account.children && account.children.length > 0;
  const indent = level * 24;

  return (
    <div className="w-full">
      <div
        className={`flex items-center justify-between p-3 hover:bg-gray-50 border-l-4 border-l-transparent hover:border-l-blue-200 transition-all duration-200 ${
          level === 0
            ? "bg-gradient-to-r from-gray-50 to-white font-semibold"
            : ""
        }`}
        style={{ marginLeft: `${indent}px` }}
      >
        <div className="flex items-center gap-3 flex-1">
          <div className="flex items-center gap-2">
            {hasChildren ? (
              <button
                onClick={() => onToggle(account._id)}
                className="p-1 hover:bg-gray-200 rounded-full transition-colors"
              >
                {isExpanded ? (
                  <ChevronDownIcon className="w-4 h-4 text-gray-600" />
                ) : (
                  <ChevronRightIcon className="w-4 h-4 text-gray-600" />
                )}
              </button>
            ) : (
              <div className="w-6" />
            )}
            <AccountTypeIcon type={account.accountType} size={16} />
          </div>

          <div className="flex items-center gap-3 flex-1">
            <div className="flex flex-col">
              <div className="flex items-center gap-2">
                <span className="font-mono text-sm text-gray-600 bg-gray-100 px-2 py-1 rounded">
                  {account.accountCode}
                </span>
                <span
                  className={`text-sm ${
                    level === 0
                      ? "font-semibold text-gray-900"
                      : "text-gray-700"
                  }`}
                >
                  {account.accountName}
                </span>
              </div>
              {account.description && level > 0 && (
                <span className="text-xs text-gray-500 mt-1">
                  {account.description}
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Chip
            size="sm"
            color={AccountTypeColor[account.accountType]}
            variant="flat"
          >
            {account.accountType}
          </Chip>

          {account.currentBalance !== undefined && (
            <Tooltip content="Current Balance">
              <Chip size="sm" variant="bordered" className="font-mono">
                PKR {account.currentBalance.toLocaleString()}
              </Chip>
            </Tooltip>
          )}

          {!account.isActive && (
            <Chip size="sm" color="default" variant="bordered">
              Inactive
            </Chip>
          )}

          {/* Action buttons */}
          <div className="flex items-center gap-1 ml-2">
            <Tooltip content="Edit Account">
              <Button
                isIconOnly
                size="sm"
                variant="light"
                onPress={() => onEdit?.(account)}
                className="min-w-unit-8 w-8 h-8 text-blue-600 hover:text-blue-800 hover:bg-blue-50"
              >
                <svg
                  className="w-4 h-4"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
                  />
                </svg>
              </Button>
            </Tooltip>
            <Tooltip content="Delete Account">
              <Button
                isIconOnly
                size="sm"
                variant="light"
                onPress={() => onDelete?.(account)}
                className="min-w-unit-8 w-8 h-8 text-red-600 hover:text-red-800 hover:bg-red-50"
              >
                <svg
                  className="w-4 h-4"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                  />
                </svg>
              </Button>
            </Tooltip>
          </div>
        </div>
      </div>

      {hasChildren && isExpanded && (
        <div>
          {account.children.map((child) => (
            <TreeNode
              key={child._id}
              account={child}
              level={level + 1}
              onToggle={onToggle}
              isExpanded={expandedNodes.has(child._id)}
              expandedNodes={expandedNodes}
              onEdit={onEdit}
              onDelete={onDelete}
            />
          ))}
        </div>
      )}
    </div>
  );
};

export default function ChartOfAccountsTree({ refreshTrigger = 0 }) {
  const { currentCompanyId } = useCompanyContext();
  const [treeData, setTreeData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [includeInactive, setIncludeInactive] = useState(false);
  const [expandedNodes, setExpandedNodes] = useState(new Set());
  const [editingAccount, setEditingAccount] = useState(null);
  const [isEditDrawerOpen, setIsEditDrawerOpen] = useState(false);
  const [accountToDelete, setAccountToDelete] = useState(null);
  const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);
  const [stats, setStats] = useState({
    totalAccounts: 0,
    activeAccounts: 0,
    accountTypes: {},
  });

  const fetchTreeData = async () => {
    if (!currentCompanyId) {
      console.log("No current company ID available");
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      const response = await fetch(
        `/api/accounts/tree?includeInactive=${includeInactive}&companyId=${currentCompanyId}`
      );
      const data = await response.json();

      if (data.success) {
        setTreeData(data.tree);
        calculateStats(data.tree);

        // Auto-expand top-level accounts
        const topLevelIds = data.tree.map((account) => account._id);
        setExpandedNodes(new Set(topLevelIds));
      } else {
        toast.error(data.error || "Failed to load chart of accounts");
      }
    } catch (error) {
      console.error("Error fetching tree data:", error);
      toast.error("Error loading chart of accounts");
    } finally {
      setLoading(false);
    }
  };

  const calculateStats = (tree) => {
    let totalAccounts = 0;
    let activeAccounts = 0;
    const accountTypes = {};

    const traverse = (nodes) => {
      nodes.forEach((node) => {
        totalAccounts++;
        if (node.isActive) activeAccounts++;

        accountTypes[node.accountType] =
          (accountTypes[node.accountType] || 0) + 1;

        if (node.children) {
          traverse(node.children);
        }
      });
    };

    traverse(tree);
    setStats({ totalAccounts, activeAccounts, accountTypes });
  };

  const handleToggle = (nodeId) => {
    const newExpanded = new Set(expandedNodes);
    if (newExpanded.has(nodeId)) {
      newExpanded.delete(nodeId);
    } else {
      newExpanded.add(nodeId);
    }
    setExpandedNodes(newExpanded);
  };

  const handleEdit = (account) => {
    setEditingAccount(account);
    setIsEditDrawerOpen(true);
  };

  const handleDelete = async (account) => {
    setAccountToDelete(account);
    setIsConfirmModalOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (!accountToDelete) return;

    const account = accountToDelete;
    setIsConfirmModalOpen(false);

    try {
      const response = await fetch(
        `/api/accounts/${account._id}?companyId=${currentCompanyId}`,
        {
          method: "DELETE",
        }
      );

      const data = await response.json();

      if (data.success) {
        toast.success(`Account "${account.accountName}" deleted successfully!`);
        fetchTreeData(); // Refresh the tree
      } else {
        toast.error(data.error || "Failed to delete account");
      }
    } catch (error) {
      console.error("Error deleting account:", error);
      toast.error("Error deleting account");
    } finally {
      setAccountToDelete(null);
    }
  };

  const handleCancelDelete = () => {
    setIsConfirmModalOpen(false);
    setAccountToDelete(null);
  };

  const expandAll = () => {
    const getAllIds = (nodes) => {
      let ids = [];
      nodes.forEach((node) => {
        ids.push(node._id);
        if (node.children) {
          ids = ids.concat(getAllIds(node.children));
        }
      });
      return ids;
    };

    setExpandedNodes(new Set(getAllIds(treeData)));
  };

  const collapseAll = () => {
    // Keep only top-level nodes expanded
    const topLevelIds = treeData.map((account) => account._id);
    setExpandedNodes(new Set(topLevelIds));
  };

  useEffect(() => {
    fetchTreeData();
  }, [includeInactive, refreshTrigger, currentCompanyId]);

  if (loading) {
    return (
      <Card>
        <CardBody className="flex items-center justify-center py-12">
          <Spinner size="lg" />
          <p className="mt-4 text-gray-600">Loading chart of accounts...</p>
        </CardBody>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <Card>
          <CardBody className="text-center">
            <div className="text-2xl font-bold text-gray-900">
              {stats.totalAccounts}
            </div>
            <div className="text-sm text-gray-600">Total Accounts</div>
          </CardBody>
        </Card>
        <Card>
          <CardBody className="text-center">
            <div className="text-2xl font-bold text-green-600">
              {stats.activeAccounts}
            </div>
            <div className="text-sm text-gray-600">Active</div>
          </CardBody>
        </Card>
        <Card>
          <CardBody className="text-center">
            <div className="text-2xl font-bold text-blue-600">
              {stats.accountTypes.asset || 0}
            </div>
            <div className="text-sm text-gray-600">Assets</div>
          </CardBody>
        </Card>
        <Card>
          <CardBody className="text-center">
            <div className="text-2xl font-bold text-red-600">
              {stats.accountTypes.liability || 0}
            </div>
            <div className="text-sm text-gray-600">Liabilities</div>
          </CardBody>
        </Card>
        <Card>
          <CardBody className="text-center">
            <div className="text-2xl font-bold text-emerald-600">
              {stats.accountTypes.revenue || 0}
            </div>
            <div className="text-sm text-gray-600">Revenue</div>
          </CardBody>
        </Card>
      </div>

      {/* Controls */}
      <Card>
        <CardBody>
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-4">
              <Switch
                isSelected={includeInactive}
                onValueChange={setIncludeInactive}
                size="sm"
              >
                Include Inactive Accounts
              </Switch>
            </div>

            <div className="flex gap-2">
              <Button
                size="sm"
                variant="bordered"
                startContent={<ArrowPathIcon className="w-4 h-4" />}
                onPress={fetchTreeData}
              >
                Refresh
              </Button>
              <Button size="sm" variant="light" onPress={expandAll}>
                Expand All
              </Button>
              <Button size="sm" variant="light" onPress={collapseAll}>
                Collapse
              </Button>
            </div>
          </div>
        </CardBody>
      </Card>

      {/* Tree View */}
      <Card>
        <CardBody className="p-0">
          <div className="max-h-[600px] overflow-y-auto">
            {treeData.length > 0 ? (
              <div>
                {treeData.map((account) => (
                  <TreeNode
                    key={account._id}
                    account={account}
                    level={0}
                    onToggle={handleToggle}
                    isExpanded={expandedNodes.has(account._id)}
                    expandedNodes={expandedNodes}
                    onEdit={handleEdit}
                    onDelete={handleDelete}
                  />
                ))}
              </div>
            ) : (
              <div className="text-center py-12">
                <ChartBarIcon className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                <p className="text-gray-500">No accounts found</p>
                <p className="text-sm text-gray-400">
                  Create your first account to get started
                </p>
              </div>
            )}
          </div>
        </CardBody>
      </Card>

      {/* Edit Account Drawer */}
      <EditAccountDrawer
        isOpen={isEditDrawerOpen}
        onOpenChange={setIsEditDrawerOpen}
        account={editingAccount}
        onSuccess={() => {
          fetchTreeData();
          setEditingAccount(null);
        }}
      />

      {/* Delete Confirmation Modal */}
      <ConfirmModal
        isOpen={isConfirmModalOpen}
        onConfirm={handleConfirmDelete}
        onCancel={handleCancelDelete}
        title="Delete Account"
        message={`Are you sure you want to delete "${accountToDelete?.accountName}"? This action cannot be undone.`}
        confirmText="Delete Account"
        cancelText="Cancel"
        isDangerous={true}
      />
    </div>
  );
}
