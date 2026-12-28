"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  Activity,
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Droplet,
  Heart,
  Hospital,
  MapPin,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { apiRequest } from "@/lib/api";
import "./donation-requests.css";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

const BLOOD_GROUPS = [
  "A+",
  "A-",
  "B+",
  "B-",
  "AB+",
  "AB-",
  "O+",
  "O-",
];

const STATUSES = [
  { value: "", label: "All statuses" },
  { value: "pending", label: "Pending" },
  { value: "inprogress", label: "In progress" },
  { value: "done", label: "Completed" },
  { value: "canceled", label: "Canceled" },
];

type DonationStatus = "pending" | "inprogress" | "done" | "canceled";

type DonationRequest = {
  _id: string;
  recipientName: string;
  recipientDivision: string;
  recipientDistrict: string;
  recipientUpazila: string;
  hospitalName: string;
  fullAddress: string;
  bloodGroup: string;
  donationDate: string;
  donationTime: string;
  requestMessage: string;
  status: DonationStatus;
  createdAt: string;
  updatedAt: string;
};

type PublicResponse = {
  success: boolean;
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
  data: DonationRequest[];
  message?: string;
};

type SessionUser = {
  role?: string;
};

function formatDate(value: string) {
  if (!value) return "Date not set";

  const date = new Date(`${value}T00:00:00`);

  if (Number.isNaN(date.getTime())) return value;

  return new Intl.DateTimeFormat("en-BD", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  }).format(date);
}

function formatTime(value: string) {
  if (!value) return "Time not set";

  const [hours, minutes] = value.split(":").map(Number);

  if (Number.isNaN(hours) || Number.isNaN(minutes)) return value;

  const date = new Date();
  date.setHours(hours, minutes, 0, 0);

  return new Intl.DateTimeFormat("en-BD", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }).format(date);
}

function getStatusLabel(status: DonationStatus) {
  const labels: Record<DonationStatus, string> = {
    pending: "Pending",
    inprogress: "In progress",
    done: "Completed",
    canceled: "Canceled",
  };

  return labels[status] || status;
}

function getStatusClass(status: DonationStatus) {
  return `status-${status}`;
}

export default function DonationRequestsPage() {
  const { data: session } = authClient.useSession();
  const user = session?.user as SessionUser | undefined;
  const isDonor = user?.role === "donor";

  const [requests, setRequests] = useState<DonationRequest[]>([]);
  const [selectedRequest, setSelectedRequest] =
    useState<DonationRequest | null>(null);

  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [bloodGroup, setBloodGroup] = useState("");
  const [division, setDivision] = useState("");
  const [district, setDistrict] = useState("");
  const [upazila, setUpazila] = useState("");
  const [status, setStatus] = useState("");

  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [donatingId, setDonatingId] = useState("");
  const [notice, setNotice] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const queryString = useMemo(() => {
    const params = new URLSearchParams();

    params.set("page", String(page));
    params.set("limit", "12");

    if (search) params.set("search", search);
    if (bloodGroup) params.set("bloodGroup", bloodGroup);
    if (division.trim()) params.set("recipientDivision", division.trim());
    if (district.trim()) params.set("recipientDistrict", district.trim());
    if (upazila.trim()) params.set("recipientUpazila", upazila.trim());
    if (status) params.set("status", status);

    return params.toString();
  }, [page, search, bloodGroup, division, district, upazila, status]);

  const fetchRequests = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await fetch(
        `${API_BASE_URL}/api/donation-requests/public?${queryString}`,
        {
          method: "GET",
          cache: "no-store",
          headers: { Accept: "application/json" },
        },
      );

      const result = (await response.json()) as PublicResponse;

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Unable to load donation requests.");
      }

      setRequests(Array.isArray(result.data) ? result.data : []);
      setTotal(result.total || 0);
      setTotalPages(Math.max(1, result.totalPages || 1));
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong while loading requests.",
      );
      setRequests([]);
    } finally {
      setLoading(false);
    }
  }, [queryString]);

  useEffect(() => {
    void fetchRequests();
  }, [fetchRequests]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setPage(1);
      setSearch(searchInput.trim());
    }, 350);

    return () => window.clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    if (!notice) return;

    const timer = window.setTimeout(() => setNotice(null), 4200);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const applyFilters = () => {
    setPage(1);
    void fetchRequests();
  };

  const clearFilters = () => {
    setSearchInput("");
    setSearch("");
    setBloodGroup("");
    setDivision("");
    setDistrict("");
    setUpazila("");
    setStatus("");
    setPage(1);
  };

  const activeFilterCount = [
    bloodGroup,
    division,
    district,
    upazila,
    status,
  ].filter(Boolean).length;

  const hasFilters = Boolean(
    search ||
      searchInput ||
      bloodGroup ||
      division ||
      district ||
      upazila ||
      status,
  );

  const handleDonate = async (request: DonationRequest) => {
    if (!user) {
      window.location.href = "/login";
      return;
    }

    if (!isDonor) {
      setNotice({
        type: "error",
        message: "Only donor accounts can respond to donation requests.",
      });
      return;
    }

    if (request.status !== "pending") {
      setNotice({
        type: "error",
        message: "This request is no longer accepting donors.",
      });
      return;
    }

    const confirmed = window.confirm(
      `Would you like to respond to ${request.recipientName}'s ${request.bloodGroup} blood request?`,
    );

    if (!confirmed) return;

    setDonatingId(request._id);

    try {
      await apiRequest(`/api/donation-requests/${request._id}/donate`, {
        method: "POST",
      });

      setNotice({
        type: "success",
        message: "Your response has been submitted successfully.",
      });

      setSelectedRequest(null);
      await fetchRequests();
    } catch (err) {
      setNotice({
        type: "error",
        message:
          err instanceof Error
            ? err.message
            : "Unable to submit your response. Please try again.",
      });
    } finally {
      setDonatingId("");
    }
  };

  return (
    <main className="public-requests">
      <section className="requests-hero">
        <div className="requests-hero-image" aria-hidden="true" />
        <div className="requests-hero-shade" aria-hidden="true" />
        <div className="requests-hero-grain" aria-hidden="true" />

        <div className="requests-hero-inner">
          <motion.div
            className="requests-hero-content"
            initial={{ opacity: 0, y: 28 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, ease: [0.2, 0.7, 0.2, 1] }}
          >
            <div className="requests-eyebrow">
              <Activity size={19} strokeWidth={1.8} />
              <span>COMMUNITY BLOOD NETWORK</span>
            </div>

            <h1>
              Every request
              <br />
              deserves a
              <br />
              <span>lifeline.</span>
            </h1>

            <p className="requests-hero-description">
              Somewhere, someone is waiting for a match. Find a request,
              step forward, and turn a moment of compassion into a lifetime
              of hope.
            </p>

            <div className="requests-hero-actions">
              <a className="requests-primary-btn" href="#request-list">
                Explore requests
                <ArrowRight size={19} />
              </a>

              <Link className="requests-secondary-btn" href="/register">
                Become a donor
                <ArrowUpRight size={18} />
              </Link>
            </div>

            <div className="requests-hero-trust">
              <ShieldCheck size={19} />
              <span>Connected by compassion. United by life.</span>
            </div>
          </motion.div>

          <div className="requests-hero-art-label">
            <span className="art-label-line" />
            <span>ONE DROP. ONE LIFE. ONE COMMUNITY.</span>
          </div>
        </div>

        <div className="requests-stats">
          <div className="requests-stats-inner">
            <div className="request-stat">
              <Droplet className="request-stat-icon" />
              <div>
                <strong>{total.toString().padStart(2, "0")}</strong>
                <span>Matching requests</span>
              </div>
            </div>

            <div className="request-stat-divider" />

            <div className="request-stat">
              <div className="request-stat-icon blood-groups-icon">
                <span />
                <span />
                <span />
                <span />
              </div>
              <div>
                <strong>08</strong>
                <span>Blood groups</span>
              </div>
            </div>

            <div className="request-stat-divider" />

            <div className="request-stat">
              <Heart className="request-stat-icon" />
              <div>
                <strong>01</strong>
                <span>Shared mission</span>
              </div>
            </div>

            <div className="requests-stat-message">
              <Activity size={27} />
              <span>Every drop matters</span>
            </div>
          </div>
        </div>
      </section>

      <section className="requests-main-section" id="request-list">
        <div className="requests-main-inner">
          <motion.div
            className="requests-section-heading"
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 0.55 }}
          >
            <div>
              <div className="requests-section-kicker">
                <span />
                MAKE A DIFFERENCE
              </div>

              <h2>
                Find a request.
                <br />
                Be someone&apos;s <span>hero.</span>
              </h2>

              <p>
                Explore community requests and find where your blood
                donation can help.
              </p>
            </div>

            <div className="requests-match-card">
              <Droplet size={43} />
              <div>
                <strong>{total}</strong>
                <span>matching requests</span>
              </div>
            </div>
          </motion.div>

          <div className="requests-workspace">
            <aside className="requests-filter-panel">
              <div className="filter-panel-heading">
                <div className="filter-panel-title">
                  <SlidersHorizontal size={19} />
                  <h3>Find a match</h3>
                </div>
                {activeFilterCount > 0 && (
                  <span className="filter-count">{activeFilterCount}</span>
                )}
              </div>

              <label className="filter-label" htmlFor="request-search">
                Search requests
              </label>
              <div className="filter-search-wrap">
                <Search size={17} />
                <input
                  id="request-search"
                  type="search"
                  value={searchInput}
                  onChange={(event) => setSearchInput(event.target.value)}
                  placeholder="Name, hospital, location..."
                />
              </div>

              <div className="filter-divider" />

              <label className="filter-label" htmlFor="blood-group">
                Blood group
              </label>
              <select
                id="blood-group"
                value={bloodGroup}
                onChange={(event) => setBloodGroup(event.target.value)}
              >
                <option value="">All blood groups</option>
                {BLOOD_GROUPS.map((group) => (
                  <option key={group} value={group}>
                    {group}
                  </option>
                ))}
              </select>

              <label className="filter-label" htmlFor="division">
                Division
              </label>
              <input
                id="division"
                value={division}
                onChange={(event) => setDivision(event.target.value)}
                placeholder="e.g. Dhaka"
              />

              <label className="filter-label" htmlFor="district">
                District
              </label>
              <input
                id="district"
                value={district}
                onChange={(event) => setDistrict(event.target.value)}
                placeholder="e.g. Dhaka"
              />

              <label className="filter-label" htmlFor="upazila">
                Upazila
              </label>
              <input
                id="upazila"
                value={upazila}
                onChange={(event) => setUpazila(event.target.value)}
                placeholder="e.g. Dhanmondi"
              />

              <label className="filter-label" htmlFor="request-status">
                Request status
              </label>
              <select
                id="request-status"
                value={status}
                onChange={(event) => setStatus(event.target.value)}
              >
                {STATUSES.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.label}
                  </option>
                ))}
              </select>

              <button
                type="button"
                className="filter-apply-btn"
                onClick={applyFilters}
              >
                Apply filters
                <ArrowRight size={17} />
              </button>

              {hasFilters && (
                <button
                  type="button"
                  className="filter-clear-btn"
                  onClick={clearFilters}
                >
                  Clear all filters
                </button>
              )}

              <div className="filter-help">
                <ShieldCheck size={17} />
                <span>Every response can make a real difference.</span>
              </div>
            </aside>

            <div className="requests-results">
              <div className="requests-results-toolbar">
                <div>
                  <span className="results-overline">COMMUNITY LISTINGS</span>
                  <h3>Donation requests</h3>
                  <p>
                    Showing {requests.length} of {total} requests
                  </p>
                </div>
                <div className="results-updated">
                  <span className="results-dot" />
                  Community requests
                </div>
              </div>

              {loading ? (
                <div className="requests-loading">
                  <div className="loading-drop">
                    <Droplet size={30} />
                  </div>
                  <strong>Finding people who need you...</strong>
                  <span>Loading community requests</span>
                </div>
              ) : error ? (
                <div className="requests-state-card">
                  <div className="state-icon state-error">
                    <Activity size={25} />
                  </div>
                  <h3>We couldn&apos;t load requests</h3>
                  <p>{error}</p>
                  <button type="button" onClick={() => void fetchRequests()}>
                    Try again <ArrowRight size={16} />
                  </button>
                </div>
              ) : requests.length === 0 ? (
                <div className="requests-state-card">
                  <div className="state-icon">
                    <Droplet size={26} />
                  </div>
                  <h3>No matching requests yet</h3>
                  <p>
                    There are no requests matching these filters right now.
                    Try changing your search or check back later.
                  </p>
                  {hasFilters && (
                    <button type="button" onClick={clearFilters}>
                      Clear filters <ArrowRight size={16} />
                    </button>
                  )}
                </div>
              ) : (
                <motion.div
                  className="requests-card-grid"
                  initial="hidden"
                  animate="show"
                  variants={{
                    hidden: {},
                    show: { transition: { staggerChildren: 0.07 } },
                  }}
                >
                  {requests.map((request) => (
                    <motion.article
                      className="public-request-card"
                      key={request._id}
                      variants={{
                        hidden: { opacity: 0, y: 18 },
                        show: { opacity: 1, y: 0 },
                      }}
                      transition={{ duration: 0.4 }}
                      whileHover={{ y: -4 }}
                    >
                      <div className="request-card-top">
                        <div className="request-blood-group">
                          <span className="blood-drop-mini">
                            <Droplet size={17} fill="currentColor" />
                          </span>
                          <strong>{request.bloodGroup}</strong>
                        </div>
                        <span
                          className={`request-status ${getStatusClass(request.status)}`}
                        >
                          <span />
                          {getStatusLabel(request.status)}
                        </span>
                      </div>

                      <div className="request-card-recipient">
                        <span className="card-field-label">RECIPIENT</span>
                        <h3>{request.recipientName}</h3>
                      </div>

                      <div className="request-card-location">
                        <Hospital size={17} />
                        <span>{request.hospitalName}</span>
                      </div>

                      <div className="request-card-location">
                        <MapPin size={17} />
                        <span>
                          {[
                            request.recipientUpazila,
                            request.recipientDistrict,
                          ]
                            .filter(Boolean)
                            .join(", ")}
                        </span>
                      </div>

                      <div className="request-card-meta">
                        <div>
                          <CalendarDays size={16} />
                          <span>{formatDate(request.donationDate)}</span>
                        </div>
                        <div>
                          <Clock3 size={16} />
                          <span>{formatTime(request.donationTime)}</span>
                        </div>
                      </div>

                      {request.requestMessage && (
                        <p className="request-card-message">
                          {request.requestMessage}
                        </p>
                      )}

                      <div className="request-card-actions">
                        <button
                          type="button"
                          className="request-view-btn"
                          onClick={() => setSelectedRequest(request)}
                        >
                          View details
                          <ArrowUpRight size={16} />
                        </button>

                        {request.status === "pending" && (
                          <button
                            type="button"
                            className="request-donate-btn"
                            disabled={donatingId === request._id}
                            onClick={() => void handleDonate(request)}
                          >
                            {donatingId === request._id
                              ? "Sending..."
                              : "Donate"}
                            <Heart size={16} />
                          </button>
                        )}
                      </div>
                    </motion.article>
                  ))}
                </motion.div>
              )}

              {!loading && !error && totalPages > 1 && (
                <div className="requests-pagination">
                  <span>
                    Page {page} of {totalPages}
                  </span>
                  <div>
                    <button
                      type="button"
                      aria-label="Previous page"
                      disabled={page <= 1}
                      onClick={() => setPage((current) => current - 1)}
                    >
                      <ChevronLeft size={19} />
                    </button>
                    <button
                      type="button"
                      aria-label="Next page"
                      disabled={page >= totalPages}
                      onClick={() => setPage((current) => current + 1)}
                    >
                      <ChevronRight size={19} />
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      <section className="requests-bottom-cta">
        <div className="bottom-cta-inner">
          <div className="bottom-cta-icon">
            <Heart size={28} />
          </div>
          <div>
            <span>YOUR ONE ACT CAN CHANGE EVERYTHING</span>
            <h2>Someone&apos;s tomorrow may begin with you.</h2>
            <p>Be the reason someone gets another chance at life.</p>
          </div>
          <Link href="/register">
            Become a donor <ArrowUpRight size={18} />
          </Link>
        </div>
      </section>

      <AnimatePresence>
        {selectedRequest && (
          <motion.div
            className="request-modal-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) {
                setSelectedRequest(null);
              }
            }}
          >
            <motion.div
              className="request-detail-modal"
              role="dialog"
              aria-modal="true"
              aria-labelledby="request-modal-title"
              initial={{ opacity: 0, y: 25, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 15, scale: 0.98 }}
              transition={{ duration: 0.25 }}
            >
              <div className="request-modal-header">
                <div>
                  <span>DONATION REQUEST</span>
                  <h2 id="request-modal-title">Request details</h2>
                </div>
                <button
                  type="button"
                  aria-label="Close details"
                  onClick={() => setSelectedRequest(null)}
                >
                  <X size={20} />
                </button>
              </div>

              <div className="request-modal-blood">
                <div className="modal-blood-icon">
                  <Droplet size={31} fill="currentColor" />
                </div>
                <div>
                  <span>REQUIRED BLOOD GROUP</span>
                  <strong>{selectedRequest.bloodGroup}</strong>
                </div>
                <span
                  className={`request-status ${getStatusClass(selectedRequest.status)}`}
                >
                  <span />
                  {getStatusLabel(selectedRequest.status)}
                </span>
              </div>

              <div className="request-modal-recipient">
                <span>RECIPIENT</span>
                <h3>{selectedRequest.recipientName}</h3>
              </div>

              <div className="request-detail-grid">
                <div>
                  <Hospital size={17} />
                  <span>
                    <small>Hospital</small>
                    <strong>{selectedRequest.hospitalName || "Not provided"}</strong>
                  </span>
                </div>
                <div>
                  <MapPin size={17} />
                  <span>
                    <small>Location</small>
                    <strong>
                      {[
                        selectedRequest.recipientUpazila,
                        selectedRequest.recipientDistrict,
                        selectedRequest.recipientDivision,
                      ]
                        .filter(Boolean)
                        .join(", ") || "Not provided"}
                    </strong>
                  </span>
                </div>
                <div>
                  <CalendarDays size={17} />
                  <span>
                    <small>Donation date</small>
                    <strong>{formatDate(selectedRequest.donationDate)}</strong>
                  </span>
                </div>
                <div>
                  <Clock3 size={17} />
                  <span>
                    <small>Donation time</small>
                    <strong>{formatTime(selectedRequest.donationTime)}</strong>
                  </span>
                </div>
              </div>

              <div className="request-modal-address">
                <span>FULL ADDRESS</span>
                <p>{selectedRequest.fullAddress || "No address provided."}</p>
              </div>

              {selectedRequest.requestMessage && (
                <div className="request-modal-message">
                  <span>MESSAGE FROM REQUESTER</span>
                  <p>{selectedRequest.requestMessage}</p>
                </div>
              )}

              {!user && (
                <p className="request-modal-hint">
                  Please sign in with a donor account to respond to this request.
                </p>
              )}

              {user && !isDonor && (
                <p className="request-modal-hint">
                  Only donor accounts can respond to donation requests.
                </p>
              )}

              <div className="request-modal-actions">
                <button
                  type="button"
                  className="request-modal-cancel"
                  onClick={() => setSelectedRequest(null)}
                >
                  Close
                </button>

                {selectedRequest.status === "pending" && (
                  <button
                    type="button"
                    className="request-modal-donate"
                    disabled={donatingId === selectedRequest._id}
                    onClick={() => void handleDonate(selectedRequest)}
                  >
                    {donatingId === selectedRequest._id
                      ? "Submitting..."
                      : "I want to donate"}
                    <Heart size={17} />
                  </button>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {notice && (
          <motion.div
            className={`requests-toast toast-${notice.type}`}
            initial={{ opacity: 0, y: 20, x: 20 }}
            animate={{ opacity: 1, y: 0, x: 0 }}
            exit={{ opacity: 0, y: 12 }}
          >
            <span className="toast-icon">
              {notice.type === "success" ? (
                <Check size={17} />
              ) : (
                <X size={17} />
              )}
            </span>
            <p>{notice.message}</p>
            <button
              type="button"
              aria-label="Dismiss notification"
              onClick={() => setNotice(null)}
            >
              <X size={16} />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </main>
  );
}