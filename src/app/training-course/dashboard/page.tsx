"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import axiosInstance from "@/lib/axios";
import Link from "next/link";
import {
  GraduationCap,
  Users,
  FileText,
  Clock,
  CheckCircle,
  ChevronRight,
} from "lucide-react";

const extractList = (d: any): any[] => {
  if (Array.isArray(d)) return d;
  if (Array.isArray(d?.data)) return d.data;
  if (Array.isArray(d?.data?.list)) return d.data.list;
  return [];
};

interface FormDataItem {
  id: number;
  batch_number: number;
  nama_lengkap: string;
  nomor_whatsapp: string;
  pendaftaran: string;
  selection_status: string | null;
  is_email_sent: boolean | null;
  interview_datetime: string | null;
}

interface StatCard {
  title: string;
  value: string | number;
  subtitle: string;
  icon: React.ReactNode;
  color: string;
  href: string;
}

interface QuickAction {
  title: string;
  description: string;
  icon: React.ReactNode;
  href: string;
  color: string;
}

export default function TrainingCourseDashboard() {
  const [data, setData] = useState<FormDataItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const fetchData = useCallback(async () => {
    setIsLoading(true);
    try {
      let res;
      try {
        res = await axiosInstance.get("/api/formdata/");
      } catch {
        res = await axiosInstance.post("/api/formdata/", {
          page_number: 1,
          page_size: 1000,
        });
      }
      setData(extractList(res.data));
    } catch (err) {
      console.error("Error fetching dashboard data:", err);
      setData([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const recentApplicants = useMemo(() => {
    return [...data]
      .sort((a, b) => (b.id || 0) - (a.id || 0))
      .slice(0, 5);
  }, [data]);

  const totalApplicants = data.length;
  const eligibleCount = data.filter(
    (d) => d.selection_status === "Eligible"
  ).length;
  const interviewScheduled = data.filter((d) => d.interview_datetime).length;
  const emailSent = data.filter((d) => d.is_email_sent === true).length;

  const statCards: StatCard[] = [
    {
      title: "Total Applicants",
      value: totalApplicants,
      subtitle: "Registered candidates",
      icon: <Users size={20} />,
      color: "bg-sky-500 text-sky-500",
      href: "/training-course/form-data",
    },
    {
      title: "Eligible",
      value: eligibleCount,
      subtitle: "Passed selection",
      icon: <CheckCircle size={20} />,
      color: "bg-green-500 text-green-500",
      href: "/training-course/interview",
    },
    {
      title: "Interview Scheduled",
      value: interviewScheduled,
      subtitle: "Candidates with interview date",
      icon: <Clock size={20} />,
      color: "bg-orange-500 text-orange-500",
      href: "/training-course/interview",
    },
    {
      title: "Email Sent",
      value: emailSent,
      subtitle: "Interview invites sent",
      icon: <FileText size={20} />,
      color: "bg-purple-500 text-purple-500",
      href: "/training-course/form-data",
    },
  ];

  const quickActions: QuickAction[] = [
    {
      title: "Form Data",
      description: "Manage all applicant registrations",
      icon: <FileText size={20} />,
      href: "/training-course/form-data",
      color: "bg-sky-500",
    },
    {
      title: "Interview",
      description: "Schedule and track interviews",
      icon: <Users size={20} />,
      href: "/training-course/interview",
      color: "bg-orange-500",
    },
    {
      title: "Scholarships",
      description: "Manage scholarship programs",
      icon: <GraduationCap size={20} />,
      href: "/training-course/scholarships",
      color: "bg-purple-500",
    },
    {
      title: "Gform",
      description: "Google Forms links & data",
      icon: <FileText size={20} />,
      href: "/training-course/gform",
      color: "bg-slate-500",
    },
  ];

  if (isLoading && data.length === 0) {
    return (
      <div className="min-h-screen bg-slate-50 p-4 sm:p-6">
        <div className="flex items-center justify-center py-12">
          <div className="inline-block w-10 h-10 border-4 border-sky-500 border-t-transparent rounded-full animate-spin" />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 p-4 sm:p-6">
      <div className="mb-6">
        <p className="text-sm text-slate-400">
          Training Course / <span className="text-slate-600">Dashboard</span>
        </p>
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1">
          <h1 className="text-2xl font-semibold mt-1 text-black">Dashboard</h1>
          <div className="text-sm text-slate-500">
            Total:{" "}
            <span className="font-semibold text-slate-700">
              {totalApplicants}
            </span>{" "}
            applicants
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-6 mb-8">
        {statCards.map((card) => (
          <Link key={card.title} href={card.href} className="group block">
            <div className="bg-white rounded-xl shadow-sm border border-slate-100 p-6 hover:shadow-md transition">
              <div className="flex items-center justify-between mb-4">
                <div className={`p-3 rounded-lg ${card.color}`}>{card.icon}</div>
                <ChevronRight
                  size={14}
                  className="text-slate-300 group-hover:text-sky-500 transition"
                />
              </div>
              <p className="text-sm font-medium text-slate-500 mb-1">
                {card.title}
              </p>
              <p className="text-2xl font-bold text-slate-800">{card.value}</p>
              <p className="text-xs text-slate-400 mt-1">{card.subtitle}</p>
            </div>
          </Link>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Quick Actions */}
        <div className="lg:col-span-1">
          <div className="bg-white rounded-xl shadow-sm border border-slate-100 p-6">
            <h2 className="text-sm font-semibold text-slate-700 mb-4 flex items-center gap-2">
              <GraduationCap size={16} className="text-sky-500" />
              Quick Actions
            </h2>
            <div className="space-y-3">
              {quickActions.map((action) => (
                <Link
                  key={action.title}
                  href={action.href}
                  className="flex items-center gap-3 px-4 py-3 rounded-lg bg-slate-50 hover:bg-sky-50 hover:text-sky-600 transition border border-slate-100 hover:border-sky-100"
                >
                  <div className={`p-2 rounded-md ${action.color} text-white`}>
                    {action.icon}
                  </div>
                  <div>
                    <p className="text-sm font-medium text-slate-800">
                      {action.title}
                    </p>
                    <p className="text-xs text-slate-500">
                      {action.description}
                    </p>
                  </div>
                  <ChevronRight size={14} className="text-slate-400" />
                </Link>
              ))}
            </div>
          </div>
        </div>

        {/* Recent Applicants */}
        <div className="lg:col-span-2">
          <div className="bg-white rounded-xl shadow-sm border border-slate-100">
            <div className="p-6 border-b border-slate-100 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-700 flex items-center gap-2">
                <Clock size={16} className="text-sky-500" />
                Recent Applicants
              </h2>
              {totalApplicants > 0 && (
                <Link
                  href="/training-course/form-data"
                  className="text-xs text-sky-600 hover:underline font-medium"
                >
                  View All
                </Link>
              )}
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-100">
                    <th className="text-left pb-3 text-slate-500 font-medium">
                      Name
                    </th>
                    <th className="text-left pb-3 text-slate-500 font-medium">
                      Batch
                    </th>
                    <th className="text-left pb-3 text-slate-500 font-medium">
                      Program
                    </th>
                    <th className="text-left pb-3 text-slate-500 font-medium">
                      Status
                    </th>
                    <th className="text-left pb-3 text-slate-500 font-medium">
                      Email
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {recentApplicants.length === 0 ? (
                    <tr>
                      <td
                        colSpan={5}
                        className="py-8 text-center text-slate-400"
                      >
                        No applicants found
                      </td>
                    </tr>
                  ) : (
                    recentApplicants.map((item) => (
                      <tr
                        key={item.id}
                        className="border-b border-slate-50 hover:bg-slate-50"
                      >
                        <td className="py-3 text-slate-800 font-medium">
                          {item.nama_lengkap}
                        </td>
                        <td className="py-3 text-slate-600">
                          {item.batch_number}
                        </td>
                        <td className="py-3 text-slate-600">
                          {item.pendaftaran}
                        </td>
                        <td className="py-3">
                          <span
                            className={`px-2 py-0.5 rounded text-xs font-medium ${
                              item.selection_status === "Eligible"
                                ? "bg-green-100 text-green-700"
                                : item.selection_status === "Ineligible"
                                  ? "bg-red-100 text-red-700"
                                  : "bg-slate-100 text-slate-600"
                            }`}
                          >
                            {item.selection_status || "-"}
                          </span>
                        </td>
                        <td className="py-3">
                          <span
                            className={`px-2 py-0.5 rounded text-xs font-medium ${
                              item.is_email_sent
                                ? "bg-green-100 text-green-700"
                                : "bg-slate-100 text-slate-600"
                            }`}
                          >
                            {item.is_email_sent ? "Sent" : "Pending"}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}