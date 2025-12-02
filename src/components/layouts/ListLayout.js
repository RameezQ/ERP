"use client";
import React from "react";
import { useRouter } from "next/navigation";
import { Button, Tooltip } from "@heroui/react";
import { ArrowLeft, Home, RefreshCcw } from "lucide-react";
import { motion } from "framer-motion";
import { SecButton } from "../ui";
import IconButton from "../ui/IconButton";

const ListLayout = ({
  children,
  metaData,
  isForm = false,
  isEdit = false,
  isList = false,
  isAction = false,
  actions,
  showBack = false,
  backUrl = null,
  showHome = false,
  handleRefresh = () => {},
  isRefresh = true,
  isHeaderShow = true,
  title, 
  subtitle,
}) => {
  const router = useRouter();

  const handleBack = () => {
    if (backUrl) {
      router.push(backUrl);
    } else {
      router.back();
    }
  };

  const handleHome = () => {
    router.push("/dashboard");
  };
  return (
    <div className="flex flex-col min-h-screen bg-gray-50 dark:bg-gray-900">
      {/* Header */}
      {isHeaderShow && (
        <motion.header
          initial={{ y: -10, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.3 }}
          className="shrink-0 border-b border-gray-200 dark:border-gray-700 shadow-sm bg-white dark:bg-gray-800"
        >
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 sm:gap-1 px-3 sm:px-4 py-3 sm:py-4">
            <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3 min-w-0">
              {/* Navigation Buttons */}
              {(showBack || showHome) && (
                <div className="flex items-center gap-2 flex-shrink-0 sm:flex">
                  {showBack && (
                    <Button
                      isIconOnly
                      variant="light"
                      size="sm"
                      onPress={handleBack}
                      className="hidden sm:flex text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-100"
                    >
                      <ArrowLeft size={18} />
                    </Button>
                  )}
                  {showHome && (
                    <Button
                      isIconOnly
                      variant="light"
                      size="sm"
                      onPress={handleHome}
                      className="hidden sm:flex text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-100"
                    >
                      <Home size={18} />
                    </Button>
                  )}
                  <div className="hidden sm:block w-px h-6 bg-gray-300 dark:bg-gray-600 mx-1" />
                </div>
              )}

              {/* Page Title */}
              <div className=" hidden sm:flex flex-col min-w-0">
                <h2 className="text-lg sm:text-xl lg:text-2xl font-bold text-gray-900 dark:text-white truncate">
                  {title ?? (isAction
                    ? metaData?.resign
                    : isForm
                    ? isEdit
                      ? metaData?.editTitle
                      : metaData?.formTitle
                    : isList
                    ? metaData?.heading
                    : metaData?.title)}
                </h2>

                {(subtitle ?? metaData?.subtitle) && (
                  <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400 mt-0.5 truncate">
                    {subtitle ?? metaData?.subtitle}
                  </p>
                )}
              </div>
            </div>

            {/* Actions */}
            {actions && (
              <div className="flex-shrink-0 w-full sm:w-auto overflow-x-auto">
                <div className="flex items-center flex-row sm:flex-row gap-2 sm:gap-3">
                  {isRefresh && (
                    <div className="flex gap-3">
                      <Tooltip
                        content="Refresh"
                        className="text-gray-700 text-xs"
                        showArrow={true}
                        closeDelay={100}
                      >
                        <IconButton onClick={handleRefresh} variant="ghost">
                          <RefreshCcw className="size-4" />
                        </IconButton>
                      </Tooltip>
                    </div>
                  )}
                  {Array.isArray(actions)
                    ? actions.map((action, idx) =>
                        React.cloneElement(action, {
                          className: ` ${action.props.className || ""}`,
                        })
                      )
                    : React.cloneElement(actions, {
                        className: ` ${actions.props.className || ""}`,
                      })}
                </div>
              </div>
            )}
          </div>
        </motion.header>
      )}
      {/* Main Content */}
      <motion.main
        initial={{ y: 10, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.3, delay: 0.1 }}
        className="flex-1 py-3 sm:py-4 lg:py-6 bg-gray-50 dark:bg-gray-900"
      >
        <div className="max-w-7xl mx-auto">{children}</div>
      </motion.main>
    </div>
  );
};

export default ListLayout;
