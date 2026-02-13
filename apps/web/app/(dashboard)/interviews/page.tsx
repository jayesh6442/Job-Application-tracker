"use client";

import { useEffect, useState } from "react";
import { Calendar, Clock, Video, Phone, MapPin } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { interviewsApi, applicationsApi } from "@/lib/api";

interface Interview {
  id: string;
  type: string;
  scheduled_at: string;
  duration: number | null;
  location: string | null;
  status: string;
  application: {
    company: string;
    position: string;
  };
}

export default function InterviewsPage() {
  const [interviews, setInterviews] = useState<Interview[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadInterviews();
  }, []);

  async function loadInterviews() {
    try {
      const response = await interviewsApi.getUpcoming(30);
      if (response.success) {
        setInterviews(response.data);
      }
    } catch (error) {
      console.error("Failed to load interviews:", error);
    } finally {
      setIsLoading(false);
    }
  }

  const upcomingInterviews = interviews.filter(
    (i) => new Date(i.scheduled_at) >= new Date(),
  );
  const pastInterviews = interviews.filter(
    (i) => new Date(i.scheduled_at) < new Date(),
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

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Interviews</h1>
        <p className="text-slate-500 mt-1">Track your upcoming interviews</p>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center h-64">
          <div className="w-8 h-8 border-3 border-sky-200 border-t-sky-700 rounded-full animate-spin" />
        </div>
      ) : interviews.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-16">
            <Calendar className="w-16 h-16 text-slate-300 mb-4" />
            <h3 className="text-lg font-semibold text-slate-900 mb-2">
              No upcoming interviews
            </h3>
            <p className="text-slate-500 text-center">
              Add interviews from your application details pages.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-6">
          {upcomingInterviews.length > 0 && (
            <div>
              <h2 className="text-lg font-semibold text-slate-900 mb-4 flex items-center gap-2">
                <Clock className="w-5 h-5" />
                Upcoming
              </h2>
              <div className="grid gap-4">
                {upcomingInterviews.map((interview) => (
                  <Card key={interview.id}>
                    <CardContent className="p-5">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-4">
                          <div className="w-12 h-12 bg-violet-100 rounded-xl flex items-center justify-center">
                            {interview.type === "PHONE" ? (
                              <Phone className="w-6 h-6 text-violet-600" />
                            ) : (
                              <Video className="w-6 h-6 text-violet-600" />
                            )}
                          </div>
                          <div>
                            <h3 className="font-semibold text-slate-900">
                              {interview.type} Interview
                            </h3>
                            <p className="text-sm text-slate-500">
                              {interview.application?.company} -{" "}
                              {interview.application?.position}
                            </p>
                            <div className="flex items-center gap-4 mt-2 text-sm text-slate-500">
                              <span className="flex items-center gap-1">
                                <Calendar className="w-4 h-4" />
                                {formatDate(interview.scheduled_at)}
                              </span>
                              <span className="flex items-center gap-1">
                                <Clock className="w-4 h-4" />
                                {formatTime(interview.scheduled_at)}
                              </span>
                              {interview.duration && (
                                <span className="text-violet-600">
                                  {interview.duration} min
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                        {interview.location && (
                          <a
                            href={interview.location}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            <Button variant="outline" size="sm">
                              Join
                            </Button>
                          </a>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          )}

          {pastInterviews.length > 0 && (
            <div>
              <h2 className="text-lg font-semibold text-slate-900 mb-4 flex items-center gap-2">
                <Calendar className="w-5 h-5" />
                Past
              </h2>
              <div className="grid gap-4">
                {pastInterviews.map((interview) => (
                  <Card key={interview.id} className="opacity-60">
                    <CardContent className="p-5">
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 bg-slate-100 rounded-xl flex items-center justify-center">
                          {interview.type === "PHONE" ? (
                            <Phone className="w-6 h-6 text-slate-500" />
                          ) : (
                            <Video className="w-6 h-6 text-slate-500" />
                          )}
                        </div>
                        <div>
                          <h3 className="font-semibold text-slate-900">
                            {interview.type} Interview
                          </h3>
                          <p className="text-sm text-slate-500">
                            {interview.application?.company}
                          </p>
                          <p className="text-sm text-slate-400 mt-1">
                            {formatDate(interview.scheduled_at)}
                          </p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
