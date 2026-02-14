"use client";

import { useEffect, useState } from "react";
import { BarChart3, TrendingUp, ArrowUpRight } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { analyticsApi } from "@/lib/api";

interface ResponseRateData {
  totalApplications: number;
  responseRate: number;
  interviewRate: number;
  offerRate: number;
}

interface FunnelData {
  applied: number;
  phoneScreen: number;
  interview: number;
  technical: number;
  offer: number;
  rejected: number;
}

export default function AnalyticsPage() {
  const [responseRate, setResponseRate] = useState<ResponseRateData | null>(
    null,
  );
  const [funnel, setFunnel] = useState<FunnelData | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadAnalytics();
  }, []);

  async function loadAnalytics() {
    try {
      const [rateRes, funnelRes] = await Promise.all([
        analyticsApi.getResponseRate(),
        analyticsApi.getFunnel(),
      ]);

      if (rateRes.success) {
        setResponseRate(rateRes.data);
      }
      if (funnelRes.success) {
        setFunnel(funnelRes.data);
      }
    } catch (error) {
      console.error("Failed to load analytics:", error);
    } finally {
      setIsLoading(false);
    }
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-3 border-sky-200 border-t-sky-700 rounded-full animate-spin" />
      </div>
    );
  }

  const total = responseRate?.totalApplications || 0;

  const stages = [
    { name: "Applied", count: funnel?.applied || 0, color: "bg-sky-600" },
    {
      name: "Phone Screen",
      count: funnel?.phoneScreen || 0,
      color: "bg-purple-600",
    },
    {
      name: "Interview",
      count: funnel?.interview || 0,
      color: "bg-violet-600",
    },
    {
      name: "Technical",
      count: funnel?.technical || 0,
      color: "bg-orange-500",
    },
    { name: "Offer", count: funnel?.offer || 0, color: "bg-emerald-600" },
    { name: "Rejected", count: funnel?.rejected || 0, color: "bg-red-500" },
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Analytics</h1>
        <p className="text-slate-500 mt-1">Track your job search progress</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-500">
                  Total Applications
                </p>
                <p className="text-3xl font-bold text-slate-900 mt-1">
                  {total}
                </p>
              </div>
              <div className="w-12 h-12 bg-sky-100 rounded-xl flex items-center justify-center">
                <BarChart3 className="w-6 h-6 text-sky-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-500">
                  Response Rate
                </p>
                <p className="text-3xl font-bold text-slate-900 mt-1">
                  {responseRate?.responseRate || 0}%
                </p>
              </div>
              <div className="w-12 h-12 bg-purple-100 rounded-xl flex items-center justify-center">
                <TrendingUp className="w-6 h-6 text-purple-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-500">
                  Interview Rate
                </p>
                <p className="text-3xl font-bold text-slate-900 mt-1">
                  {responseRate?.interviewRate || 0}%
                </p>
              </div>
              <div className="w-12 h-12 bg-violet-100 rounded-xl flex items-center justify-center">
                <ArrowUpRight className="w-6 h-6 text-violet-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-500">Offer Rate</p>
                <p className="text-3xl font-bold text-slate-900 mt-1">
                  {responseRate?.offerRate || 0}%
                </p>
              </div>
              <div className="w-12 h-12 bg-emerald-100 rounded-xl flex items-center justify-center">
                <TrendingUp className="w-6 h-6 text-emerald-600" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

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
                    <span className="font-medium text-slate-700">
                      {stage.name}
                    </span>
                    <span className="text-slate-500">
                      {stage.count} ({percentage.toFixed(1)}%)
                    </span>
                  </div>
                  <div className="h-3 bg-slate-100 rounded-full overflow-hidden">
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

      {total === 0 && (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <BarChart3 className="w-16 h-16 text-slate-300 mb-4" />
            <h3 className="text-lg font-semibold text-slate-900 mb-2">
              No data yet
            </h3>
            <p className="text-slate-500 text-center">
              Start adding applications to see your analytics.
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
