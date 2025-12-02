"use client";

import React, { useState, useEffect } from "react";
import { OrganizationChart, RCNode } from "@ant-design/graphs";
import {
  Modal,
  ModalContent,
  ModalHeader,
  ModalBody,
  Button,
} from "@heroui/react";

const { OrganizationChartNode } = RCNode;

export default function OrganogramPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showFullscreen, setShowFullscreen] = useState(false);

  useEffect(() => {
    fetch("/api/organogram/graph")
      .then((res) => res.json())
      .then((result) => {
        if (result.success) {
          setData(result.data);
        } else {
          setError(result.message || "Failed to fetch data");
        }
      })
      .catch((err) => {
        setError(err.message);
      })
      .finally(() => {
        setLoading(false);
      });
  }, []);

  const toggleFullscreen = () => {
    setShowFullscreen(!showFullscreen);
  };

  const options = {
    padding: [10, 5, 5, 30],
    autoFit: "view",
    data,
    zoom: 1.2,
    node: {
      style: {
        component: (d) => {
          const { name, position, status } = d.data || {};
          const isActive = d.states?.includes("active");
          return (
            <OrganizationChartNode
              name={name}
              position={position}
              status={status}
              isActive={isActive}
            />
          );
        },
        size: [175, 65],
      },
    },
    edge: {
      style: {
        radius: 16,
        lineWidth: 2,
        endArrow: true,
      },
    },
    layout: {
      type: "antv-dagre",
      ranksep: 40,
      nodesep: 2,
    },
    transforms: (prev) => [
      ...prev.filter(
        (transform) => transform.type !== "collapse-expand-react-node"
      ),
      {
        ...prev.find(
          (transform) => transform.type === "collapse-expand-react-node"
        ),
        enable: true,
        iconOffsetY: 24,
      },
    ],
  };
  if (loading) return <div>Loading...</div>;
  if (error) return <div>Error: {error}</div>;

  return (
    <div className="">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">Organization Chart</h1>
        <button
          onClick={toggleFullscreen}
          className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
        >
          {showFullscreen ? "Exit Fullscreen" : "View"}
        </button>
      </div>
      <div
        className=""  
        style={{ minHeight: "600px" }}
      >
        <OrganizationChart {...options} />
      </div>

      {/* Fullscreen Modal */}
      <Modal
        isOpen={showFullscreen}
        onOpenChange={toggleFullscreen}
        size="full"
        scrollBehavior="inside"
        className="h-screen w-screen"
        classNames={{
          wrapper: "h-screen w-screen",
          base: "h-screen w-screen",
          body: "h-full",
        }}
      >
        <ModalContent className="h-screen w-screen">
          <ModalHeader className="flex flex-col gap-1">
            Organization Chart - Full View
          </ModalHeader>
          <ModalBody className="h-[calc(100vh-80px)] overflow-auto">
            <OrganizationChart
              {...options}
              width={window.innerWidth - 40}
              height={window.innerHeight - 120}
            />
          </ModalBody>
        </ModalContent>
      </Modal>
    </div>
  );
}
