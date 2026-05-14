/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from "react";
import { 
  format, 
  addMonths, 
  subMonths, 
  startOfMonth, 
  endOfMonth, 
  startOfWeek, 
  endOfWeek, 
  addDays, 
  isSameMonth, 
  isSameDay, 
  eachDayOfInterval,
  startOfMinute
} from "date-fns";
import { 
  Calendar as CalendarIcon, 
  ChevronLeft, 
  ChevronRight, 
  Plus, 
  Clock, 
  Menu,
  Settings,
  Bell,
  Search,
  List as ListIcon,
  LayoutGrid,
  Trash2,
  Edit2,
  Columns,
  Smartphone,
  Monitor
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { RRule } from "rrule";
import { db, type CalendarEvent } from "./lib/db";
import { cn } from "./lib/utils";
import { EventModal } from "./components/EventModal";
import { InstallModal } from "./components/InstallModal";

// PWA Registration and Push Subscription
const registerSW = async () => {
  if ("serviceWorker" in navigator) {
    try {
      const registration = await navigator.serviceWorker.register("/sw.js");
      console.log("SW registered:", registration);

      // Simple subscription check
      const permission = await Notification.requestPermission();
      if (permission === 'granted') {
        const configReq = await fetch('/api/config');
        const { vapidPublicKey } = await configReq.json();

        if (vapidPublicKey) {
           const subscription = await registration.pushManager.subscribe({
             userVisibleOnly: true,
             applicationServerKey: vapidPublicKey
           });

           await fetch('/api/subscribe', {
             method: 'POST',
             headers: { 'Content-Type': 'application/json' },
             body: JSON.stringify(subscription)
           });
        }
      }
    } catch (error) {
      console.error("SW/Push registration failed:", error);
    }
  }
};

export default function App() {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [view, setView] = useState<"month" | "week" | "day" | "agenda">("month");
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isInstallModalOpen, setIsInstallModalOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<CalendarEvent | null>(null);
  const [selectedDayEvents, setSelectedDayEvents] = useState<{ day: Date, events: CalendarEvent[] } | null>(null);

  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);

  useEffect(() => {
    registerSW();
    loadEvents();
    
    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
    });

    // Simple internal reminder engine
    const interval = setInterval(checkReminders, 60000); // Check every minute
    return () => clearInterval(interval);
  }, []);

  const loadEvents = async () => {
    const allEvents = await db.events.toArray();
    if (allEvents.length === 0) {
      const today = new Date();
      const seedEvents: CalendarEvent[] = [
        {
          title: "System Initialization",
          description: "Initial check of the Zenith Scheduler PWA capabilities.",
          start: new Date(today.setHours(9, 0, 0, 0)),
          end: new Date(today.setHours(10, 0, 0, 0)),
          allDay: false,
          color: "#141414",
          reminderMinutes: 15,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
        {
          title: "Design Review",
          description: "Reviewing the Recipe 9 calendar aesthetic implementation.",
          start: new Date(addDays(new Date(), 1).setHours(14, 0, 0, 0)),
          end: new Date(addDays(new Date(), 1).setHours(15, 30, 0, 0)),
          allDay: false,
          color: "#141414",
          reminderMinutes: 30,
          createdAt: new Date(),
          updatedAt: new Date(),
        }
      ];
      await db.events.bulkAdd(seedEvents);
      setEvents(seedEvents);
    } else {
      setEvents(allEvents);
    }
  };

  const checkReminders = async () => {
    const allEvents = await db.events.toArray();
    const now = new Date();
    
    allEvents.forEach(event => {
      const start = new Date(event.start);
      const reminderMinutes = event.reminderMinutes ?? 0;
      const reminderTime = new Date(start.getTime() - (reminderMinutes * 60000));
      
      // If reminder time is now (within 1 min)
      if (Math.abs(reminderTime.getTime() - now.getTime()) < 60000) {
        if ("Notification" in window && Notification.permission === "granted") {
          const notification = new Notification(`Reminder: ${event.title}`, {
            body: `Starting in ${reminderMinutes} minutes`,
            icon: 'https://cdn-icons-png.flaticon.com/512/3652/3652191.png'
          });
          notification.onclick = () => {
            window.focus();
            notification.close();
          };
        }
      }
    });
  };

  const nextMonth = () => {
    if (view === "week") {
      setCurrentDate(addDays(currentDate, 7));
    } else {
      setCurrentDate(addMonths(currentDate, 1));
    }
  };
  
  const prevMonth = () => {
    if (view === "week") {
      setCurrentDate(addDays(currentDate, -7));
    } else {
      setCurrentDate(subMonths(currentDate, 1));
    }
  };

  const handleEditEvent = (event: CalendarEvent) => {
    setEditingEvent(event);
    setIsModalOpen(true);
  };

  const handleDeleteEvent = async (id: number) => {
    if (confirm("Are you sure you want to delete this event?")) {
      await db.events.delete(id);
      loadEvents();
      if (selectedDayEvents) {
        setSelectedDayEvents({
          ...selectedDayEvents,
          events: selectedDayEvents.events.filter(e => e.id !== id)
        });
      }
    }
  };

  return (
    <div className="flex h-screen bg-[#F5F5F0] text-[#141414] font-sans overflow-hidden">
      <EventModal 
        isOpen={isModalOpen} 
        onClose={() => {
          setIsModalOpen(false);
          setEditingEvent(null);
        }} 
        onRefresh={loadEvents}
        eventToEdit={editingEvent}
      />

      <InstallModal 
        isOpen={isInstallModalOpen} 
        onClose={() => setIsInstallModalOpen(false)} 
      />

      {/* Day Detail Sidebar/Overlay */}
      <AnimatePresence>
        {selectedDayEvents && (
          <motion.div 
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            className="fixed inset-y-0 right-0 w-full max-w-md bg-white shadow-2xl z-40 flex flex-col border-l border-[#141414]/10"
          >
            <div className="p-6 border-b border-[#141414]/10 flex justify-between items-center bg-[#F5F5F0]">
              <div>
                <h2 className="text-2xl font-serif italic">{format(selectedDayEvents.day, "EEEE")}</h2>
                <p className="text-xs font-mono uppercase tracking-widest text-[#141414]/40">{format(selectedDayEvents.day, "MMMM d, yyyy")}</p>
              </div>
              <button onClick={() => setSelectedDayEvents(null)} className="p-2 hover:bg-[#141414]/5 rounded-full"><Plus className="rotate-45" size={24} /></button>
            </div>
            <div className="flex-1 overflow-auto p-6 space-y-4">
              {selectedDayEvents.events.length === 0 ? (
                <p className="text-sm italic text-[#141414]/40 text-center py-12">No events scheduled for this day.</p>
              ) : (
                selectedDayEvents.events.map((event) => (
                  <div key={event.id} className="p-4 border border-[#141414]/5 bg-[#141414]/[0.02] flex justify-between items-start group">
                    <div>
                      <h4 className="font-medium">{event.title}</h4>
                      <p className="text-xs text-[#141414]/50 mt-1 flex items-center gap-1">
                        <Clock size={12} /> {format(new Date(event.start), "h:mm a")}
                      </p>
                      {event.description && <p className="text-xs mt-2 text-[#141414]/70">{event.description}</p>}
                    </div>
                    <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button onClick={() => handleEditEvent(event)} className="p-1.5 hover:bg-[#141414]/5 text-[#141414]/60"><Edit2 size={14} /></button>
                      <button onClick={() => event.id && handleDeleteEvent(event.id)} className="p-1.5 hover:bg-red-50 text-red-600"><Trash2 size={14} /></button>
                    </div>
                  </div>
                ))
              )}
            </div>
            <div className="p-6 border-t border-[#141414]/10">
              <button 
                onClick={() => {
                  setIsModalOpen(true);
                  // We could pass the selected day here to pre-fill the modal
                }}
                className="w-full py-4 bg-[#141414] text-white text-xs font-mono uppercase tracking-widest hover:bg-[#141414]/90 transition-all font-bold"
              >
                Add Event
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Sidebar - Technical Grid Style */}
      <motion.aside 
        initial={false}
        animate={{ width: isSidebarOpen ? 280 : 0, opacity: isSidebarOpen ? 1 : 0 }}
        className="bg-white border-r border-[#141414]/10 overflow-hidden hidden md:flex flex-col"
      >
        <div className="p-6 border-b border-[#141414]/10 h-20 flex items-center shrink-0">
          <CalendarIcon className="mr-3 w-6 h-6" />
          <h1 className="font-bold text-xl tracking-tight uppercase">Zenith</h1>
        </div>

        <div className="p-6 flex-1">
          <button 
            onClick={() => setIsModalOpen(true)}
            className="w-full py-4 bg-[#141414] text-[#F5F5F0] rounded-none flex items-center justify-center gap-2 hover:bg-[#141414]/90 transition-all font-medium uppercase tracking-widest text-xs"
          >
            <Plus size={16} /> New Event
          </button>

          <nav className="mt-12 space-y-2">
            {[
              { id: "month", label: "Monthly", icon: LayoutGrid },
              { id: "week", label: "Weekly", icon: Columns },
              { id: "agenda", label: "Agenda", icon: ListIcon },
            ].map((item) => (
              <button
                key={item.id}
                onClick={() => setView(item.id as any)}
                className={cn(
                  "w-full flex items-center gap-3 px-4 py-3 text-sm font-medium transition-colors border-l-2",
                  view === item.id 
                    ? "bg-[#141414]/5 border-[#141414]" 
                    : "border-transparent text-[#141414]/50 hover:bg-[#141414]/5"
                )}
              >
                <item.icon size={18} />
                {item.label}
              </button>
            ))}

            <button
              onClick={async () => {
                if (deferredPrompt) {
                  deferredPrompt.prompt();
                  const { outcome } = await deferredPrompt.userChoice;
                  if (outcome === 'accepted') {
                    setDeferredPrompt(null);
                  }
                } else {
                  setIsInstallModalOpen(true);
                }
              }}
              className="w-full flex items-center gap-3 px-4 py-3 text-sm font-medium transition-colors border-l-2 border-transparent text-[#141414]/50 hover:bg-[#141414]/5 group"
            >
              <Smartphone size={18} className="group-hover:scale-110 transition-transform" />
              {deferredPrompt ? 'Quick Install' : 'Install Zenith'}
            </button>
          </nav>

          {/* Mini Stats / Technical recipe element */}
          <div className="mt-auto pt-12 space-y-4">
             <button 
              onClick={async () => {
                const res = await fetch("/api/notify", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ title: "Zenith Test", body: "Direct Push Active" })
                });
                if (!res.ok) alert("Push failed. Ensure notifications are allowed.");
              }}
              className="w-full flex items-center justify-center gap-2 py-2 border border-[#141414]/20 text-[10px] font-mono uppercase tracking-widest hover:bg-[#141414] hover:text-white transition-all shadow-sm"
             >
                <Bell size={12} /> Send Test Push
             </button>

             <button 
              onClick={async () => {
                const res = await fetch("/api/notify-email", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ 
                    title: "Zenith Schedule Alert", 
                    body: "Simulated email notification for your upcoming task.",
                    email: "user@example.com"
                  })
                });
                alert("Simulated Email notification sent! Check server console logs.");
              }}
              className="w-full flex items-center justify-center gap-2 py-2 border border-[#141414]/20 text-[10px] font-mono uppercase tracking-widest hover:bg-[#141414] hover:text-white transition-all shadow-sm"
             >
                <Clock size={12} /> Simulate Email
             </button>

             <div className="border-t border-[#141414]/10 pt-4">
                <div className="text-[10px] font-mono text-[#141414]/40 uppercase tracking-widest">
                   Stats / System Ready
                </div>
                <div className="flex justify-between items-end mt-2">
                   <span className="text-4xl font-serif italic text-[#141414]/80">{events.length}</span>
                   <span className="text-[10px] font-mono mb-1">Scheduled Events</span>
                </div>
             </div>
          </div>
        </div>
      </motion.aside>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col h-full overflow-hidden relative">
        {/* Header */}
        <header className="h-20 bg-white border-b border-[#141414]/10 px-6 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-4">
            <button 
              onClick={() => setIsSidebarOpen(!isSidebarOpen)}
              className="p-2 hover:bg-[#141414]/5 transition-colors hidden md:block"
            >
              <Menu size={20} />
            </button>
            
            <div className="flex items-center gap-2">
              <span className="text-2xl font-serif italic mr-4">
                {view === "week" 
                  ? `Week of ${format(startOfWeek(currentDate), "MMM d, yyyy")}` 
                  : format(currentDate, "MMMM yyyy")}
              </span>
              <div className="flex gap-1">
                <button onClick={prevMonth} className="p-2 hover:bg-[#141414]/5 rounded-full"><ChevronLeft size={20} /></button>
                <button onClick={nextMonth} className="p-2 hover:bg-[#141414]/5 rounded-full"><ChevronRight size={20} /></button>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="relative hidden lg:block">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-[#141414]/30" size={16} />
              <input 
                type="text" 
                placeholder="Search events..." 
                className="pl-10 pr-4 py-2 bg-[#141414]/5 border-none text-sm placeholder:text-[#141414]/30 w-64 focus:ring-1 ring-[#141414]/20 outline-none"
              />
            </div>
            <button className="relative p-2 hover:bg-[#141414]/5 rounded-full">
              <Bell size={20} />
              <span className="absolute top-2 right-2 w-2 h-2 bg-[#F27D26] rounded-full border-2 border-white"></span>
            </button>
            <button className="w-8 h-8 bg-[#141414] rounded-full flex items-center justify-center text-[#F5F5F0] text-xs font-bold">
              LA
            </button>
          </div>
        </header>

        {/* Content View */}
        <div className="flex-1 overflow-auto p-4 md:p-8">
          <AnimatePresence mode="wait">
            <motion.div
              key={view + currentDate.toISOString()}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
              className="h-full"
            >
              {view === "month" && (
                <MonthView 
                  currentDate={currentDate} 
                  events={events} 
                  onDayClick={(day, dayEvents) => setSelectedDayEvents({ day, events: dayEvents })}
                />
              )}
              {view === "week" && (
                <WeekView 
                  currentDate={currentDate} 
                  events={events} 
                  onDayClick={(day, dayEvents) => setSelectedDayEvents({ day, events: dayEvents })}
                  onEditEvent={handleEditEvent}
                />
              )}
              {view === "agenda" && <AgendaView currentDate={currentDate} events={events} />}
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Floating Action Button (Mobile) */}
        {!isSidebarOpen || window.innerWidth < 768 ? (
          <button className="md:hidden fixed bottom-8 right-8 w-14 h-14 bg-[#141414] text-white rounded-full flex items-center justify-center shadow-2xl z-50">
            <Plus size={24} />
          </button>
        ) : null}
      </main>
    </div>
  );
}

function MonthView({ currentDate, events, onDayClick }: { currentDate: Date, events: CalendarEvent[], onDayClick: (day: Date, dayEvents: CalendarEvent[]) => void }) {
  const monthStart = startOfMonth(currentDate);
  const monthEnd = endOfMonth(monthStart);
  const startDate = startOfWeek(monthStart);
  const endDate = endOfWeek(monthEnd);

  const days = eachDayOfInterval({ start: startDate, end: endDate });

  // Expand recurring events for the current interval
  const expandedEvents = events.flatMap(event => {
    if (!event.recurrence) return [event];
    
    try {
      const rule = RRule.fromString(event.recurrence);
      const occurrences = rule.between(startDate, endDate, true);
      
      return occurrences.map(occ => {
        const duration = new Date(event.end).getTime() - new Date(event.start).getTime();
        return {
          ...event,
          start: occ,
          end: new Date(occ.getTime() + duration)
        };
      });
    } catch (e) {
      console.error("Invalid RRULE:", event.recurrence);
      return [event];
    }
  });

  return (
    <div className="h-full flex flex-col">
       {/* Days of week header */}
       <div className="grid grid-cols-7 mb-4">
          {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
            <div key={day} className="text-[10px] font-mono text-[#141414]/40 uppercase tracking-widest text-center">
              {day}
            </div>
          ))}
       </div>

       {/* Grid */}
       <div className="grid grid-cols-7 gap-px bg-[#141414]/10 border border-[#141414]/10 flex-1 min-h-[600px]">
          {days.map((day, i) => {
            const dayEvents = expandedEvents.filter(e => isSameDay(new Date(e.start), day));
            const isCurrentMonth = isSameMonth(day, monthStart);
            const isToday = isSameDay(day, new Date());

            return (
              <div 
                key={i} 
                onClick={() => onDayClick(day, dayEvents)}
                className={cn(
                  "bg-white p-2 md:p-4 flex flex-col gap-2 min-h-[100px] transition-colors relative group cursor-pointer hover:bg-[#141414]/[0.03]",
                  !isCurrentMonth && "bg-[#141414]/[0.02]",
                  isToday && "bg-[#F27D26]/5"
                )}
              >
                {/* Recipe 9 inspired oversized numbers for anchors */}
                <div className="flex justify-between items-start">
                  <span className={cn(
                    "text-sm font-mono transition-all",
                    !isCurrentMonth && "opacity-20",
                    isToday && "text-[#F27D26] font-bold"
                  )}>
                    {format(day, "d")}
                  </span>
                  
                  {isToday && (
                    <span className="text-[10px] bg-[#F27D26] text-white px-1.5 py-0.5 font-mono uppercase tracking-tighter">
                      Today
                    </span>
                  )}
                </div>

                <div className="flex-1 space-y-1 overflow-hidden pointer-events-none">
                  {dayEvents.slice(0, 3).map((event, idx) => (
                    <div 
                      key={idx}
                      className="text-[10px] md:text-xs truncate px-2 py-1 bg-[#141414] text-white rounded-none cursor-pointer hover:bg-[#141414]/80 transition-colors"
                      title={event.title}
                    >
                      {format(new Date(event.start), "HH:mm")} {event.title}
                    </div>
                  ))}
                  {dayEvents.length > 3 && (
                    <div className="text-[10px] font-mono text-[#141414]/40 pl-2">
                      + {dayEvents.length - 3} more
                    </div>
                  )}
                </div>
              </div>
            );
          })}
       </div>
    </div>
  );
}

function WeekView({ currentDate, events, onDayClick, onEditEvent }: { currentDate: Date, events: CalendarEvent[], onDayClick: (day: Date, dayEvents: CalendarEvent[]) => void, onEditEvent: (event: CalendarEvent) => void }) {
  const startDate = startOfWeek(currentDate);
  const endDate = endOfWeek(currentDate);
  const days = eachDayOfInterval({ start: startDate, end: endDate });

  const expandedEvents = events.flatMap(event => {
    if (!event.recurrence) return [event];
    try {
      const rule = RRule.fromString(event.recurrence);
      const occurrences = rule.between(startDate, endDate, true);
      return occurrences.map(occ => {
        const duration = new Date(event.end).getTime() - new Date(event.start).getTime();
        return { ...event, start: occ, end: new Date(occ.getTime() + duration) };
      });
    } catch (e) {
      return [event];
    }
  });

  return (
    <div className="h-full flex flex-col">
      <div className="grid grid-cols-8 flex-1 min-h-[600px] bg-[#141414]/10 gap-px border border-[#141414]/10">
        <div className="bg-[#F5F5F0] flex flex-col">
          <div className="h-16 border-b border-[#141414]/10" />
          {Array.from({ length: 24 }).map((_, i) => (
            <div key={i} className="flex-1 border-b border-[#141414]/5 text-[9px] font-mono p-2 text-[#141414]/40">
              {i === 0 ? '12 AM' : i < 12 ? `${i} AM` : i === 12 ? '12 PM' : `${i-12} PM`}
            </div>
          ))}
        </div>
        {days.map((day, i) => {
          const isToday = isSameDay(day, new Date());
          const dayEvents = expandedEvents.filter(e => isSameDay(new Date(e.start), day));

          return (
            <div key={i} className="bg-white flex flex-col relative group">
              <div 
                onClick={() => onDayClick(day, dayEvents)}
                className={cn(
                  "h-16 p-4 border-b border-[#141414]/10 text-center cursor-pointer hover:bg-[#141414]/[0.02]",
                  isToday && "bg-[#F27D26]/5"
                )}
              >
                <div className="text-[10px] font-mono uppercase tracking-widest text-[#141414]/40">{format(day, "EEE")}</div>
                <div className={cn("text-lg font-serif italic", isToday && "text-[#F27D26] font-bold")}>{format(day, "d")}</div>
              </div>
              <div className="flex-1 relative">
                {dayEvents.map((event, idx) => {
                  const start = new Date(event.start);
                  const top = (start.getHours() + start.getMinutes() / 60) * (100 / 24);
                  const duration = (new Date(event.end).getTime() - start.getTime()) / (1000 * 60 * 60);
                  const height = duration * (100 / 24);

                  return (
                    <div
                      key={idx}
                      onClick={(e) => {
                        e.stopPropagation();
                        onEditEvent(event);
                      }}
                      style={{ top: `${top}%`, height: `${height}%` }}
                      className="absolute inset-x-1 bg-[#141414] text-white p-1 text-[9px] overflow-hidden leading-tight cursor-pointer hover:bg-[#141414]/80 z-10"
                    >
                      <div className="font-bold truncate">{event.title}</div>
                      <div>{format(start, "HH:mm")}</div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function AgendaView({ currentDate, events }: { currentDate: Date, events: CalendarEvent[] }) {
  const monthStart = startOfMonth(currentDate);
  const monthEnd = endOfMonth(monthStart);

  // Expand recurring events for the agenda
  const expandedEvents = events.flatMap(event => {
    if (!event.recurrence) return [event];
    try {
      const rule = RRule.fromString(event.recurrence);
      const occurrences = rule.between(monthStart, addMonths(monthStart, 3), true); // Show next 3 months
      return occurrences.map(occ => {
        const duration = new Date(event.end).getTime() - new Date(event.start).getTime();
        return {
          ...event,
          start: occ,
          end: new Date(occ.getTime() + duration)
        };
      });
    } catch (e) {
      return [event];
    }
  });

  const upcomingEvents = expandedEvents
    .filter(e => new Date(e.start) >= monthStart)
    .sort((a, b) => new Date(a.start).getTime() - new Date(b.start).getTime())
    .slice(0, 50); // Limit to 50 items

  if (upcomingEvents.length === 0) {
    return (
      <div className="h-full flex flex-col items-center justify-center text-[#141414]/40">
        <Clock size={48} strokeWidth={1} />
        <p className="mt-4 font-serif italic text-lg text-center px-6">
          "Time is what we want most, but what we use worst." <br />
          <span className="text-sm not-italic mt-2 block opacity-50">— William Penn</span>
        </p>
        <button className="mt-8 px-6 py-2 border border-[#141414] text-xs uppercase tracking-widest hover:bg-[#141414] hover:text-white transition-all">
          Schedule your first event
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      {upcomingEvents.map((event, i) => (
        <div key={i} className="group flex gap-8 items-start">
          {/* Recipe 9 inspired anchoring */}
          <div className="w-24 shrink-0 text-right">
            <div className="text-4xl font-serif italic text-[#141414]/20 group-hover:text-[#141414] transition-colors leading-none">
              {format(new Date(event.start), "dd")}
            </div>
            <div className="text-[10px] font-mono uppercase tracking-widest text-[#141414]/40 mt-1">
              {format(new Date(event.start), "EEE")}
            </div>
          </div>

          <div className="flex-1 bg-white border border-[#141414]/5 p-6 hover:shadow-xl transition-shadow relative">
            <div className="flex justify-between items-start">
              <div>
                <h3 className="text-xl font-medium tracking-tight">{event.title}</h3>
                <p className="text-sm text-[#141414]/50 mt-1 flex items-center gap-1.5">
                  <Clock size={14} />
                  {format(new Date(event.start), "h:mm a")} — {format(new Date(event.end), "h:mm a")}
                </p>
              </div>
              <div className="w-3 h-3 bg-[#141414] rounded-full"></div>
            </div>
            {event.description && (
              <p className="mt-4 text-sm text-[#141414]/70 leading-relaxed border-t border-[#141414]/5 pt-4">
                {event.description}
              </p>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
