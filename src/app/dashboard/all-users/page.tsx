
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  Ban,
  Check,
  ChevronDown,
  CircleAlert,
  Crown,
  Droplet,
  Filter,
  LoaderCircle,
  Mail,
  RefreshCw,
  Search,
  ShieldCheck,
  ShieldUser,
  SlidersHorizontal,
  UserCheck,
  UserRound,
  Users,
  X,
} from "lucide-react";
import {
  AnimatePresence,
  motion,
  useReducedMotion,
} from "framer-motion";

import { apiRequest } from "@/lib/api";
import { authClient } from "@/lib/auth-client";
import "./all-users.css";

type UserRole = "admin" | "donor" | "volunteer";
type UserStatus = "active" | "blocked";

type ManagedUser = {
  id: string;
  name: string;
  email: string;
  image: string | null;
  role: UserRole;
  status: UserStatus;
  bloodGroup: string | null;
  district: string | null;
  upazila: string | null;
  createdAt: string | null;
  updatedAt: string | null;
};

type UserListResponse = {
  success: boolean;
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
  data: ManagedUser[];
  message?: string;
};

type UserActionResponse = {
  success: boolean;
  message?: string;
  data?: Partial<ManagedUser>;
};

type SummaryCounts = {
  total: number;
  donors: number;
  volunteers: number;
  admins: number;
  blocked: number;
};

type ActionState = {
  user: ManagedUser;
  type: "role" | "status";
  value: UserRole | UserStatus;
};

const PAGE_SIZE = 10;

const ROLE_OPTIONS: UserRole[] = ["donor", "volunteer", "admin"];

const pageStagger = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.09,
      delayChildren: 0.04,
    },
  },
};

const riseIn = {
  hidden: {
    opacity: 0,
    y: 18,
  },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.48,
      ease: [0.22, 1, 0.36, 1] as const,
    },
  },
};

function formatDate(value: string | null) {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return new Intl.DateTimeFormat("en-BD", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}

function getInitials(name: string) {
  return (
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? "")
      .join("") || "U"
  );
}

function getErrorMessage(error: unknown) {
  return error instanceof Error
    ? error.message
    : "Something went wrong. Please try again.";
}

export default function AllUsersPage() {
  const { data: session, isPending } = authClient.useSession();
  const reduceMotion = useReducedMotion();

  const currentUser = session?.user as
    | {
        name?: string;
        email?: string;
        role?: string;
        status?: string;
      }
    | undefined;

  const isAdmin = currentUser?.role?.toLowerCase() === "admin";

  const [users, setUsers] = useState<ManagedUser[]>([]);
  const [counts, setCounts] = useState<SummaryCounts>({
    total: 0,
    donors: 0,
    volunteers: 0,
    admins: 0,
    blocked: 0,
  });

  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");
  const [actionLoading, setActionLoading] = useState(false);
  const [action, setAction] = useState<ActionState | null>(null);
  const [notice, setNotice] = useState("");

  const queryString = useMemo(() => {
    const params = new URLSearchParams({
      page: String(page),
      limit: String(PAGE_SIZE),
    });

    if (search.trim()) params.set("search", search.trim());
    if (roleFilter !== "all") params.set("role", roleFilter);
    if (statusFilter !== "all") params.set("status", statusFilter);

    return params.toString();
  }, [page, search, roleFilter, statusFilter]);

  const loadUsers = useCallback(async (showRefresh = false) => {
    if (showRefresh) setRefreshing(true);
    else setLoading(true);

    setError("");

    try {
      const response = await apiRequest<UserListResponse>(
        `/api/users?${queryString}`,
      );

      if (!response?.success) {
        throw new Error(response?.message || "Unable to load users.");
      }

      setUsers(response.data ?? []);
      setTotal(response.total ?? 0);
      setTotalPages(response.totalPages ?? 0);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [queryString]);

  const loadSummary = useCallback(async () => {
    try {
      const requests = await Promise.all([
        apiRequest<UserListResponse>("/api/users?page=1&limit=1"),
        apiRequest<UserListResponse>("/api/users?role=donor&page=1&limit=1"),
        apiRequest<UserListResponse>("/api/users?role=volunteer&page=1&limit=1"),
        apiRequest<UserListResponse>("/api/users?role=admin&page=1&limit=1"),
        apiRequest<UserListResponse>("/api/users?status=blocked&page=1&limit=1"),
      ]);

      setCounts({
        total: requests[0].total ?? 0,
        donors: requests[1].total ?? 0,
        volunteers: requests[2].total ?? 0,
        admins: requests[3].total ?? 0,
        blocked: requests[4].total ?? 0,
      });
    } catch {
      // Keep the main user list usable if summary counts fail.
    }
  }, []);

  useEffect(() => {
    if (isPending || !session || !isAdmin) return;

    const timer = window.setTimeout(() => {
      void loadUsers();
    }, 250);

    return () => window.clearTimeout(timer);
  }, [isPending, session, isAdmin, loadUsers]);

  useEffect(() => {
    if (isPending || !session || !isAdmin) return;

    void loadSummary();
  }, [isPending, session, isAdmin, loadSummary]);

  useEffect(() => {
    if (!notice) return;

    const timer = window.setTimeout(() => setNotice(""), 3500);
    return () => window.clearTimeout(timer);
  }, [notice]);

  function handleSearch(value: string) {
    setSearch(value);
    setPage(1);
  }

  function handleRoleFilter(value: string) {
    setRoleFilter(value);
    setPage(1);
  }

  function handleStatusFilter(value: string) {
    setStatusFilter(value);
    setPage(1);
  }

  function openRoleAction(user: ManagedUser, value: UserRole) {
    if (user.role === value) return;

    setActionError("");
    setAction({ user, type: "role", value });
  }

  function openStatusAction(user: ManagedUser) {
    const nextStatus: UserStatus =
      user.status === "active" ? "blocked" : "active";

    setActionError("");
    setAction({ user, type: "status", value: nextStatus });
  }

  async function confirmAction() {
    if (!action) return;

    setActionLoading(true);
    setActionError("");

    const endpoint =
      action.type === "role"
        ? `/api/users/${action.user.id}/role`
        : `/api/users/${action.user.id}/status`;

    const body =
      action.type === "role"
        ? { role: action.value }
        : { status: action.value };

    try {
      const response = await apiRequest<UserActionResponse>(endpoint, {
        method: "PATCH",
        body: JSON.stringify(body),
      });

      if (!response?.success) {
        throw new Error(
          response?.message || "The action could not be completed.",
        );
      }

      const updatedValue = action.value;

      setUsers((current) =>
        current.map((user) =>
          user.id === action.user.id
            ? {
                ...user,
                ...(action.type === "role"
                  ? { role: updatedValue as UserRole }
                  : { status: updatedValue as UserStatus }),
              }
            : user,
        ),
      );

      setNotice(
        action.type === "role"
          ? `${action.user.name}'s role was updated.`
          : `${action.user.name}'s account was ${
              updatedValue === "active" ? "activated" : "blocked"
            }.`,
      );

      setAction(null);
      void loadSummary();
      void loadUsers(true);
    } catch (err) {
      setActionError(getErrorMessage(err));
    } finally {
      setActionLoading(false);
    }
  }

  const showingFrom = total === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;
  const showingTo = Math.min(page * PAGE_SIZE, total);

  if (isPending) {
    return (
      <main className="au-state-page">
        <div className="au-loading-orb">
          <LoaderCircle size={28} />
        </div>
        <p>Preparing user management...</p>
      </main>
    );
  }

  if (!session || !isAdmin) {
    return (
      <main className="au-state-page">
        <div className="au-state-icon au-state-icon--danger">
          <ShieldCheck size={28} />
        </div>
        <h1>Administrator access required</h1>
        <p>This area is available to authorized administrators only.</p>
        <a href="/dashboard" className="au-primary-link">
          <ArrowLeft size={16} />
          Back to dashboard
        </a>
      </main>
    );
  }

  return (
    <main className="au-page">
      <div className="au-background-glow au-background-glow--one" />
      <div className="au-background-glow au-background-glow--two" />

      <div className="au-container">
        <motion.header
          className="au-header"
          initial={reduceMotion ? false : { opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{
            duration: reduceMotion ? 0 : 0.5,
            ease: [0.22, 1, 0.36, 1],
          }}
        >
          <div>
            <div className="au-eyebrow">
              <span className="au-eyebrow-dot" />
              ADMINISTRATION
            </div>
            <h1>
              User <span>Management</span>
            </h1>
            <p className="au-header-description">
              Manage community members, access roles and account status from one place.
            </p>
          </div>

          <button
            type="button"
            className="au-refresh-button"
            onClick={() => {
              void loadUsers(true);
              void loadSummary();
            }}
            disabled={loading || refreshing}
          >
            <RefreshCw
              size={16}
              className={refreshing ? "au-spin" : ""}
            />
            <span>{refreshing ? "Refreshing" : "Refresh data"}</span>
          </button>
        </motion.header>

        <motion.section
          className="au-stats-grid"
          aria-label="User statistics"
          variants={reduceMotion ? undefined : pageStagger}
          initial={reduceMotion ? false : "hidden"}
          animate="visible"
        >
          <motion.article
            className="au-stat-card au-stat-card--primary"
            variants={reduceMotion ? undefined : riseIn}
            initial={reduceMotion ? false : "hidden"}
            animate="visible"
          >
            <div className="au-stat-top">
              <span className="au-stat-icon au-stat-icon--red">
                <Users size={20} />
              </span>
              <span className="au-stat-caption">Community</span>
            </div>
            <strong>{counts.total.toLocaleString("en-US")}</strong>
            <span className="au-stat-label">Total users</span>
            <div className="au-stat-bottom">
              <span>Registered members</span>
              <Activity size={15} />
            </div>
          </motion.article>

          <motion.article
            className="au-stat-card"
            variants={reduceMotion ? undefined : riseIn}
            initial={reduceMotion ? false : "hidden"}
            animate="visible"
          >
            <div className="au-stat-top">
              <span className="au-stat-icon au-stat-icon--rose">
                <Droplet size={20} />
              </span>
              <span className="au-stat-caption">Donations</span>
            </div>
            <strong>{counts.donors.toLocaleString("en-US")}</strong>
            <span className="au-stat-label">Donors</span>
            <div className="au-stat-bottom">
              <span>Blood donation community</span>
              <UserCheck size={15} />
            </div>
          </motion.article>

          <motion.article
            className="au-stat-card"
            variants={reduceMotion ? undefined : riseIn}
            initial={reduceMotion ? false : "hidden"}
            animate="visible"
          >
            <div className="au-stat-top">
              <span className="au-stat-icon au-stat-icon--violet">
                <ShieldUser size={20} />
              </span>
              <span className="au-stat-caption">Operations</span>
            </div>
            <strong>{counts.volunteers.toLocaleString("en-US")}</strong>
            <span className="au-stat-label">Volunteers</span>
            <div className="au-stat-bottom">
              <span>Community support team</span>
              <Users size={15} />
            </div>
          </motion.article>

          <motion.article
            className="au-stat-card"
            variants={reduceMotion ? undefined : riseIn}
            initial={reduceMotion ? false : "hidden"}
            animate="visible"
          >
            <div className="au-stat-top">
              <span className="au-stat-icon au-stat-icon--dark">
                <Crown size={20} />
              </span>
              <span className="au-stat-caption">Access</span>
            </div>
            <strong>{counts.admins.toLocaleString("en-US")}</strong>
            <span className="au-stat-label">Administrators</span>
            <div className="au-stat-bottom">
              <span>Platform administrators</span>
              <ShieldCheck size={15} />
            </div>
          </motion.article>
        </motion.section>

        <motion.section
          className="au-directory-card"
          initial={reduceMotion ? false : { opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{
            duration: reduceMotion ? 0 : 0.55,
            delay: reduceMotion ? 0 : 0.22,
            ease: [0.22, 1, 0.36, 1],
          }}
        >
          <div className="au-directory-heading">
            <div>
              <div className="au-section-kicker">
                <span />
                COMMUNITY DIRECTORY
              </div>
              <h2>All members</h2>
              <p>Search, review and manage registered accounts.</p>
            </div>

            <div className="au-directory-total">
              <span className="au-total-indicator" />
              <strong>{total.toLocaleString("en-US")}</strong>
              <span>matching users</span>
            </div>
          </div>

          <div className="au-toolbar">
            <div className="au-search-box">
              <Search size={18} />
              <input
                type="search"
                placeholder="Search by name or email..."
                value={search}
                onChange={(event) => handleSearch(event.target.value)}
                aria-label="Search users by name or email"
              />
              {search && (
                <button
                  type="button"
                  className="au-clear-search"
                  onClick={() => handleSearch("")}
                  aria-label="Clear search"
                >
                  <X size={15} />
                </button>
              )}
            </div>

            <label className="au-filter-control">
              <Filter size={16} />
              <select
                value={roleFilter}
                onChange={(event) => handleRoleFilter(event.target.value)}
                aria-label="Filter by role"
              >
                <option value="all">All roles</option>
                <option value="donor">Donors</option>
                <option value="volunteer">Volunteers</option>
                <option value="admin">Admins</option>
              </select>
              <ChevronDown size={15} />
            </label>

            <label className="au-filter-control">
              <SlidersHorizontal size={16} />
              <select
                value={statusFilter}
                onChange={(event) => handleStatusFilter(event.target.value)}
                aria-label="Filter by account status"
              >
                <option value="all">All status</option>
                <option value="active">Active</option>
                <option value="blocked">Blocked</option>
              </select>
              <ChevronDown size={15} />
            </label>
          </div>

          <div className="au-quick-status">
            <span className="au-quick-status-label">
              <span className="au-status-dot au-status-dot--active" />
              Active accounts
            </span>
            <strong>
              {Math.max(counts.total - counts.blocked, 0).toLocaleString("en-US")}
            </strong>
            <span className="au-quick-status-divider" />
            <span className="au-quick-status-label">
              <span className="au-status-dot au-status-dot--blocked" />
              Blocked accounts
            </span>
            <strong>{counts.blocked.toLocaleString("en-US")}</strong>
          </div>

          {error ? (
            <div className="au-error-state">
              <span className="au-error-icon">
                <CircleAlert size={22} />
              </span>
              <h3>Could not load users</h3>
              <p>{error}</p>
              <button
                type="button"
                onClick={() => void loadUsers(true)}
                className="au-retry-button"
              >
                <RefreshCw size={15} />
                Try again
              </button>
            </div>
          ) : loading ? (
            <div className="au-table-loading">
              <LoaderCircle size={27} className="au-spin" />
              <span>Loading community members...</span>
            </div>
          ) : users.length === 0 ? (
            <div className="au-empty-state">
              <span className="au-empty-icon">
                <Users size={26} />
              </span>
              <h3>No members found</h3>
              <p>Try changing your search or filters to find members.</p>
              <button
                type="button"
                onClick={() => {
                  handleSearch("");
                  handleRoleFilter("all");
                  handleStatusFilter("all");
                }}
              >
                Clear all filters
              </button>
            </div>
          ) : (
            <>
              <div className="au-table-wrap">
                <table className="au-table">
                  <thead>
                    <tr>
                      <th>Member</th>
                      <th>Blood group</th>
                      <th>Location</th>
                      <th>Role</th>
                      <th>Account status</th>
                      <th>Joined</th>
                      <th className="au-actions-heading">Manage</th>
                    </tr>
                  </thead>

                  <tbody>
                    {users.map((user, index) => (
                      <motion.tr
                        key={user.id}
                        initial={
                          reduceMotion ? false : { opacity: 0, y: 10 }
                        }
                        animate={{ opacity: 1, y: 0 }}
                        transition={{
                          duration: reduceMotion ? 0 : 0.38,
                          delay: reduceMotion
                            ? 0
                            : Math.min(index * 0.035, 0.28),
                          ease: [0.22, 1, 0.36, 1],
                        }}
                      >
                        <td>
                          <div className="au-member-cell">
                            <div className="au-avatar">
                              {user.image ? (
                                <img
                                  src={user.image}
                                  alt={user.name || "User avatar"}
                                  loading="lazy"
                                />
                              ) : (
                                <span>{getInitials(user.name)}</span>
                              )}
                            </div>
                            <div className="au-member-info">
                              <strong>{user.name || "Unnamed member"}</strong>
                              <span>
                                <Mail size={12} />
                                {user.email}
                              </span>
                            </div>
                          </div>
                        </td>

                        <td>
                          {user.bloodGroup ? (
                            <span className="au-blood-tag">
                              <Droplet size={13} />
                              {user.bloodGroup}
                            </span>
                          ) : (
                            <span className="au-muted-value">Not set</span>
                          )}
                        </td>

                        <td>
                          <div className="au-location-cell">
                            <strong>{user.district || "Not set"}</strong>
                            <span>{user.upazila || "Location unavailable"}</span>
                          </div>
                        </td>

                        <td>
                          <label className={`au-role-select au-role-${user.role}`}>
                            <select
                              value={user.role}
                              onChange={(event) =>
                                openRoleAction(
                                  user,
                                  event.target.value as UserRole,
                                )
                              }
                              aria-label={`Change role for ${user.name}`}
                              disabled={actionLoading}
                            >
                              {ROLE_OPTIONS.map((role) => (
                                <option key={role} value={role}>
                                  {role.charAt(0).toUpperCase() + role.slice(1)}
                                </option>
                              ))}
                            </select>
                            <ChevronDown size={13} />
                          </label>
                        </td>

                        <td>
                          <span
                            className={`au-status-pill au-status-pill--${user.status}`}
                          >
                            <span />
                            {user.status === "active" ? "Active" : "Blocked"}
                          </span>
                        </td>

                        <td>
                          <span className="au-date-value">
                            {formatDate(user.createdAt)}
                          </span>
                        </td>

                        <td>
                          <div className="au-row-actions">
                            <button
                              type="button"
                              className={`au-action-button ${
                                user.status === "active"
                                  ? "au-action-button--block"
                                  : "au-action-button--activate"
                              }`}
                              onClick={() => openStatusAction(user)}
                              title={
                                user.status === "active"
                                  ? "Block account"
                                  : "Activate account"
                              }
                              aria-label={
                                user.status === "active"
                                  ? `Block ${user.name}`
                                  : `Activate ${user.name}`
                              }
                              disabled={actionLoading}
                            >
                              {user.status === "active" ? (
                                <Ban size={15} />
                              ) : (
                                <Check size={15} />
                              )}
                            </button>
                          </div>
                        </td>
                      </motion.tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="au-mobile-list">
                {users.map((user, index) => (
                  <motion.article
                    className="au-mobile-user"
                    key={user.id}
                    initial={
                      reduceMotion ? false : { opacity: 0, y: 12 }
                    }
                    animate={{ opacity: 1, y: 0 }}
                    transition={{
                      duration: reduceMotion ? 0 : 0.4,
                      delay: reduceMotion
                        ? 0
                        : Math.min(index * 0.04, 0.28),
                      ease: [0.22, 1, 0.36, 1],
                    }}
                  >
                    <div className="au-mobile-user-top">
                      <div className="au-member-cell">
                        <div className="au-avatar">
                          {user.image ? (
                            <img
                              src={user.image}
                              alt={user.name || "User avatar"}
                              loading="lazy"
                            />
                          ) : (
                            <span>{getInitials(user.name)}</span>
                          )}
                        </div>
                        <div className="au-member-info">
                          <strong>{user.name || "Unnamed member"}</strong>
                          <span>{user.email}</span>
                        </div>
                      </div>
                      <span
                        className={`au-status-pill au-status-pill--${user.status}`}
                      >
                        <span />
                        {user.status === "active" ? "Active" : "Blocked"}
                      </span>
                    </div>

                    <div className="au-mobile-details">
                      <span>
                        <Droplet size={14} />
                        {user.bloodGroup || "Blood group not set"}
                      </span>
                      <span>
                        <UserRound size={14} />
                        {user.district || "Location not set"}
                      </span>
                      <span>
                        <ArrowDown size={14} />
                        Joined {formatDate(user.createdAt)}
                      </span>
                    </div>

                    <div className="au-mobile-actions">
                      <label className={`au-role-select au-role-${user.role}`}>
                        <select
                          value={user.role}
                          onChange={(event) =>
                            openRoleAction(user, event.target.value as UserRole)
                          }
                          aria-label={`Change role for ${user.name}`}
                          disabled={actionLoading}
                        >
                          {ROLE_OPTIONS.map((role) => (
                            <option key={role} value={role}>
                              {role.charAt(0).toUpperCase() + role.slice(1)}
                            </option>
                          ))}
                        </select>
                        <ChevronDown size={13} />
                      </label>

                      <button
                        type="button"
                        className={`au-mobile-status-action ${
                          user.status === "active"
                            ? "au-mobile-status-action--block"
                            : "au-mobile-status-action--activate"
                        }`}
                        onClick={() => openStatusAction(user)}
                        disabled={actionLoading}
                      >
                        {user.status === "active" ? (
                          <>
                            <Ban size={14} /> Block account
                          </>
                        ) : (
                          <>
                            <Check size={14} /> Activate account
                          </>
                        )}
                      </button>
                    </div>
                  </motion.article>
                ))}
              </div>
            </>
          )}

          {!loading && !error && users.length > 0 && (
            <footer className="au-pagination">
              <span>
                Showing <strong>{showingFrom}–{showingTo}</strong> of{" "}
                <strong>{total}</strong> members
              </span>

              <div className="au-pagination-controls">
                <button
                  type="button"
                  onClick={() => setPage((current) => Math.max(1, current - 1))}
                  disabled={page <= 1}
                  aria-label="Previous page"
                >
                  <ArrowLeft size={15} />
                  <span>Previous</span>
                </button>

                <span className="au-page-indicator">
                  {page} <i>/</i> {Math.max(totalPages, 1)}
                </span>

                <button
                  type="button"
                  onClick={() =>
                    setPage((current) =>
                      Math.min(Math.max(totalPages, 1), current + 1),
                    )
                  }
                  disabled={page >= totalPages}
                  aria-label="Next page"
                >
                  <span>Next</span>
                  <ArrowRight size={15} />
                </button>
              </div>
            </footer>
          )}
        </motion.section>

        <div className="au-footer-note">
          <ShieldCheck size={15} />
          <span>Account permissions are enforced by the server.</span>
          <span className="au-footer-separator" />
          <span>ROKTO-SETU Administration</span>
        </div>
      </div>

      <AnimatePresence>
        {action && (
          <motion.div
            className="au-modal-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reduceMotion ? 0 : 0.2 }}
            onMouseDown={(event) => {
              if (event.target === event.currentTarget && !actionLoading) {
                setAction(null);
                setActionError("");
              }
            }}
          >
            <motion.div
              className="au-confirm-modal"
              role="dialog"
              aria-modal="true"
              aria-labelledby="au-modal-title"
              initial={
                reduceMotion
                  ? { opacity: 0 }
                  : { opacity: 0, y: 18, scale: 0.97 }
              }
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={
                reduceMotion
                  ? { opacity: 0 }
                  : { opacity: 0, y: 12, scale: 0.98 }
              }
              transition={
                reduceMotion
                  ? { duration: 0 }
                  : {
                      type: "spring",
                      stiffness: 360,
                      damping: 28,
                      mass: 0.8,
                    }
              }
            >
              <button
                type="button"
                className="au-modal-close"
                onClick={() => {
                  if (!actionLoading) {
                    setAction(null);
                    setActionError("");
                  }
                }}
                aria-label="Close confirmation"
                disabled={actionLoading}
              >
                <X size={18} />
              </button>

              <div
                className={`au-modal-icon ${
                  action.type === "status" && action.value === "blocked"
                    ? "au-modal-icon--danger"
                    : "au-modal-icon--safe"
                }`}
              >
                {action.type === "role" ? (
                  <ShieldCheck size={25} />
                ) : action.value === "blocked" ? (
                  <Ban size={25} />
                ) : (
                  <UserCheck size={25} />
                )}
              </div>

              <span className="au-modal-kicker">CONFIRM ACCOUNT CHANGE</span>
              <h2 id="au-modal-title">
                {action.type === "role"
                  ? "Change member role?"
                  : action.value === "blocked"
                    ? "Block this account?"
                    : "Activate this account?"}
              </h2>

              <p>
                {action.type === "role" ? (
                  <>
                    <strong>{action.user.name}</strong> will be assigned the{" "}
                    <strong>{action.value}</strong> role.
                  </>
                ) : action.value === "blocked" ? (
                  <>
                    <strong>{action.user.name}</strong> will lose access to
                    protected account features until reactivated.
                  </>
                ) : (
                  <>
                    <strong>{action.user.name}</strong> will regain access to
                    protected account features.
                  </>
                )}
              </p>

              <div className="au-modal-member">
                <div className="au-avatar">
                  {action.user.image ? (
                    <img src={action.user.image} alt="" />
                  ) : (
                    <span>{getInitials(action.user.name)}</span>
                  )}
                </div>
                <div>
                  <strong>{action.user.name}</strong>
                  <span>{action.user.email}</span>
                </div>
              </div>

              {actionError && (
                <div className="au-modal-error">
                  <CircleAlert size={15} />
                  {actionError}
                </div>
              )}

              <div className="au-modal-actions">
                <button
                  type="button"
                  className="au-modal-cancel"
                  onClick={() => {
                    setAction(null);
                    setActionError("");
                  }}
                  disabled={actionLoading}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className="au-modal-confirm"
                  onClick={() => void confirmAction()}
                  disabled={actionLoading}
                >
                  {actionLoading ? (
                    <>
                      <LoaderCircle size={16} className="au-spin" />
                      Updating...
                    </>
                  ) : (
                    <>
                      <Check size={16} />
                      Confirm change
                    </>
                  )}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {notice && (
          <motion.div
            className="au-toast"
            role="status"
            initial={
              reduceMotion
                ? { opacity: 0 }
                : { opacity: 0, y: 15, x: 10 }
            }
            animate={{ opacity: 1, y: 0, x: 0 }}
            exit={
              reduceMotion
                ? { opacity: 0 }
                : { opacity: 0, y: 10 }
            }
            transition={{ duration: reduceMotion ? 0 : 0.25 }}
          >
            <span>
              <Check size={16} />
            </span>
            {notice}
            <button
              type="button"
              onClick={() => setNotice("")}
              aria-label="Dismiss notification"
            >
              <X size={15} />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </main>
  );
}
