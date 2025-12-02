// app/events/page.jsx

"use client";
import { ListLayout } from "@/components/layouts";
import { Tooltip } from "@heroui/react";
import React, { useState, useRef } from "react";
import { eventsData } from "@/utils/metaData";
import EventsCalendar from "@/components/events/EventsCalendar";
import { Plus } from "lucide-react";
import { motion } from "framer-motion";
import IconButton from "@/components/ui/IconButton";
import AddEventDrawer from "@/components/events/AddEventDrawer";
import EventDetailsDrawer from "@/components/events/EventDetailsDrawer";

const Page = () => {
  const [query, setQuery] = useState(1);
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [selectedEvent, setSelectedEvent] = useState(null); 
  const [isAddDrawerOpen, setIsAddDrawerOpen] = useState(false);
  const [isDetailsDrawerOpen, setIsDetailsDrawerOpen] = useState(false);
  const calendarRef = useRef(null);

  const handleRefresh = () => setQuery((prev) => prev + 1);

  const handleAddEvent = (slot) => {
    setSelectedSlot(slot);
    setIsAddDrawerOpen(true);
  };

  const handleSelectEvent = (event) => {
    console.log("Event clicked:", event);
    setSelectedEvent(event);
    setIsDetailsDrawerOpen(true); 
  };

  const handleEventAddedOrDeleted = () => {
    setQuery((prev) => prev + 1);
  };

  const closeAddDrawer = () => {
    setIsAddDrawerOpen(false);
    setSelectedSlot(null);
  };

  const closeDetailsDrawer = () => {
    setIsDetailsDrawerOpen(false);
    setSelectedEvent(null);
  };

  return (
    <div>
      <ListLayout
        metaData={eventsData}
        showBack={true}
        showHome={true}
        handleRefresh={handleRefresh}
        actions={
          <div className="flex gap-3 items-center">
            <motion.button>
              <Tooltip content="Add Event" position="top">
                <IconButton onClick={() => setIsAddDrawerOpen(true)} size="sm">
                  <Plus />
                </IconButton>
              </Tooltip>
            </motion.button>
          </div>
        }
      >
        <div className="space-y-4">
          <div className="max-w-7xl mx-auto">
            <EventsCalendar
              key={query}
              onAddEvent={handleAddEvent}
              onSelectEvent={handleSelectEvent} 
              ref={calendarRef}
            />
          </div>
        </div>
      </ListLayout>

      <AddEventDrawer
        isOpen={isAddDrawerOpen}
        onClose={closeAddDrawer}
        onEventAdded={handleEventAddedOrDeleted}
        selectedSlot={selectedSlot}
      />

      <EventDetailsDrawer
        isOpen={isDetailsDrawerOpen}
        onClose={closeDetailsDrawer}
        event={selectedEvent}
        onEventDeleted={handleEventAddedOrDeleted}
      />
    </div>
  );
};

export default Page;