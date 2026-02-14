"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  Briefcase,
  MapPin,
  Calendar,
  DollarSign,
  ExternalLink,
  Trash2,
  Edit,
  Plus,
  Phone,
  Video,
  Building,
  Clock,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select } from "@/components/ui/select";
import { applicationsApi, interviewsApi, contactsApi } from "@/lib/api";

interface Application {
  id: string;
  company: string;
  position: string;
  location: string | null;
  job_url: string | null;
  status: string;
  applied_date: string;
  notes: string | null;
  salary_range: string | null;
  created_at: string;
  updated_at: string;
}

interface Interview {
  id: string;
  type: string;
  scheduled_at: string;
  duration: number | null;
  location: string | null;
  notes: string | null;
  status: string;
  interviewer_name: string | null;
}

interface Contact {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  role: string | null;
  notes: string | null;
}

const statusOptions = [
  { value: "APPLIED", label: "Applied" },
  { value: "PHONE_SCREEN", label: "Phone Screen" },
  { value: "INTERVIEW", label: "Interview" },
  { value: "TECHNICAL", label: "Technical" },
  { value: "OFFER", label: "Offer" },
  { value: "REJECTED", label: "Rejected" },
  { value: "ACCEPTED", label: "Accepted" },
  { value: "WITHDRAWN", label: "Withdrawn" },
];

const statusColors: Record<string, string> = {
  APPLIED: "applied",
  PHONE_SCREEN: "phone_screen",
  INTERVIEW: "interview",
  TECHNICAL: "technical",
  OFFER: "offer",
  REJECTED: "rejected",
  ACCEPTED: "accepted",
  WITHDRAWN: "withdrawn",
};

const interviewTypeOptions = [
  { value: "PHONE", label: "Phone" },
  { value: "VIDEO", label: "Video" },
  { value: "ONSITE", label: "On-site" },
  { value: "TECHNICAL", label: "Technical" },
  { value: "FINAL", label: "Final" },
];

export default function ApplicationDetailPage() {
  const params = useParams();
  const router = useRouter();
  const [application, setApplication] = useState<Application | null>(null);
  const [interviews, setInterviews] = useState<Interview[]>([]);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isInterviewModalOpen, setIsInterviewModalOpen] = useState(false);
  const [isContactModalOpen, setIsContactModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);

  const [editData, setEditData] = useState({
    company: "",
    position: "",
    location: "",
    jobUrl: "",
    status: "",
    notes: "",
    salaryRange: "",
  });

  const [interviewData, setInterviewData] = useState({
    type: "VIDEO",
    scheduledAt: "",
    duration: 60,
    location: "",
    notes: "",
    interviewerName: "",
  });

  const [contactData, setContactData] = useState({
    name: "",
    email: "",
    phone: "",
    role: "",
    notes: "",
  });

  useEffect(() => {
    if (params.id) {
      loadApplication();
    }
  }, [params.id]);

  async function loadApplication() {
    try {
      const [appRes, interviewsRes, contactsRes] = await Promise.all([
        applicationsApi.getById(params.id as string),
        interviewsApi.getByApplication(params.id as string),
        contactsApi.getByApplication(params.id as string),
      ]);

      if (appRes.success) {
        setApplication(appRes.data);
        setEditData({
          company: appRes.data.company,
          position: appRes.data.position,
          location: appRes.data.location || "",
          jobUrl: appRes.data.job_url || "",
          status: appRes.data.status,
          notes: appRes.data.notes || "",
          salaryRange: appRes.data.salary_range || "",
        });
      }
      if (interviewsRes.success) {
        setInterviews(interviewsRes.data);
      }
      if (contactsRes.success) {
        setContacts(contactsRes.data);
      }
    } catch (error) {
      console.error("Failed to load application:", error);
    } finally {
      setIsLoading(false);
    }
  }

  async function handleUpdateApplication(e: React.FormEvent) {
    e.preventDefault();
    try {
      await applicationsApi.update(params.id as string, {
        company: editData.company,
        position: editData.position,
        location: editData.location || undefined,
        url: editData.jobUrl || undefined,
        status: editData.status,
        notes: editData.notes || undefined,
        salary: editData.salaryRange || undefined,
      });
      setIsEditModalOpen(false);
      loadApplication();
    } catch (error) {
      console.error("Failed to update application:", error);
    }
  }

  async function handleDeleteApplication() {
    try {
      await applicationsApi.delete(params.id as string);
      router.push("/dashboard/applications");
    } catch (error) {
      console.error("Failed to delete application:", error);
    }
  }

  async function handleAddInterview(e: React.FormEvent) {
    e.preventDefault();
    try {
      // Convert local datetime to UTC ISO string
      const utcDateTime = new Date(interviewData.scheduledAt).toISOString();

      await interviewsApi.create(params.id as string, {
        type: interviewData.type,
        scheduledAt: utcDateTime,
        duration: interviewData.duration,
        location: interviewData.location || undefined,
        notes: interviewData.notes || undefined,
        interviewerName: interviewData.interviewerName || undefined,
      });
      setIsInterviewModalOpen(false);
      setInterviewData({
        type: "VIDEO",
        scheduledAt: "",
        duration: 60,
        location: "",
        notes: "",
        interviewerName: "",
      });
      loadApplication();
    } catch (error) {
      console.error("Failed to add interview:", error);
    }
  }

  async function handleAddContact(e: React.FormEvent) {
    e.preventDefault();
    try {
      await contactsApi.create(params.id as string, {
        name: contactData.name,
        email: contactData.email || undefined,
        phone: contactData.phone || undefined,
        role: contactData.role || undefined,
        notes: contactData.notes || undefined,
      });
      setIsContactModalOpen(false);
      setContactData({
        name: "",
        email: "",
        phone: "",
        role: "",
        notes: "",
      });
      loadApplication();
    } catch (error) {
      console.error("Failed to add contact:", error);
    }
  }

  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  const formatDateTime = (date: string) => {
    return new Date(date).toLocaleString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
    });
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-3 border-sky-200 border-t-sky-700 rounded-full animate-spin" />
      </div>
    );
  }

  if (!application) {
    return (
      <div className="text-center py-16">
        <h2 className="text-xl font-semibold text-slate-900">
          Application not found
        </h2>
        <Link href="/applications">
          <Button className="mt-4">Back to Applications</Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center gap-4">
        <Link href="/applications">
          <Button variant="ghost" size="icon">
            <ArrowLeft className="w-5 h-5" />
          </Button>
        </Link>
        <div className="flex-1">
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold text-slate-900">
              {application.position}
            </h1>
            <Badge variant={statusColors[application.status] as any}>
              {application.status.replace("_", " ")}
            </Badge>
          </div>
          <p className="text-slate-600 font-medium mt-1">
            {application.company}
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => setIsEditModalOpen(true)}>
            <Edit className="w-4 h-4 mr-2" />
            Edit
          </Button>
          <Button
            variant="outline"
            onClick={() => setIsDeleteModalOpen(true)}
            className="text-red-600 hover:text-red-700 hover:bg-red-50"
          >
            <Trash2 className="w-4 h-4 mr-2" />
            Delete
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex flex-wrap gap-6 text-sm">
                {application.location && (
                  <div className="flex items-center gap-2 text-slate-600">
                    <MapPin className="w-4 h-4" />
                    {application.location}
                  </div>
                )}
                <div className="flex items-center gap-2 text-slate-600">
                  <Calendar className="w-4 h-4" />
                  Applied {formatDate(application.applied_date)}
                </div>
                {application.salary_range && (
                  <div className="flex items-center gap-2 text-emerald-600 font-medium">
                    <DollarSign className="w-4 h-4" />
                    {application.salary_range}
                  </div>
                )}
                {application.job_url && (
                  <a
                    href={application.job_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-2 text-sky-600 hover:text-sky-700"
                  >
                    View Job <ExternalLink className="w-4 h-4" />
                  </a>
                )}
              </div>
              {application.notes && (
                <div className="pt-4 border-t">
                  <h4 className="font-medium text-slate-900 mb-2">Notes</h4>
                  <p className="text-slate-600 whitespace-pre-wrap">
                    {application.notes}
                  </p>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="text-lg">Interviews</CardTitle>
              <Button size="sm" onClick={() => setIsInterviewModalOpen(true)}>
                <Plus className="w-4 h-4 mr-1" />
                Add
              </Button>
            </CardHeader>
            <CardContent>
              {interviews.length === 0 ? (
                <p className="text-slate-500 text-sm text-center py-4">
                  No interviews scheduled
                </p>
              ) : (
                <div className="space-y-3">
                  {interviews.map((interview) => (
                    <div
                      key={interview.id}
                      className="flex items-center gap-4 p-3 rounded-lg bg-violet-50"
                    >
                      <div className="w-10 h-10 bg-violet-100 rounded-full flex items-center justify-center">
                        {interview.type === "PHONE" ? (
                          <Phone className="w-5 h-5 text-violet-600" />
                        ) : (
                          <Video className="w-5 h-5 text-violet-600" />
                        )}
                      </div>
                      <div className="flex-1">
                        <p className="font-medium text-slate-900">
                          {interview.type} Interview
                        </p>
                        <p className="text-sm text-slate-500">
                          {formatDateTime(interview.scheduled_at)}
                        </p>
                      </div>
                      {interview.location && (
                        <a
                          href={interview.location}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-sm text-violet-600 hover:underline"
                        >
                          Join
                        </a>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="text-lg">Contacts</CardTitle>
              <Button size="sm" onClick={() => setIsContactModalOpen(true)}>
                <Plus className="w-4 h-4 mr-1" />
                Add
              </Button>
            </CardHeader>
            <CardContent>
              {contacts.length === 0 ? (
                <p className="text-slate-500 text-sm text-center py-4">
                  No contacts added
                </p>
              ) : (
                <div className="space-y-3">
                  {contacts.map((contact) => (
                    <div
                      key={contact.id}
                      className="flex items-center gap-4 p-3 rounded-lg bg-slate-50"
                    >
                      <div className="w-10 h-10 bg-sky-100 rounded-full flex items-center justify-center">
                        <Building className="w-5 h-5 text-sky-600" />
                      </div>
                      <div className="flex-1">
                        <p className="font-medium text-slate-900">
                          {contact.name}
                        </p>
                        <p className="text-sm text-slate-500">{contact.role}</p>
                      </div>
                      {contact.email && (
                        <a
                          href={`mailto:${contact.email}`}
                          className="text-sm text-sky-600 hover:underline"
                        >
                          {contact.email}
                        </a>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Timeline</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <div className="w-2 h-2 bg-sky-600 rounded-full" />
                  <div>
                    <p className="text-sm font-medium text-slate-900">
                      Applied
                    </p>
                    <p className="text-xs text-slate-500">
                      {formatDate(application.applied_date)}
                    </p>
                  </div>
                </div>
                {application.updated_at !== application.created_at && (
                  <div className="flex items-center gap-3">
                    <div className="w-2 h-2 bg-slate-400 rounded-full" />
                    <div>
                      <p className="text-sm font-medium text-slate-900">
                        Last Updated
                      </p>
                      <p className="text-xs text-slate-500">
                        {formatDate(application.updated_at)}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      <Dialog open={isEditModalOpen} onOpenChange={setIsEditModalOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Edit Application</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleUpdateApplication} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="company">Company</Label>
              <Input
                id="company"
                value={editData.company}
                onChange={(e) =>
                  setEditData({ ...editData, company: e.target.value })
                }
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="position">Position</Label>
              <Input
                id="position"
                value={editData.position}
                onChange={(e) =>
                  setEditData({ ...editData, position: e.target.value })
                }
                required
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="location">Location</Label>
                <Input
                  id="location"
                  value={editData.location}
                  onChange={(e) =>
                    setEditData({ ...editData, location: e.target.value })
                  }
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="status">Status</Label>
                <Select
                  options={statusOptions}
                  value={editData.status}
                  onChange={(e) =>
                    setEditData({ ...editData, status: e.target.value })
                  }
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="salaryRange">Salary Range</Label>
              <Input
                id="salaryRange"
                value={editData.salaryRange}
                onChange={(e) =>
                  setEditData({ ...editData, salaryRange: e.target.value })
                }
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="notes">Notes</Label>
              <Textarea
                id="notes"
                value={editData.notes}
                onChange={(e) =>
                  setEditData({ ...editData, notes: e.target.value })
                }
                rows={3}
              />
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsEditModalOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit">Save Changes</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog
        open={isInterviewModalOpen}
        onOpenChange={setIsInterviewModalOpen}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Add Interview</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleAddInterview} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="interviewType">Type</Label>
                <Select
                  options={interviewTypeOptions}
                  value={interviewData.type}
                  onChange={(e) =>
                    setInterviewData({ ...interviewData, type: e.target.value })
                  }
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="duration">Duration (min)</Label>
                <Input
                  id="duration"
                  type="number"
                  value={interviewData.duration}
                  onChange={(e) =>
                    setInterviewData({
                      ...interviewData,
                      duration: parseInt(e.target.value),
                    })
                  }
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="scheduledDate">Date & Time</Label>
              <Input
                id="scheduledDate"
                type="datetime-local"
                value={interviewData.scheduledAt}
                onChange={(e) =>
                  setInterviewData({
                    ...interviewData,
                    scheduledAt: e.target.value,
                  })
                }
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="interviewLocation">Location/Link</Label>
              <Input
                id="interviewLocation"
                value={interviewData.location}
                onChange={(e) =>
                  setInterviewData({
                    ...interviewData,
                    location: e.target.value,
                  })
                }
                placeholder="Meeting link or address"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="interviewerName">Interviewer Name</Label>
              <Input
                id="interviewerName"
                value={interviewData.interviewerName}
                onChange={(e) =>
                  setInterviewData({
                    ...interviewData,
                    interviewerName: e.target.value,
                  })
                }
              />
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsInterviewModalOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit">Add Interview</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={isContactModalOpen} onOpenChange={setIsContactModalOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Add Contact</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleAddContact} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="contactName">Name</Label>
              <Input
                id="contactName"
                value={contactData.name}
                onChange={(e) =>
                  setContactData({ ...contactData, name: e.target.value })
                }
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="contactRole">Role</Label>
              <Input
                id="contactRole"
                value={contactData.role}
                onChange={(e) =>
                  setContactData({ ...contactData, role: e.target.value })
                }
                placeholder="e.g., HR Manager"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="contactEmail">Email</Label>
                <Input
                  id="contactEmail"
                  type="email"
                  value={contactData.email}
                  onChange={(e) =>
                    setContactData({ ...contactData, email: e.target.value })
                  }
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="contactPhone">Phone</Label>
                <Input
                  id="contactPhone"
                  type="tel"
                  value={contactData.phone}
                  onChange={(e) =>
                    setContactData({ ...contactData, phone: e.target.value })
                  }
                />
              </div>
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsContactModalOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit">Add Contact</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={isDeleteModalOpen} onOpenChange={setIsDeleteModalOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Delete Application</DialogTitle>
          </DialogHeader>
          <p className="text-slate-600">
            Are you sure you want to delete this application? This action cannot
            be undone.
          </p>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setIsDeleteModalOpen(false)}
            >
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleDeleteApplication}>
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
