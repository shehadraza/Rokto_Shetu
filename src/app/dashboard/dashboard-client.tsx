
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Activity,
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  Clock3,
  Droplet,
  HandHeart,
  HeartHandshake,
  MapPin,
  Plus,
  RefreshCw,
  ShieldCheck,
  TrendingUp,
  Users,
  UserRound,
  XCircle,
  Building2,
} from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";
import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { apiRequest } from "@/lib/api";
import "./dashboard-overview.css";

type Role = "donor" | "admin" | "volunteer";

type RequestItem = {
  _id: string;
  recipientName: string;
  recipientDistrict: string;
  recipientUpazila: string;
  hospitalName: string;
  bloodGroup: string;
  donationDate: string;
  donationTime: string;
  status: string;
  createdAt: string;
};

type DashboardResponse = {
  success: boolean;
  data: {
    user: {
      name?: string;
      email?: string;
      role: string;
      status: string;
    };
    statistics: {
      totalRequests?: number;
      pendingRequests?: number;
      inProgressRequests?: number;
      completedRequests?: number;
      canceledRequests?: number;
      totalUsers?: number;
      totalDonors?: number;
      totalVolunteers?: number;
      totalAdmins?: number;
      totalFunding?: number;
    };
    recentRequests?: RequestItem[];
  };
};

type Metric = {
  label: string;
  value: number | string;
  icon: LucideIcon;
  tone: "red" | "green" | "rose" | "dark";
  note: string;
};

const numberValue = (value?: number) =>
  typeof value === "number" && Number.isFinite(value) ? value : 0;

const formatDate = (value?: string) => {
  if (!value) return "Date not available";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Date not available";

  return new Intl.DateTimeFormat("en", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
};

const formatStatus = (status: string) => {
  const normalized = status.toLowerCase().replace(/[_-]/g, " ");
  return normalized.replace(/\b\w/g, (letter) => letter.toUpperCase());
};

const getStatusClass = (status: string) => {
  const value = status.toLowerCase();

  if (value.includes("complete")) return "rs-status-completed";
  if (value.includes("progress") || value.includes("approved"))
    return "rs-status-progress";
  if (value.includes("cancel")) return "rs-status-canceled";

  return "rs-status-pending";
};

function AnimatedMetric({
  metric,
  index,
  reduceMotion,
}: {
  metric: Metric;
  index: number;
  reduceMotion: boolean | null;
}) {
  const Icon = metric.icon;

  return (
    <motion.article
      className={`rs-metric-card rs-metric-${metric.tone}`}
      initial={reduceMotion ? false : { opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: reduceMotion ? 0 : 0.55,
        delay: reduceMotion ? 0 : index * 0.08,
        ease: [0.22, 1, 0.36, 1],
      }}
      whileHover={reduceMotion ? undefined : { y: -6 }}
    >
      <div className="rs-metric-top">
        <span className="rs-metric-icon">
          <Icon size={20} strokeWidth={1.8} />
        </span>
        <span className="rs-metric-trend">
          <TrendingUp size={14} />
          <span>Overview</span>
        </span>
      </div>

      <div className="rs-metric-value">
        <motion.span
          initial={reduceMotion ? false : { opacity: 0.4 }}
          animate={{ opacity: 1 }}
          transition={{ duration: reduceMotion ? 0 : 0.6 }}
        >
          {typeof metric.value === "number"
            ? metric.value.toLocaleString("en-US")
            : metric.value}
        </motion.span>
      </div>

      <div className="rs-metric-bottom">
        <div>
          <h3>{metric.label}</h3>
          <p>{metric.note}</p>
        </div>
        <span className="rs-metric-arrow">
          <ArrowUpRight size={18} />
        </span>
      </div>
    </motion.article>
  );
}

function SectionHeading({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow: string;
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="rs-section-heading">
      <div>
        <span className="rs-section-eyebrow">{eyebrow}</span>
        <h2>{title}</h2>
        {description ? <p>{description}</p> : null}
      </div>
      {action ? <div className="rs-section-action">{action}</div> : null}
    </div>
  );
}

function StatusBar({
  label,
  value,
  total,
  tone,
}: {
  label: string;
  value: number;
  total: number;
  tone: "red" | "green" | "rose" | "canceled";
}) {
  const percentage =
    total > 0 ? Math.min(100, Math.round((value / total) * 100)) : 0;

  return (
    <div className="rs-status-row">
      <div className="rs-status-row-head">
        <span>{label}</span>
        <strong>{value.toLocaleString("en-US")}</strong>
      </div>

      <div className="rs-status-track">
        <motion.div
          className={`rs-status-fill rs-fill-${tone}`}
          initial={{ width: 0 }}
          animate={{ width: `${percentage}%` }}
          transition={{ duration: 0.9, ease: "easeOut" }}
        />
      </div>

      <span className="rs-status-percentage">{percentage}%</span>
    </div>
  );
}

function BrandMark() {
  return (
    <div className="rs-brand-lockup" aria-label="ROKTO-SETU">
      <div className="rs-brand-line" />

      <div className="rs-brand-type">
        <div className="rs-brand-rokto" aria-hidden="true">
          {"ROKTO".split("").map((letter, index) => (
            <motion.span
              key={`${letter}-${index}`}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.07, duration: 0.45 }}
            >
              {letter}
            </motion.span>
          ))}
        </div>

        <div className="rs-brand-setu">
          <span />
          <strong>SETU</strong>
          <span />
        </div>
      </div>

      <p>EVERY DROP CONNECTS A LIFE</p>
    </div>
  );
}

function GlassHero({
  name,
  role,
  status,
  reduceMotion,
}: {
  name: string;
  role: Role;
  status: string;
  reduceMotion: boolean | null;
}) {
  const roleLabel =
    role === "admin"
      ? "Administrator workspace"
      : role === "volunteer"
        ? "Volunteer workspace"
        : "Donor workspace";

  const roleCopy =
    role === "admin"
      ? "Oversee the community, coordinate donation requests and keep every connection moving."
      : role === "volunteer"
        ? "Your coordination helps connect urgent blood requests with people ready to help."
        : "Your generosity can turn a moment of need into a lifetime of hope.";

  return (
    <motion.section
      className="rs-hero"
      initial={reduceMotion ? false : { opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: reduceMotion ? 0 : 0.7 }}
    >
      <div className="rs-hero-background-orb rs-hero-orb-one" />
      <div className="rs-hero-background-orb rs-hero-orb-two" />
      <div className="rs-hero-grid-pattern" />

      <div className="rs-hero-content">
        <BrandMark />

        <div className="rs-hero-copy">
          <span className="rs-hero-kicker">
            <span className="rs-live-dot" />
            {roleLabel}
          </span>

          <h1>
            Welcome back,
            <br />
            <span>{name}</span>
          </h1>

          <p>{roleCopy}</p>

          <div className="rs-hero-actions">
            {role === "donor" ? (
              <>
                <Link
                  href="/dashboard/create-donation-request"
                  className="rs-primary-button"
                >
                  <Plus size={17} />
                  Create request
                  <ArrowUpRight size={17} />
                </Link>

                <Link
                  href="/dashboard/my-donation-requests"
                  className="rs-secondary-button"
                >
                  View my requests
                  <ArrowRight size={16} />
                </Link>
              </>
            ) : role === "admin" ? (
              <>
                <Link
                  href="/dashboard/all-blood-donation-request"
                  className="rs-primary-button"
                >
                  <ClipboardList size={17} />
                  Manage requests
                  <ArrowUpRight size={17} />
                </Link>

                <Link
                  href="/dashboard/all-users"
                  className="rs-secondary-button"
                >
                  Community members
                  <ArrowRight size={16} />
                </Link>
              </>
            ) : (
              <>
                <Link
                  href="/dashboard/all-blood-donation-request"
                  className="rs-primary-button"
                >
                  <HeartHandshake size={17} />
                  Review requests
                  <ArrowUpRight size={17} />
                </Link>

                <Link
                  href="/dashboard/profile"
                  className="rs-secondary-button"
                >
                  My profile
                  <ArrowRight size={16} />
                </Link>
              </>
            )}
          </div>

          <div className="rs-hero-meta">
            <span>
              <ShieldCheck size={15} />
              Account {formatStatus(status)}
            </span>

            <span>
              <CalendarDays size={15} />
              {new Intl.DateTimeFormat("en", {
                weekday: "long",
                day: "numeric",
                month: "long",
              }).format(new Date())}
            </span>
          </div>
        </div>
      </div>

      <div className="rs-hero-visual">
        <motion.div
          className="rs-glass-platform"
          animate={
            reduceMotion ? undefined : { y: [0, -9, 0], rotateX: [0, 2, 0] }
          }
          transition={{
            duration: 7,
            repeat: Infinity,
            ease: "easeInOut",
          }}
        >
          <div className="rs-glass-edge" />
          <div className="rs-glass-reflection" />
          <div className="rs-glass-shine" />

          <div className="rs-glass-topline">
            <span className="rs-glass-indicator">
              <span />
              HUMANITY IN MOTION
            </span>
            <span className="rs-glass-index">RS / 01</span>
          </div>

          <div className="rs-glass-center">
            <motion.div
              className="rs-glass-drop"
              animate={
                reduceMotion ? undefined : { y: [0, -8, 0], scale: [1, 1.04, 1] }
              }
              transition={{
                duration: 3.8,
                repeat: Infinity,
                ease: "easeInOut",
              }}
            >
              <Droplet size={65} strokeWidth={1.1} />
            </motion.div>

            <span className="rs-glass-small-title">THE POWER OF GIVING</span>

            <h2>
              One Drop.
              <br />
              <span>One Life.</span>
            </h2>

            <p>Every donation matters.</p>
          </div>

          <div className="rs-glass-wave" aria-hidden="true">
            {Array.from({ length: 27 }).map((_, index) => (
              <motion.span
                key={index}
                animate={
                  reduceMotion
                    ? undefined
                    : {
                        scaleY: [
                          0.35 + (index % 4) * 0.12,
                          0.75 + (index % 5) * 0.16,
                          0.35 + (index % 4) * 0.12,
                        ],
                      }
                }
                transition={{
                  duration: 1.4 + (index % 5) * 0.16,
                  repeat: Infinity,
                  delay: index * 0.035,
                  ease: "easeInOut",
                }}
              />
            ))}
          </div>

          <div className="rs-glass-bottomline">
            <span>GIVE HOPE</span>
            <span>KEEP LIFE FLOWING</span>
          </div>
        </motion.div>

        <motion.div
          className="rs-floating-orb rs-floating-orb-one"
          animate={reduceMotion ? undefined : { y: [0, -15, 0] }}
          transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}
        />

        <motion.div
          className="rs-floating-orb rs-floating-orb-two"
          animate={reduceMotion ? undefined : { y: [0, 12, 0] }}
          transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
        />

        <div className="rs-visual-caption">
          <span />
          A COMMUNITY UNITED BY LIFE
        </div>
      </div>
    </motion.section>
  );
}

function RequestTable({
  requests,
  emptyText,
}: {
  requests: RequestItem[];
  emptyText: string;
}) {
  if (requests.length === 0) {
    return (
      <div className="rs-empty-state">
        <span className="rs-empty-icon">
          <Droplet size={25} />
        </span>
        <h3>No requests to show yet</h3>
        <p>{emptyText}</p>
      </div>
    );
  }

  return (
    <div className="rs-table-wrap">
      <table className="rs-request-table">
        <thead>
          <tr>
            <th>Recipient</th>
            <th>Blood group</th>
            <th>Location</th>
            <th>Donation date</th>
            <th>Status</th>
          </tr>
        </thead>

        <tbody>
          {requests.map((request) => (
            <tr key={request._id}>
              <td>
                <div className="rs-recipient-cell">
                  <span className="rs-recipient-avatar">
                    <UserRound size={16} />
                  </span>
                  <div>
                    <strong>{request.recipientName || "Recipient"}</strong>
                    <small>
                      {request.hospitalName || "Hospital not provided"}
                    </small>
                  </div>
                </div>
              </td>

              <td>
                <span className="rs-blood-tag">
                  {request.bloodGroup || "—"}
                </span>
              </td>

              <td>
                <span className="rs-location-cell">
                  <MapPin size={13} />
                  {[
                    request.recipientUpazila,
                    request.recipientDistrict,
                  ]
                    .filter(Boolean)
                    .join(", ") || "Not provided"}
                </span>
              </td>

              <td>
                <span className="rs-date-cell">
                  {formatDate(request.donationDate)}
                </span>
              </td>

              <td>
                <span
                  className={`rs-status-badge ${getStatusClass(request.status)}`}
                >
                  <span />
                  {formatStatus(request.status || "pending")}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function DashboardClient() {
  const reduceMotion = useReducedMotion();

  const [dashboard, setDashboard] = useState<DashboardResponse["data"] | null>(
    null,
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await apiRequest<DashboardResponse>(
        "/api/dashboard/summary",
      );

      if (!response?.success || !response.data) {
        throw new Error("Unable to load dashboard information.");
      }

      setDashboard(response.data);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong while loading your dashboard.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  const role = useMemo<Role>(() => {
    const value = dashboard?.user.role?.toLowerCase();

    if (value === "admin" || value === "volunteer") return value;
    return "donor";
  }, [dashboard?.user.role]);

  const stats = dashboard?.statistics;
  const recentRequests = dashboard?.recentRequests ?? [];

  const donorMetrics: Metric[] = [
    {
      label: "Total requests",
      value: numberValue(stats?.totalRequests),
      icon: ClipboardList,
      tone: "red",
      note: "Your donation activity",
    },
    {
      label: "Pending requests",
      value: numberValue(stats?.pendingRequests),
      icon: Clock3,
      tone: "rose",
      note: "Waiting for a response",
    },
    {
      label: "In progress",
      value: numberValue(stats?.inProgressRequests),
      icon: Activity,
      tone: "dark",
      note: "Currently being coordinated",
    },
    {
      label: "Completed",
      value: numberValue(stats?.completedRequests),
      icon: CheckCircle2,
      tone: "green",
      note: "Successfully completed",
    },
  ];

  // Admin and Volunteer share the same overview metrics.
  const staffMetrics: Metric[] = [
    {
      label: "Total users",
      value: numberValue(stats?.totalUsers),
      icon: Users,
      tone: "red",
      note: "Registered community members",
    },
    {
      label: "Total funding",
      value: `৳${numberValue(stats?.totalFunding).toLocaleString("en-US")}`,
      icon: HeartHandshake,
      tone: "green",
      note: "Total successfully received funding",
    },
    {
      label: "Donation requests",
      value: numberValue(stats?.totalRequests),
      icon: ClipboardList,
      tone: "dark",
      note: "Requests across the platform",
    },
  ];

  const metrics = role === "donor" ? donorMetrics : staffMetrics;

  const totalStatusRequests =
    numberValue(stats?.pendingRequests) +
    numberValue(stats?.inProgressRequests) +
    numberValue(stats?.completedRequests) +
    numberValue(stats?.canceledRequests);

  const firstName =
    dashboard?.user.name?.trim().split(/\s+/)[0] || "there";

  if (loading) {
    return (
      <main className="rs-dashboard">
        <div className="rs-loading-screen">
          <div className="rs-loading-mark">
            <Droplet size={34} />
          </div>
          <div className="rs-loading-line" />
          <p>Preparing your ROKTO-SETU workspace</p>
        </div>
      </main>
    );
  }

  if (error || !dashboard) {
    return (
      <main className="rs-dashboard">
        <div className="rs-error-screen">
          <span className="rs-error-icon">
            <XCircle size={28} />
          </span>

          <span className="rs-section-eyebrow">WORKSPACE UNAVAILABLE</span>
          <h1>We couldn&apos;t load your dashboard.</h1>
          <p>{error || "Please try again in a moment."}</p>

          <button
            type="button"
            className="rs-primary-button"
            onClick={() => void loadDashboard()}
          >
            <RefreshCw size={16} />
            Try again
          </button>
        </div>
      </main>
    );
  }

  return (
    <main className="rs-dashboard">
      <div className="rs-dashboard-inner">
        <GlassHero
          name={firstName}
          role={role}
          status={dashboard.user.status}
          reduceMotion={reduceMotion}
        />

        <section className="rs-metrics-section">
          <SectionHeading
            eyebrow="YOUR DASHBOARD"
            title="Your impact at a glance"
            description="A clear overview of activity across your workspace."
            action={
              <button
                type="button"
                className="rs-refresh-button"
                onClick={() => void loadDashboard()}
              >
                <RefreshCw size={15} />
                Refresh data
              </button>
            }
          />

          <div className="rs-metrics-grid">
            {metrics.map((metric, index) => (
              <AnimatedMetric
                key={metric.label}
                metric={metric}
                index={index}
                reduceMotion={reduceMotion}
              />
            ))}
          </div>
        </section>

        <section className="rs-content-grid">
          <motion.article
            className="rs-panel rs-progress-panel"
            initial={reduceMotion ? false : { opacity: 0, y: 22 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.18 }}
            transition={{ duration: reduceMotion ? 0 : 0.55 }}
          >
            <SectionHeading
              eyebrow="REQUEST OVERVIEW"
              title="Request progress"
              description="Current status of donation requests."
            />

            <div className="rs-progress-summary">
              <div className="rs-progress-total">
                <span>Total tracked requests</span>
                <strong>{totalStatusRequests.toLocaleString("en-US")}</strong>
              </div>

              <span className="rs-progress-icon">
                <Activity size={19} />
              </span>
            </div>

            <div className="rs-status-list">
              <StatusBar
                label="Pending"
                value={numberValue(stats?.pendingRequests)}
                total={totalStatusRequests}
                tone="rose"
              />

              <StatusBar
                label="In progress"
                value={numberValue(stats?.inProgressRequests)}
                total={totalStatusRequests}
                tone="red"
              />

              <StatusBar
                label="Completed"
                value={numberValue(stats?.completedRequests)}
                total={totalStatusRequests}
                tone="green"
              />

              <StatusBar
                label="Canceled"
                value={numberValue(stats?.canceledRequests)}
                total={totalStatusRequests}
                tone="canceled"
              />
            </div>

            <div className="rs-progress-footnote">
              <ShieldCheck size={15} />
              <span>Every request is part of a life-saving effort.</span>
            </div>
          </motion.article>

          <motion.article
            className="rs-panel rs-quick-panel"
            initial={reduceMotion ? false : { opacity: 0, y: 22 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.18 }}
            transition={{ duration: reduceMotion ? 0 : 0.55, delay: 0.08 }}
          >
            <SectionHeading
              eyebrow="QUICK ACCESS"
              title="What would you like to do?"
              description="Jump straight into the tools you use most."
            />

            <div className="rs-quick-links">
              {role === "donor" ? (
                <>
                  <Link
                    href="/dashboard/create-donation-request"
                    className="rs-quick-link"
                  >
                    <span className="rs-quick-icon rs-quick-red">
                      <Plus size={19} />
                    </span>
                    <span>
                      <strong>Create a request</strong>
                      <small>Ask the community for help</small>
                    </span>
                    <ArrowUpRight size={17} />
                  </Link>

                  <Link
                    href="/dashboard/my-donation-requests"
                    className="rs-quick-link"
                  >
                    <span className="rs-quick-icon rs-quick-rose">
                      <ClipboardList size={19} />
                    </span>
                    <span>
                      <strong>My donation requests</strong>
                      <small>Track your request activity</small>
                    </span>
                    <ArrowUpRight size={17} />
                  </Link>

                  <Link
                    href="/dashboard/profile"
                    className="rs-quick-link"
                  >
                    <span className="rs-quick-icon rs-quick-dark">
                      <UserRound size={19} />
                    </span>
                    <span>
                      <strong>Update profile</strong>
                      <small>Keep your details up to date</small>
                    </span>
                    <ArrowUpRight size={17} />
                  </Link>
                </>
              ) : role === "admin" ? (
                <>
                  <Link
                    href="/dashboard/all-blood-donation-request"
                    className="rs-quick-link"
                  >
                    <span className="rs-quick-icon rs-quick-red">
                      <ClipboardList size={19} />
                    </span>
                    <span>
                      <strong>All donation requests</strong>
                      <small>Review and manage requests</small>
                    </span>
                    <ArrowUpRight size={17} />
                  </Link>

                  <Link
                    href="/dashboard/all-users"
                    className="rs-quick-link"
                  >
                    <span className="rs-quick-icon rs-quick-rose">
                      <Users size={19} />
                    </span>
                    <span>
                      <strong>Manage members</strong>
                      <small>View community accounts</small>
                    </span>
                    <ArrowUpRight size={17} />
                  </Link>

                  <Link
                    href="/dashboard/funding"
                    className="rs-quick-link"
                  >
                    <span className="rs-quick-icon rs-quick-dark">
                      <HeartHandshake size={19} />
                    </span>
                    <span>
                      <strong>Funding</strong>
                      <small>Open funding management</small>
                    </span>
                    <ArrowUpRight size={17} />
                  </Link>
                </>
              ) : (
                <>
                  <Link
                    href="/dashboard/all-blood-donation-request"
                    className="rs-quick-link"
                  >
                    <span className="rs-quick-icon rs-quick-red">
                      <ClipboardList size={19} />
                    </span>
                    <span>
                      <strong>Review requests</strong>
                      <small>Coordinate donation activity</small>
                    </span>
                    <ArrowUpRight size={17} />
                  </Link>

                  <Link
                    href="/dashboard/profile"
                    className="rs-quick-link"
                  >
                    <span className="rs-quick-icon rs-quick-dark">
                      <UserRound size={19} />
                    </span>
                    <span>
                      <strong>My profile</strong>
                      <small>Review your account details</small>
                    </span>
                    <ArrowUpRight size={17} />
                  </Link>
                </>
              )}
            </div>
          </motion.article>
        </section>

        {role !== "donor" ? (
          <section className="rs-community-strip">
            <div className="rs-community-intro">
              <span className="rs-section-eyebrow">COMMUNITY SNAPSHOT</span>
              <h2>People powering the mission.</h2>
              <p>
                See how your community is growing across different roles.
              </p>
            </div>

            <div className="rs-community-stat">
              <span className="rs-community-icon">
                <HeartHandshake size={18} />
              </span>
              <strong>{numberValue(stats?.totalDonors)}</strong>
              <small>Donors</small>
            </div>

            <div className="rs-community-stat">
              <span className="rs-community-icon">
                <HandHeart size={18} />
              </span>
              <strong>{numberValue(stats?.totalVolunteers)}</strong>
              <small>Volunteers</small>
            </div>

            <div className="rs-community-stat">
              <span className="rs-community-icon">
                <ShieldCheck size={18} />
              </span>
              <strong>{numberValue(stats?.totalAdmins)}</strong>
              <small>Admins</small>
            </div>
          </section>
        ) : null}

        <section className="rs-recent-panel">
          <SectionHeading
            eyebrow={role === "donor" ? "YOUR ACTIVITY" : "LATEST ACTIVITY"}
            title={
              role === "donor"
                ? "Your recent requests"
                : "Recent donation requests"
            }
            description={
              role === "donor"
                ? "Keep track of the latest updates on your requests."
                : "A quick look at the latest request activity."
            }
            action={
              <Link
                href={
                  role === "donor"
                    ? "/dashboard/my-donation-requests"
                    : "/dashboard/all-blood-donation-request"
                }
                className="rs-text-link"
              >
                View all
                <ArrowRight size={16} />
              </Link>
            }
          />

          <RequestTable
            requests={
              role === "donor"
                ? recentRequests.slice(0, 3)
                : recentRequests.slice(0, 5)
            }
            emptyText={
              role === "donor"
                ? "Your donation requests will appear here when you create one."
                : "New donation requests will appear here when available."
            }
          />
        </section>

        <section className="rs-bottom-banner">
          <div className="rs-banner-symbol">
            <Droplet size={42} />
          </div>

          <div className="rs-banner-copy">
            <span>ONE COMMUNITY. COUNTLESS LIVES.</span>
            <h2>Small acts can create a lasting impact.</h2>
            <p>
              Every connection matters. Keep showing up for the people who need
              you.
            </p>
          </div>

          <div className="rs-banner-decoration" aria-hidden="true">
            <Droplet />
          </div>

          <Link
            href={
              role === "donor"
                ? "/dashboard/create-donation-request"
                : "/dashboard/all-blood-donation-request"
            }
            className="rs-banner-link"
          >
            {role === "donor" ? "Make an impact" : "Explore requests"}
            <ArrowUpRight size={17} />
          </Link>
        </section>

        <footer className="rs-dashboard-footer">
          <span>ROKTO-SETU</span>
          <span>Every drop connects a life.</span>
          <span>
            <Building2 size={13} />
            Built for humanity
          </span>
        </footer>
      </div>
    </main>
  );
}
