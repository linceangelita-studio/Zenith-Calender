import React, { useState } from "react";
import { format } from "date-fns";
import { X, Clock, Calendar, Type, AlignLeft, Bell, Repeat } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { db, type CalendarEvent } from "../lib/db";
import { cn } from "../lib/utils";

interface EventModalProps {
  isOpen: boolean;
  onClose: () => void;
  onRefresh: () => void;
  eventToEdit?: CalendarEvent | null;
}

export function EventModal({ isOpen, onClose, onRefresh, eventToEdit }: EventModalProps) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [startDate, setStartDate] = useState(format(new Date(), "yyyy-MM-dd"));
  const [startTime, setStartTime] = useState(format(new Date(), "HH:mm"));
  const [endDate, setEndDate] = useState(format(new Date(), "yyyy-MM-dd"));
  const [endTime, setEndTime] = useState(format(addHours(new Date(), 1), "HH:mm"));
  const [recurrence, setRecurrence] = useState("none");
  const [reminder, setReminder] = useState("15");

  React.useEffect(() => {
    if (eventToEdit) {
      setTitle(eventToEdit.title);
      setDescription(eventToEdit.description || "");
      setStartDate(format(new Date(eventToEdit.start), "yyyy-MM-dd"));
      setStartTime(format(new Date(eventToEdit.start), "HH:mm"));
      setEndDate(format(new Date(eventToEdit.end), "yyyy-MM-dd"));
      setEndTime(format(new Date(eventToEdit.end), "HH:mm"));
      setRecurrence(eventToEdit.recurrence || "none");
      setReminder(String(eventToEdit.reminderMinutes || "15"));
    } else {
      resetForm();
    }
  }, [eventToEdit, isOpen]);

  function addHours(date: Date, h: number) {
    const d = new Date(date);
    d.setHours(d.getHours() + h);
    return d;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    const start = new Date(`${startDate}T${startTime}`);
    const end = new Date(`${endDate}T${endTime}`);

    const eventData: CalendarEvent = {
      title,
      description,
      start,
      end,
      allDay: false,
      color: "#141414",
      recurrence: recurrence === "none" ? undefined : recurrence,
      reminderMinutes: parseInt(reminder),
      createdAt: eventToEdit?.createdAt || new Date(),
      updatedAt: new Date(),
    };

    try {
      if (eventToEdit?.id) {
        await db.events.update(eventToEdit.id, eventData);
      } else {
        await db.events.add(eventData);
      }
      
      // Request Notification if it's new
      if ("Notification" in window && Notification.permission !== "granted") {
        await Notification.requestPermission();
      }

      onRefresh();
      onClose();
    } catch (error) {
      console.error("Failed to save event:", error);
    }
  };

  const resetForm = () => {
    setTitle("");
    setDescription("");
    setStartDate(format(new Date(), "yyyy-MM-dd"));
    setStartTime(format(new Date(), "HH:mm"));
    setEndDate(format(new Date(), "yyyy-MM-dd"));
    setEndTime(format(addHours(new Date(), 1), "HH:mm"));
    setRecurrence("none");
    setReminder("15");
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-[#141414]/40 backdrop-blur-sm"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            className="relative w-full max-w-lg bg-white shadow-2xl overflow-hidden flex flex-col h-full md:h-auto max-h-[90vh]"
          >
            <div className="p-6 border-b border-[#141414]/10 flex justify-between items-center bg-[#F5F5F0]">
               <h2 className="text-xl font-serif italic uppercase tracking-tight">
                {eventToEdit ? "Update Anchor" : "New Appointment"}
               </h2>
               <button type="button" onClick={onClose} className="p-2 hover:bg-[#141414]/5 rounded-full"><X size={20} /></button>
            </div>

            <form onSubmit={handleSubmit} className="p-8 space-y-6 overflow-y-auto">
              <div className="space-y-4">
                <div className="flex items-start gap-4">
                  <Type className="mt-2 text-[#141414]/30" size={20} />
                  <input 
                    required
                    autoFocus
                    placeholder="Event Title"
                    className="flex-1 text-2xl font-serif italic outline-none border-b border-transparent focus:border-[#141414]/10 py-1 transition-all"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                  />
                </div>

                <div className="flex items-start gap-4">
                  <Calendar className="mt-1 text-[#141414]/30" size={20} />
                  <div className="flex-1 grid grid-cols-2 gap-4">
                    <input 
                      type="date" 
                      className="bg-[#141414]/5 px-3 py-2 text-sm outline-none font-mono"
                      value={startDate}
                      onChange={(e) => setStartDate(e.target.value)}
                    />
                    <input 
                      type="time" 
                      className="bg-[#141414]/5 px-3 py-2 text-sm outline-none font-mono"
                      value={startTime}
                      onChange={(e) => setStartTime(e.target.value)}
                    />
                  </div>
                </div>

                <div className="flex items-start gap-4">
                  <Clock className="mt-1 text-[#141414]/30" size={20} />
                  <div className="flex-1 grid grid-cols-2 gap-4">
                    <input 
                      type="date" 
                      className="bg-[#141414]/5 px-3 py-2 text-sm outline-none font-mono"
                      value={endDate}
                      onChange={(e) => setEndDate(e.target.value)}
                    />
                    <input 
                      type="time" 
                      className="bg-[#141414]/5 px-3 py-2 text-sm outline-none font-mono"
                      value={endTime}
                      onChange={(e) => setEndTime(e.target.value)}
                    />
                  </div>
                </div>

                <div className="flex items-start gap-4">
                  <Bell className="mt-1 text-[#141414]/30" size={20} />
                  <select 
                    className="flex-1 bg-[#141414]/5 px-3 py-2 text-sm outline-none font-sans appearance-none"
                    value={reminder}
                    onChange={(e) => setReminder(e.target.value)}
                  >
                    <option value="0">At time of event</option>
                    <option value="5">5 minutes before</option>
                    <option value="15">15 minutes before</option>
                    <option value="30">30 minutes before</option>
                    <option value="60">1 hour before</option>
                  </select>
                </div>

                <div className="flex items-start gap-4">
                  <Repeat className="mt-1 text-[#141414]/30" size={20} />
                  <select 
                    className="flex-1 bg-[#141414]/5 px-3 py-2 text-sm outline-none font-sans appearance-none"
                    value={recurrence}
                    onChange={(e) => setRecurrence(e.target.value)}
                  >
                    <option value="none">Does not repeat</option>
                    <option value="FREQ=DAILY">Daily</option>
                    <option value="FREQ=WEEKLY">Weekly</option>
                    <option value="FREQ=MONTHLY">Monthly</option>
                  </select>
                </div>

                <div className="flex items-start gap-4">
                  <AlignLeft className="mt-1 text-[#141414]/30" size={20} />
                  <textarea 
                    placeholder="Description"
                    rows={4}
                    className="flex-1 bg-[#141414]/5 p-4 text-sm outline-none resize-none"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                  />
                </div>
              </div>

              <div className="pt-6 border-t border-[#141414]/10 flex gap-4">
                <button 
                  type="button"
                  onClick={onClose}
                  className="flex-1 py-4 text-xs font-mono uppercase tracking-widest text-[#141414]/50 hover:text-[#141414] transition-colors"
                >
                  Cancel
                </button>
                <button 
                  type="submit"
                  className="flex-[2] py-4 bg-[#141414] text-white text-xs font-mono uppercase tracking-widest hover:bg-[#141414]/90 transition-all font-bold"
                >
                  {eventToEdit ? "Sync Changes" : "Create Anchor"}
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
