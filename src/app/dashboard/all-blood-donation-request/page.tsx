
"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  Activity,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Droplet,
  Edit3,
  Hospital,
  LoaderCircle,
  MapPin,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
  UserRound,
  X,
  XCircle,
} from "lucide-react";
import Link from "next/link";
import { apiRequest } from "@/lib/api";
import { useSession } from "@/lib/auth-client";
import styles from "../my-donation-requests/my-donation-requests.module.css";

type RequestStatus = "pending" | "inprogress" | "done" | "canceled";
type StatusFilter = "all" | RequestStatus;

type RequestItem = {
  _id: string;
  requesterName: string;
  requesterEmail: string;
  recipientName: string;
  recipientDivision: string;
  recipientDistrict: string;
  recipientUpazila: string;
  hospitalName: string;
  fullAddress: string;
  bloodGroup: string;
  donationDate: string;
  donationTime: string;
  requestMessage?: string;
  status: RequestStatus;
  donorName?: string | null;
  donorEmail?: string | null;
  createdAt?: string;
};

type ListResponse = {
  success: boolean;
  total: number;
  totalPages: number;
  data: RequestItem[];
};

type ActionResponse = {
  success: boolean;
  message?: string;
  data?: RequestItem;
};

type SessionUser = {
  role?: string;
  status?: string;
};

const PAGE_SIZE = 8;

const filters: { label: string; value: StatusFilter }[] = [
  { label: "All requests", value: "all" },
  { label: "Pending", value: "pending" },
  { label: "In progress", value: "inprogress" },
  { label: "Completed", value: "done" },
  { label: "Canceled", value: "canceled" },
];

function formatStatus(status: RequestStatus) {
  const labels: Record<RequestStatus, string> = {
    pending: "Pending",
    inprogress: "In progress",
    done: "Completed",
    canceled: "Canceled",
  };

  return labels[status] || "Pending";
}

function formatDate(value?: string) {
  if (!value) return "Not provided";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;

  return new Intl.DateTimeFormat("en", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}

function formatTime(value?: string) {
  if (!value) return "Not provided";

  const match = value.match(/^(\d{1,2}):(\d{2})$/);
  if (!match) return value;

  const hour = Number(match[1]);
  return `${hour % 12 || 12}:${match[2]} ${hour >= 12 ? "PM" : "AM"}`;
}

function getStatusClass(status: RequestStatus) {
  return styles[`status_${status}`] || styles.status_pending;
}

function getInitials(value: string) {
  return value
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("") || "R";
}

function StatusBadge({ status }: { status: RequestStatus }) {
  const Icon =
    status === "done"
      ? CheckCircle2
      : status === "canceled"
        ? XCircle
        : status === "inprogress"
          ? Activity
          : Clock3;

  return (
    <span className={`${styles.statusBadge} ${getStatusClass(status)}`}>
      <Icon size={13} />
      {formatStatus(status)}
    </span>
  );
}

function RequestSkeleton() {
  return (
    <div className={styles.skeletonList}>
      {Array.from({ length: 5 }).map((_, index) => (
        <div className={styles.skeletonRow} key={index}>
          <span />
          <span />
          <span />
          <span />
        </div>
      ))}
    </div>
  );
}

export default function AllBloodDonationRequestsPage() {
  const session = useSession();
  const reduceMotion = useReducedMotion();

  const user = session.data?.user as SessionUser | undefined;
  const role = user?.role?.toLowerCase() || "";
  const isAdmin = role === "admin";
  const isVolunteer = role === "volunteer";
  const isAuthorized = isAdmin || isVolunteer;
  const isActive = user?.status?.toLowerCase() === "active";

  const [requests, setRequests] = useState<RequestItem[]>([]);
  const [filter, setFilter] = useState<StatusFilter>("all");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [actionError, setActionError] = useState("");
  const [updatingId, setUpdatingId] = useState("");

  const loadRequests = useCallback(async (refresh = false) => {
    if (refresh) setRefreshing(true);
    else setLoading(true);

    setError("");

    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: String(PAGE_SIZE),
      });

      if (filter !== "all") params.set("status", filter);

      const response = await apiRequest<ListResponse>(
        `/api/donation-requests?${params.toString()}`,
      );

      if (!response.success || !Array.isArray(response.data)) {
        throw new Error("The server returned an invalid request list.");
      }

      setRequests(response.data);
      setTotal(Number(response.total) || 0);
      setTotalPages(Math.max(1, Number(response.totalPages) || 1));
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load donation requests.",
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [filter, page]);

  useEffect(() => {
    if (session.isPending || !isAuthorized || !isActive) return;
    void loadRequests();
  }, [session.isPending, isAuthorized, isActive, loadRequests]);

  useEffect(() => {
    setPage(1);
  }, [filter]);

  useEffect(() => {
    if (!notice) return;
    const timeout = window.setTimeout(() => setNotice(""), 4200);
    return () => window.clearTimeout(timeout);
  }, [notice]);

  const counts = useMemo(() => ({
    pending: requests.filter((item) => item.status === "pending").length,
    inprogress: requests.filter((item) => item.status === "inprogress").length,
    done: requests.filter((item) => item.status === "done").length,
    canceled: requests.filter((item) => item.status === "canceled").length,
  }), [requests]);

  const visibleRequests = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return requests;

    return requests.filter((item) =>
      [
        item.requesterName,
        item.requesterEmail,
        item.recipientName,
        item.hospitalName,
        item.bloodGroup,
        item.recipientDivision,
        item.recipientDistrict,
        item.recipientUpazila,
        item.status,
      ]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(term)),
    );
  }, [requests, search]);

  const handleStatus = async (
    request: RequestItem,
    status: RequestStatus,
  ) => {
    if (!isAdmin) return;

    const confirmed = window.confirm(
      `Change the request status to ${formatStatus(status)}?`,
    );

    if (!confirmed) return;

    setUpdatingId(request._id);
    setActionError("");

    try {
      const response = await apiRequest<ActionResponse>(
        `/api/donation-requests/${request._id}/status`,
        {
          method: "PATCH",
          body: JSON.stringify({ status }),
        },
      );

      if (!response.success) {
        throw new Error(response.message || "Unable to update status.");
      }

      setNotice("Donation request status updated successfully.");
      await loadRequests(true);
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Unable to update status.",
      );
    } finally {
      setUpdatingId("");
    }
  };

  const handleDelete = async (request: RequestItem) => {
    if (!isAdmin) return;

    if (!window.confirm(
      `Permanently delete the donation request for ${request.recipientName}?`,
    )) return;

    setUpdatingId(request._id);
    setActionError("");

    try {
      const response = await apiRequest<ActionResponse>(
        `/api/donation-requests/${request._id}`,
        { method: "DELETE" },
      );

      if (!response.success) {
        throw new Error(response.message || "Unable to delete request.");
      }

      setNotice("Donation request deleted successfully.");

      if (requests.length === 1 && page > 1) {
        setPage((current) => current - 1);
      } else {
        await loadRequests(true);
      }
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Unable to delete request.",
      );
    } finally {
      setUpdatingId("");
    }
  };

  const statCards = [
    {
      label: "Total requests",
      value: total,
      note: "All submitted requests",
      icon: Droplet,
      className: styles.statRed,
    },
    {
      label: "Pending",
      value: counts.pending,
      note: "Awaiting a donor",
      icon: Clock3,
      className: styles.statAmber,
    },
    {
      label: "In progress",
      value: counts.inprogress,
      note: "Donation coordination",
      icon: Activity,
      className: styles.statViolet,
    },
    {
      label: "Completed",
      value: counts.done,
      note: "Successfully completed",
      icon: CheckCircle2,
      className: styles.statGreen,
    },
  ];

  if (session.isPending) {
    return (
      <main className={styles.page}>
        <div className={styles.loadingScreen}>
          <div className={styles.loadingMark}><Droplet size={27} /></div>
          <div className={styles.loadingTrack}><span /></div>
          <p>Preparing donation management workspace</p>
        </div>
      </main>
    );
  }

  if (!isAuthorized || !isActive) {
    return (
      <main className={styles.page}>
        <section className={styles.accessCard}>
          <div className={styles.accessIcon}><ShieldCheck size={27} /></div>
          <span className={styles.eyebrow}>REQUEST MANAGEMENT</span>
          <h1>Access is restricted</h1>
          <p>
            This workspace is available to active administrator and volunteer
            accounts only.
          </p>
          <Link href="/dashboard" className={styles.primaryButton}>
            Return to dashboard
          </Link>
        </section>
      </main>
    );
  }

  return (
    <main className={styles.page}>
      <div className={styles.pageInner}>
        <motion.section
          className={styles.hero}
          initial={reduceMotion ? false : { opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
        >
          <div className={styles.heroGlowOne} />
          <div className={styles.heroGlowTwo} />
          <div className={styles.heroGrid} />

          <div className={styles.heroCopy}>
            <div className={styles.brandLine}>
              <span className={styles.brandSymbol}>
                <Droplet size={19} fill="currentColor" />
              </span>
              <span>ROKTO-SETU</span>
              <i />
              <small>{isAdmin ? "ADMIN WORKSPACE" : "VOLUNTEER WORKSPACE"}</small>
            </div>

            <span className={styles.heroKicker}>
              <span className={styles.liveDot} />
              CENTRAL REQUEST MANAGEMENT
            </span>

            <h1>
              Every request.
              <br />
              <span>Every life matters.</span>
            </h1>

            <p>
              Monitor donation requests across the community, review their
              details and keep every donation connection moving.
            </p>

            <div className={styles.heroActions}>
              <button
                type="button"
                className={styles.heroPrimary}
                onClick={() => void loadRequests(true)}
                disabled={refreshing || loading}
              >
                <RefreshCw size={16} className={refreshing ? styles.spin : ""} />
                Refresh requests
              </button>
              <span className={styles.heroTrust}>
                <ShieldCheck size={15} />
                {isAdmin ? "Administrator access" : "Read-only workspace"}
              </span>
            </div>

            <div className={styles.heroMeta}>
              <span><Activity size={14} /> Community-wide tracking</span>
              <span><ShieldCheck size={14} /> Secure management</span>
            </div>
          </div>

          <div className={styles.heroArtwork} aria-hidden="true">
            <div className={styles.artHalo} />
            <motion.div
              className={styles.artGlass}
              animate={{ y: [0, -9, 0] }}
              transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
            >
              <div className={styles.artGlassTop}>
                <span className={styles.artLive}><i /> LIVE OVERVIEW</span>
                <span className={styles.artIndex}>RS / 03</span>
              </div>
              <div className={styles.artDrop}>
                <div className={styles.artDropCore}>
                  <Droplet size={57} strokeWidth={1.4} fill="currentColor" />
                </div>
                <span className={styles.artDropRing} />
                <span className={styles.artDropRingTwo} />
              </div>
              <div className={styles.artStatement}>
                <span>ONE COMMUNITY</span>
                <strong>Every Drop.<br />Every Life.</strong>
                <p>Keep every connection moving.</p>
              </div>
              <div className={styles.artWave}>
                {Array.from({ length: 23 }).map((_, index) => (
                  <motion.i
                    key={index}
                    animate={{ scaleY: [0.35, 0.8 + (index % 4) * 0.12, 0.35] }}
                    transition={{
                      duration: 1.5 + (index % 5) * 0.17,
                      delay: index * 0.035,
                      repeat: Infinity,
                    }}
                  />
                ))}
              </div>
              <div className={styles.artGlassBottom}>
                <span>GIVE HOPE</span>
                <span>KEEP LIFE FLOWING</span>
              </div>
            </motion.div>
          </div>
          <div className={styles.heroBottomLine} />
        </motion.section>

        <section className={styles.overviewSection}>
          <div className={styles.sectionHeading}>
            <div>
              <span className={styles.eyebrow}><i /> COMMUNITY OVERVIEW</span>
              <h2>Donation activity at a glance</h2>
              <p>A snapshot of the requests on the current page.</p>
            </div>
            <button
              type="button"
              className={styles.refreshButton}
              onClick={() => void loadRequests(true)}
              disabled={refreshing || loading}
            >
              <RefreshCw size={15} className={refreshing ? styles.spin : ""} />
              Refresh
            </button>
          </div>

          <div className={styles.statsGrid}>
            {statCards.map((item, index) => {
              const Icon = item.icon;

              return (
                <motion.article
                  key={item.label}
                  className={`${styles.statCard} ${item.className}`}
                  initial={reduceMotion ? false : { opacity: 0, y: 17 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.4, delay: index * 0.07 }}
                  whileHover={reduceMotion ? undefined : { y: -4 }}
                >
                  <div className={styles.statTop}>
                    <span className={styles.statIcon}><Icon size={20} /></span>
                  </div>
                  <span className={styles.statLabel}>{item.label}</span>
                  <strong className={styles.statValue}>
                    {loading ? "—" : item.value.toLocaleString("en-US")}
                  </strong>
                  <span className={styles.statNote}>{item.note}</span>
                  <div className={styles.statAccent} />
                </motion.article>
              );
            })}
          </div>
          <p className={styles.statFootnote}>
            <span /> Status breakdown reflects the currently loaded page.
          </p>
        </section>

        <section className={styles.requestsSection}>
          <div className={styles.sectionHeading}>
            <div>
              <span className={styles.eyebrow}><i /> REQUEST MANAGEMENT</span>
              <h2>All donation requests</h2>
              <p>Review requests submitted by donors across ROKTO-SETU.</p>
            </div>
            <span className={styles.heroTrust}>
              <UserRound size={15} />
              {isAdmin ? "Full management" : "View only"}
            </span>
          </div>

          <div className={styles.managementPanel}>
            <div className={styles.toolbar}>
              <div className={styles.filterTabs}>
                {filters.map((item) => (
                  <button
                    type="button"
                    key={item.value}
                    className={`${styles.filterTab} ${filter === item.value ? styles.filterActive : ""}`}
                    onClick={() => setFilter(item.value)}
                  >
                    {item.label}
                    {item.value === "all" ? <span>{total}</span> : null}
                  </button>
                ))}
              </div>

              <label className={styles.searchBox}>
                <Search size={16} />
                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search donor, recipient, hospital..."
                  aria-label="Search donation requests"
                />
                {search ? (
                  <button
                    type="button"
                    onClick={() => setSearch("")}
                    aria-label="Clear search"
                  >
                    <X size={14} />
                  </button>
                ) : null}
              </label>
            </div>

            {actionError ? (
              <div className={styles.errorNotice}>
                <XCircle size={17} />
                <span>{actionError}</span>
                <button type="button" onClick={() => setActionError("")}>
                  <X size={15} />
                </button>
              </div>
            ) : null}

            <AnimatePresence>
              {notice ? (
                <motion.div
                  className={styles.successNotice}
                  initial={{ opacity: 0, y: -7 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -5 }}
                >
                  <CheckCircle2 size={17} />
                  {notice}
                  <button type="button" onClick={() => setNotice("")}>
                    <X size={15} />
                  </button>
                </motion.div>
              ) : null}
            </AnimatePresence>

            {loading ? (
              <RequestSkeleton />
            ) : error ? (
              <div className={styles.emptyState}>
                <div className={styles.emptyIcon}><XCircle size={25} /></div>
                <h3>Unable to load donation requests</h3>
                <p>{error}</p>
                <button
                  type="button"
                  className={styles.primaryButton}
                  onClick={() => void loadRequests()}
                >
                  <RefreshCw size={15} /> Try again
                </button>
              </div>
            ) : visibleRequests.length === 0 ? (
              <div className={styles.emptyState}>
                <div className={styles.emptyIcon}>
                  <Search size={25} />
                </div>
                <h3>{search ? "No matching requests" : "No donation requests found"}</h3>
                <p>
                  {search
                    ? "Try another search term or clear your search."
                    : "New donation requests will appear here when donors submit them."}
                </p>
                {search ? (
                  <button
                    type="button"
                    className={styles.secondaryButton}
                    onClick={() => setSearch("")}
                  >
                    Clear search
                  </button>
                ) : null}
              </div>
            ) : (
              <>
                <div className={styles.tableWrap}>
                  <table className={styles.requestTable}>
                    <thead>
                      <tr>
                        <th>Requester</th>
                        <th>Recipient</th>
                        <th>Blood group</th>
                        <th>Location</th>
                        <th>Schedule</th>
                        <th>Status</th>
                        <th className={styles.actionHeading}>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {visibleRequests.map((request, index) => (
                        <motion.tr
                          key={request._id}
                          initial={reduceMotion ? false : { opacity: 0, y: 8 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ duration: 0.25, delay: index * 0.035 }}
                        >
                          <td>
                            <div className={styles.recipientCell}>
                              <span className={styles.recipientAvatar}>
                                {getInitials(request.requesterName || "Donor")}
                              </span>
                              <span className={styles.recipientDetails}>
                                <strong>{request.requesterName || "Unknown donor"}</strong>
                                <small>{request.requesterEmail || "Email unavailable"}</small>
                              </span>
                            </div>
                          </td>
                          <td>
                            <span className={styles.recipientDetails}>
                              <strong>{request.recipientName}</strong>
                              <small><Hospital size={12} /> {request.hospitalName}</small>
                            </span>
                          </td>
                          <td>
                            <span className={styles.bloodTag}>
                              <Droplet size={14} fill="currentColor" />
                              {request.bloodGroup}
                            </span>
                          </td>
                          <td>
                            <span className={styles.locationCell}>
                              <MapPin size={14} />
                              <span>
                                <strong>{request.recipientDistrict}</strong>
                                <small>{request.recipientUpazila}, {request.recipientDivision}</small>
                              </span>
                            </span>
                          </td>
                          <td>
                            <span className={styles.scheduleCell}>
                              <strong><CalendarDays size={13} /> {formatDate(request.donationDate)}</strong>
                              <small><Clock3 size={12} /> {formatTime(request.donationTime)}</small>
                            </span>
                          </td>
                          <td><StatusBadge status={request.status} /></td>
                          <td>
                            <div className={styles.rowActions}>
                              {isAdmin && request.status !== "done" && request.status !== "canceled" ? (
                                <>
                                  {request.status === "pending" ? (
                                    <button
                                      type="button"
                                      className={styles.doneAction}
                                      onClick={() => void handleStatus(request, "inprogress")}
                                      disabled={updatingId === request._id}
                                      title="Mark in progress"
                                    >
                                      {updatingId === request._id
                                        ? <LoaderCircle className={styles.spin} size={14} />
                                        : <Activity size={14} />}
                                      Start
                                    </button>
                                  ) : null}
                                  {request.status === "inprogress" ? (
                                    <button
                                      type="button"
                                      className={styles.doneAction}
                                      onClick={() => void handleStatus(request, "done")}
                                      disabled={updatingId === request._id}
                                      title="Mark completed"
                                    >
                                      {updatingId === request._id
                                        ? <LoaderCircle className={styles.spin} size={14} />
                                        : <Check size={14} />}
                                      Done
                                    </button>
                                  ) : null}
                                  <button
                                    type="button"
                                    className={styles.cancelAction}
                                    onClick={() => void handleStatus(request, "canceled")}
                                    disabled={updatingId === request._id}
                                    title="Cancel request"
                                  >
                                    <X size={15} />
                                  </button>
                                </>
                              ) : isAdmin ? (
                                <button
                                  type="button"
                                  className={styles.deleteAction}
                                  onClick={() => void handleDelete(request)}
                                  disabled={updatingId === request._id}
                                  title="Delete request"
                                >
                                  {updatingId === request._id
                                    ? <LoaderCircle className={styles.spin} size={14} />
                                    : <Trash2 size={15} />}
                                </button>
                              ) : (
                                <span className={styles.finalizedLabel}>
                                  <ShieldCheck size={14} />
                                  View only
                                </span>
                              )}
                            </div>
                          </td>
                        </motion.tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className={styles.tableFooter}>
                  <span>
                    Showing <strong>{visibleRequests.length}</strong> of{" "}
                    <strong>{total.toLocaleString("en-US")}</strong> requests
                  </span>
                  <div className={styles.pagination}>
                    <button
                      type="button"
                      onClick={() => setPage((current) => Math.max(1, current - 1))}
                      disabled={page <= 1 || loading}
                      aria-label="Previous page"
                    >
                      <ChevronLeft size={17} />
                    </button>
                    <span>
                      Page <strong>{page}</strong> of <strong>{totalPages}</strong>
                    </span>
                    <button
                      type="button"
                      onClick={() => setPage((current) => Math.min(totalPages, current + 1))}
                      disabled={page >= totalPages || loading}
                      aria-label="Next page"
                    >
                      <ChevronRight size={17} />
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        </section>

        <section className={styles.bottomBanner}>
          <div className={styles.bannerIcon}><ShieldCheck size={26} /></div>
          <div>
            <span>ONE COMMUNITY. COUNTLESS LIVES.</span>
            <h2>Every request deserves attention.</h2>
            <p>Keep the donation process transparent, coordinated and moving.</p>
          </div>
          <Link href="/dashboard">
            Dashboard <ChevronRight size={16} />
          </Link>
          <div className={styles.bannerOrb} />
        </section>

        <footer className={styles.pageFooter}>
          <strong>ROKTO-SETU</strong>
          <span>Every drop connects a life.</span>
          <span><ShieldCheck size={13} /> Secure request management</span>
        </footer>
      </div>
    </main>
  );
}
