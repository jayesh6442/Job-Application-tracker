"use client";

import { useEffect, useState } from "react";
import {
  Bell,
  Plus,
  Calendar,
  CheckCircle2,
  Trash2,
  Clock,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { remindersApi, applicationsApi } from "@/lib/api";

interface Reminder {
  id: string;
  message: string;
  reminder_date: string;
  is_sent: boolean;
  application_id: string | null;
  application?: {
    company: string;
    position: string;
  };
}

interface Application {
  id: string;
  company: string;
  position: string;
}

export default function RemindersPage() {
  const [reminders, setReminders] = useState<Reminder[]>([]);
  const [applications, setApplications] = useState<Application[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const [newReminder, setNewReminder] = useState({
    message: "",
    reminderDate: "",
    applicationId: "",
  });

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    try {
      const [remindersRes, appsRes] = await Promise.all([
        remindersApi.getAll(),
        applicationsApi.getAll({ limit: 100 }),
      ]);

      if (remindersRes.success) {
        setReminders(remindersRes.data);
      }
      if (appsRes.success) {
        setApplications(appsRes.data.applications);
      }
    } catch (error) {
      console.error("Failed to load data:", error);
    } finally {
      setIsLoading(false);
    }
  }

  // Convert local datetime to UTC ISO string
  function toUTCISOString(localDateTime: string): string {
    // localDateTime is in format "2024-01-15T14:30" (local time)
    const localDate = new Date(localDateTime);
    return localDate.toISOString();
  }

  async function handleCreateReminder(e: React.FormEvent) {
    e.preventDefault();
    if (!newReminder.applicationId) {
      alert("Please select an application");
      return;
    }

    if (!newReminder.reminderDate) {
      alert("Please select a date and time");
      return;
    }

    try {
      // Convert to UTC ISO string for the API
      const utcDateTime = toUTCISOString(newReminder.reminderDate);

      await remindersApi.create(newReminder.applicationId, {
        message: newReminder.message,
        reminderDate: utcDateTime,
      });

      setIsModalOpen(false);
      setNewReminder({
        message: "",
        reminderDate: "",
        applicationId: "",
      });
      loadData();
    } catch (error: any) {
      console.error("Failed to create reminder:", error);
      alert(
        error.message ||
          "Failed to create reminder. Please check the date is in the future.",
      );
    }
  }

  async function handleDeleteReminder(id: string) {
    try {
      await remindersApi.delete(id);
      loadData();
    } catch (error) {
      console.error("Failed to delete reminder:", error);
    }
  }

  const upcomingReminders = reminders.filter(
    (r) => !r.is_sent && new Date(r.reminder_date) >= new Date(),
  );
  const pastReminders = reminders.filter(
    (r) => r.is_sent || new Date(r.reminder_date) < new Date(),
  );

  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString("en-US", {
      weekday: "short",
      month: "short",
      day: "numeric",
    });
  };

  const formatTime = (date: string) => {
    return new Date(date).toLocaleTimeString("en-US", {
      hour: "numeric",
      minute: "2-digit",
    });
  };

  const isOverdue = (date: string) => new Date(date) < new Date();

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-zinc-900">Reminders</h1>
          <p className="text-zinc-500 mt-1">Never miss a follow-up</p>
        </div>
        <Button onClick={() => setIsModalOpen(true)} className="gap-2">
          <Plus className="w-4 h-4" />
          Add Reminder
        </Button>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center h-64">
          <div className="w-8 h-8 border-4 border-zinc-200 border-t-zinc-900 rounded-full animate-spin" />
        </div>
      ) : reminders.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-16">
            <Bell className="w-16 h-16 text-zinc-300 mb-4" />
            <h3 className="text-lg font-semibold text-zinc-900 mb-2">
              No reminders yet
            </h3>
            <p className="text-zinc-500 mb-4">
              Set reminders to stay on top of your job search.
            </p>
            <Button onClick={() => setIsModalOpen(true)}>
              <Plus className="w-4 h-4 mr-2" />
              Create Your First Reminder
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-6">
          {upcomingReminders.length > 0 && (
            <div>
              <h2 className="text-lg font-semibold text-zinc-900 mb-4 flex items-center gap-2">
                <Clock className="w-5 h-5" />
                Upcoming ({upcomingReminders.length})
              </h2>
              <div className="grid gap-3">
                {upcomingReminders.map((reminder) => (
                  <Card
                    key={reminder.id}
                    className={
                      isOverdue(reminder.reminder_date)
                        ? "border-red-200 bg-red-50"
                        : ""
                    }
                  >
                    <CardContent className="p-4">
                      <div className="flex items-start justify-between">
                        <div className="flex items-start gap-3">
                          <div
                            className={`w-5 h-5 mt-0.5 ${isOverdue(reminder.reminder_date) ? "text-red-500" : "text-amber-500"}`}
                          >
                            <Clock className="w-5 h-5" />
                          </div>
                          <div>
                            <p className="font-medium text-zinc-900">
                              {reminder.message}
                            </p>
                            <div className="flex items-center gap-3 mt-2 text-sm text-zinc-500">
                              <span className="flex items-center gap-1">
                                <Calendar className="w-4 h-4" />
                                {formatDate(reminder.reminder_date)}
                              </span>
                              <span className="flex items-center gap-1">
                                <Clock className="w-4 h-4" />
                                {formatTime(reminder.reminder_date)}
                              </span>
                              {reminder.application && (
                                <Badge variant="secondary" className="text-xs">
                                  {reminder.application.company}
                                </Badge>
                              )}
                            </div>
                          </div>
                        </div>
                        <button
                          onClick={() => handleDeleteReminder(reminder.id)}
                          className="p-2 text-zinc-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          )}

          {pastReminders.length > 0 && (
            <div>
              <h2 className="text-lg font-semibold text-zinc-900 mb-4 flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5" />
                Past ({pastReminders.length})
              </h2>
              <div className="grid gap-3">
                {pastReminders.map((reminder) => (
                  <Card key={reminder.id} className="opacity-60">
                    <CardContent className="p-4">
                      <div className="flex items-start justify-between">
                        <div className="flex items-start gap-3">
                          <div className="w-5 h-5 mt-0.5 text-zinc-400">
                            <CheckCircle2 className="w-5 h-5" />
                          </div>
                          <div>
                            <p className="font-medium text-zinc-900 line-through">
                              {reminder.message}
                            </p>
                            <div className="flex items-center gap-3 mt-2 text-sm text-zinc-500">
                              <span className="flex items-center gap-1">
                                <Calendar className="w-4 h-4" />
                                {formatDate(reminder.reminder_date)}
                              </span>
                            </div>
                          </div>
                        </div>
                        <button
                          onClick={() => handleDeleteReminder(reminder.id)}
                          className="p-2 text-zinc-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Add Reminder</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleCreateReminder} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="message">Message *</Label>
              <Textarea
                id="message"
                value={newReminder.message}
                onChange={(e) =>
                  setNewReminder({ ...newReminder, message: e.target.value })
                }
                required
                placeholder="e.g., Follow up on application"
                rows={3}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="reminderDate">Date & Time *</Label>
              <Input
                id="reminderDate"
                type="datetime-local"
                value={newReminder.reminderDate}
                onChange={(e) =>
                  setNewReminder({
                    ...newReminder,
                    reminderDate: e.target.value,
                  })
                }
                required
              />
              <p className="text-xs text-zinc-500">
                Select a date and time in the future
              </p>
            </div>
            <div className="space-y-2">
              <Label htmlFor="application">Application *</Label>
              <select
                id="application"
                value={newReminder.applicationId}
                onChange={(e) =>
                  setNewReminder({
                    ...newReminder,
                    applicationId: e.target.value,
                  })
                }
                required
                className="flex h-10 w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900"
              >
                <option value="">Select an application...</option>
                {applications.map((app) => (
                  <option key={app.id} value={app.id}>
                    {app.company} - {app.position}
                  </option>
                ))}
              </select>
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsModalOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit">Create Reminder</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
