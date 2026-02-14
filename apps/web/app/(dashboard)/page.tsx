"use client";

import { useEffect, useState } from "react";
import {
  BarChart3,
  TrendingUp,
  ArrowUpRight,
  Briefcase,
  Clock,
  CheckCircle,
  XCircle,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { applicationsApi } from "@/lib/api";

interface Stats {
  total: number;
  applied: number;
  phone_screen: number;
  interview: number;
  technical: number;
  offer: number;
  rejected: number;
  accepted: number;
  withdrawn: number;
}

export default function DashboardPage() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadStats();
  }, []);

  async function loadStats() {
    try {
      const response = await applicationsApi.getStats();
      if (response.success) {
        setStats(response.data);
      }
    } catch (error) {
      console.error("Failed to load stats:", error);
    } finally {
      setIsLoading(false);
    }
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-4 border-zinc-200 border-t-zinc-900 rounded-full animate-spin" />
      </div>
    );
  }

  const total = stats?.total || 0;
  const responseRate =
    total > 0 ? Math.round(((stats?.interview || 0) / total) * 100) : 0;
  const interviewRate =
    total > 0 ? Math.round(((stats?.interview || 0) / total) * 100) : 0;
  const offerRate =
    total > 0 ? Math.round(((stats?.offer || 0) / total) * 100) : 0;

  const stages = [
    { name: "Applied", count: stats?.applied || 0, color: "bg-zinc-600" },
    {
      name: "Phone Screen",
      count: stats?.phone_screen || 0,
      color: "bg-zinc-500",
    },
    { name: "Interview", count: stats?.interview || 0, color: "bg-zinc-700" },
    { name: "Technical", count: stats?.technical || 0, color: "bg-zinc-800" },
    { name: "Offer", count: stats?.offer || 0, color: "bg-zinc-900" },
    { name: "Rejected", count: stats?.rejected || 0, color: "bg-red-500" },
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-3xl font-bold text-zinc-900">Dashboard</h1>
        <p className="text-zinc-500 mt-1">Track your job search progress</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-zinc-500">
                  Total Applications
                </p>
                <p className="text-3xl font-bold text-zinc-900 mt-1">{total}</p>
              </div>
              <div className="w-12 h-12 bg-zinc-100 rounded-xl flex items-center justify-center">
                <Briefcase className="w-6 h-6 text-zinc-900" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-zinc-500">
                  Response Rate
                </p>
                <p className="text-3xl font-bold text-zinc-900 mt-1">
                  {responseRate}%
                </p>
              </div>
              <div className="w-12 h-12 bg-zinc-100 rounded-xl flex items-center justify-center">
                <TrendingUp className="w-6 h-6 text-zinc-900" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-zinc-500">
                  Interview Rate
                </p>
                <p className="text-3xl font-bold text-zinc-900 mt-1">
                  {interviewRate}%
                </p>
              </div>
              <div className="w-12 h-12 bg-zinc-100 rounded-xl flex items-center justify-center">
                <ArrowUpRight className="w-6 h-6 text-zinc-900" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-zinc-500">Offer Rate</p>
                <p className="text-3xl font-bold text-zinc-900 mt-1">
                  {offerRate}%
                </p>
              </div>
              <div className="w-12 h-12 bg-zinc-100 rounded-xl flex items-center justify-center">
                <CheckCircle className="w-6 h-6 text-zinc-900" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Application Pipeline</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {stages.map((stage) => {
                const percentage = total > 0 ? (stage.count / total) * 100 : 0;
                return (
                  <div key={stage.name} className="space-y-2">
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-medium text-zinc-700">
                        {stage.name}
                      </span>
                      <span className="text-zinc-500">
                        {stage.count} ({percentage.toFixed(1)}%)
                      </span>
                    </div>
                    <div className="h-3 bg-zinc-100 rounded-full overflow-hidden">
                      <div
                        className={`h-full ${stage.color} rounded-full transition-all duration-500`}
                        style={{ width: `${percentage}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Quick Stats</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex items-center justify-between p-4 bg-zinc-50 rounded-lg">
                <div className="flex items-center gap-3">
                  <Clock className="w-5 h-5 text-zinc-500" />
                  <span className="text-sm font-medium text-zinc-700">
                    Pending
                  </span>
                </div>
                <span className="text-lg font-semibold text-zinc-900">
                  {(stats?.applied || 0) + (stats?.phone_screen || 0)}
                </span>
              </div>
              <div className="flex items-center justify-between p-4 bg-zinc-50 rounded-lg">
                <div className="flex items-center gap-3">
                  <BarChart3 className="w-5 h-5 text-zinc-500" />
                  <span className="text-sm font-medium text-zinc-700">
                    In Progress
                  </span>
                </div>
                <span className="text-lg font-semibold text-zinc-900">
                  {(stats?.interview || 0) + (stats?.technical || 0)}
                </span>
              </div>
              <div className="flex items-center justify-between p-4 bg-zinc-50 rounded-lg">
                <div className="flex items-center gap-3">
                  <XCircle className="w-5 h-5 text-red-500" />
                  <span className="text-sm font-medium text-zinc-700">
                    Rejected
                  </span>
                </div>
                <span className="text-lg font-semibold text-zinc-900">
                  {stats?.rejected || 0}
                </span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {total === 0 && (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <BarChart3 className="w-16 h-16 text-zinc-300 mb-4" />
            <h3 className="text-lg font-semibold text-zinc-900 mb-2">
              No data yet
            </h3>
            <p className="text-zinc-500 text-center">
              Start adding applications to see your analytics.
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
