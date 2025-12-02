// components/events/EventsCalendar.jsx

"use client";

import { Calendar, momentLocalizer, Views } from "react-big-calendar";
import moment from "moment";
import "react-big-calendar/lib/css/react-big-calendar.css";
import { useCallback, useMemo, useState, useEffect } from "react";
import toast from "react-hot-toast";
import { Spinner } from "@heroui/react";

const localizer = momentLocalizer(moment);

export default function EventsCalendar({ onAddEvent, onSelectEvent }) {
  const [date, setDate] = useState(new Date());
  const [view, setView] = useState(Views.MONTH);
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchEvents = useCallback(async () => {
    try {
      setLoading(true);
      const response = await fetch("/api/events");
      const data = await response.json();

      if (data.success) {
        const transformedEvents = data.data.map((event) => ({
          ...event,
          id: event._id,
          start: new Date(event.start),
          end: new Date(event.end),
        }));
        setEvents(transformedEvents);
      } else {
        toast.error("Failed to fetch events");
      }
    } catch (error) {
      console.error("Error fetching events:", error);
      toast.error("Error loading events");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchEvents();
  }, [fetchEvents]);

  const onNavigate = useCallback((newDate) => setDate(newDate), []);

  const onView = useCallback((newView) => {
    setView(newView);
  }, []);

  const handleSelectSlot = useCallback(
    ({ start, end }) => {
      if (onAddEvent) {
        onAddEvent({ start, end });
      }
    },
    [onAddEvent]
  );

  const handleSelectEvent = useCallback(
    (event) => {
      if (onSelectEvent) {
        onSelectEvent(event);
      }
    },
    [onSelectEvent]
  );

  const views = useMemo(
    () => [Views.MONTH, Views.WEEK, Views.DAY, Views.AGENDA],
    []
  );

  const eventStyleGetter = (event) => {
    const style = {
      backgroundColor: event.color || "#3174ad",
      borderRadius: "5px",
      opacity: 0.8,
      color: "white",
      border: "0px",
      display: "block",
    };
    return { style };
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center py-12">
        <div className="flex flex-col items-center gap-3">
          <Spinner size="lg" color="primary" />
          <p className="text-gray-600 dark:text-gray-400 text-sm">
            Loading Events...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div style={{ height: "600px" }}>
      <Calendar
        localizer={localizer}
        events={events}
        startAccessor="start"
        endAccessor="end"
        style={{ height: "100%" }}
        popup
        selectable
        view={view}
        onView={onView}
        onNavigate={onNavigate}
        onSelectSlot={handleSelectSlot}
        onSelectEvent={handleSelectEvent} // ✅ this is correct
        views={views}
        date={date}
        eventPropGetter={eventStyleGetter}
      />
    </div>
  );
}
