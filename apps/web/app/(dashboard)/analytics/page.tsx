"use client";

import { useEffect, useState } from "react";
import { BarChart3, TrendingUp, ArrowUpRight, CheckCircle } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { analyticsApi } from "@/lib/api";

interface FunnelItem {
  stage: string;
  count: number;
  conversionRate: number;
}

interface StageConversion {
  from: string;
  to: string;
  conversionRate: number;
}

interface AnalyticsData {
  funnel: FunnelItem[];
  stageConversion: StageConversion[];
  summary: {
    total: number;
    rejected: number;
    successRate: number;
  };
}

export default function AnalyticsPage() {
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadAnalytics();
  }, []);

  async function loadAnalytics() {
    try {
      const response = await analyticsApi.getFunnel();
      if (response.success) {
        setAnalytics(response.data);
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
        <div className="w-8 h-8 border-4 border-zinc-200 border-t-zinc-900 rounded-full animate-spin" />
      </div>
    );
  }

  const total = analytics?.summary?.total || 0;
  const rejected = analytics?.summary?.rejected || 0;
  const successRate = analytics?.summary?.successRate || 0;

  // Get counts from funnel data
  const getCount = (stageName: string) => {
    return analytics?.funnel?.find((f) => f.stage === stageName)?.count || 0;
  };

  const stages = [
    { name: "Applied", count: getCount("Applied"), color: "bg-zinc-600" },
    {
      name: "Phone Screen",
      count: getCount("Phone Screen"),
      color: "bg-zinc-500",
    },
    { name: "Interview", count: getCount("Interview"), color: "bg-zinc-700" },
    { name: "Offer", count: getCount("Offer"), color: "bg-zinc-900" },
    { name: "Rejected", count: rejected, color: "bg-red-500" },
  ];

  // Calculate rates
  const responseRate =
    total > 0 ? Math.round(((total - getCount("Applied")) / total) * 100) : 0;
  const interviewRate =
    total > 0 ? Math.round((getCount("Interview") / total) * 100) : 0;
  const offerRate =
    total > 0 ? Math.round((getCount("Offer") / total) * 100) : 0;

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-3xl font-bold text-zinc-900">Analytics</h1>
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
                <BarChart3 className="w-6 h-6 text-zinc-900" />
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
                <p className="text-sm font-medium text-zinc-500">
                  Success Rate
                </p>
                <p className="text-3xl font-bold text-zinc-900 mt-1">
                  {successRate}%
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
            <CardTitle className="text-lg">Stage Conversion</CardTitle>
          </CardHeader>
          <CardContent>
            {analytics?.stageConversion &&
            analytics.stageConversion.length > 0 ? (
              <div className="space-y-4">
                {analytics.stageConversion.map((conversion) => (
                  <div
                    key={`${conversion.from}-${conversion.to}`}
                    className="space-y-2"
                  >
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-medium text-zinc-700">
                        {conversion.from} → {conversion.to}
                      </span>
                      <span className="text-zinc-500">
                        {conversion.conversionRate}%
                      </span>
                    </div>
                    <div className="h-3 bg-zinc-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-zinc-800 rounded-full transition-all duration-500"
                        style={{ width: `${conversion.conversionRate}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-zinc-500 text-center py-8">
                No conversion data available
              </p>
            )}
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
