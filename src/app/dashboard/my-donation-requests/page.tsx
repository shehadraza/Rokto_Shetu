
"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  Activity,
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Droplet,
  Edit3,
  HeartPulse,
  Hospital,
  LoaderCircle,
  MapPin,
  Plus,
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
import styles from "./my-donation-requests.module.css";

type RequestStatus = "pending" | "inprogress" | "done" | "canceled";
type StatusFilter = "all" | RequestStatus;

type RequestItem = {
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
  requestMessage?: string;
  status: RequestStatus;
  donorName?: string;
  donorEmail?: string;
  createdAt?: string;
  updatedAt?: string;
};

type DonationListResponse = {
  success: boolean;
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
  data: RequestItem[];
};

type SingleResponse = {
  success: boolean;
  message?: string;
  data?: RequestItem;
};

type FormValues = {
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

const emptyForm: FormValues = {
  recipientName: "",
  recipientDivision: "",
  recipientDistrict: "",
  recipientUpazila: "",
  hospitalName: "",
  fullAddress: "",
  bloodGroup: "",
  donationDate: "",
  donationTime: "",
  requestMessage: "",
};

const bloodGroups = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];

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
  if (!value) return "Date not set";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;

  return new Intl.DateTimeFormat("en", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}

function formatTime(value?: string) {
  if (!value) return "Time not set";

  const match = value.match(/^(\d{1,2}):(\d{2})$/);
  if (!match) return value;

  const hour = Number(match[1]);
  const minute = match[2];
  const suffix = hour >= 12 ? "PM" : "AM";
  const formattedHour = hour % 12 || 12;

  return `${formattedHour}:${minute} ${suffix}`;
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

function toDateInput(value: string) {
  if (!value) return "";

  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return value;

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function getFormValues(request: RequestItem): FormValues {
  return {
    recipientName: request.recipientName || "",
    recipientDivision: request.recipientDivision || "",
    recipientDistrict: request.recipientDistrict || "",
    recipientUpazila: request.recipientUpazila || "",
    hospitalName: request.hospitalName || "",
    fullAddress: request.fullAddress || "",
    bloodGroup: request.bloodGroup || "",
    donationDate: toDateInput(request.donationDate),
    donationTime: request.donationTime || "",
    requestMessage: request.requestMessage || "",
  };
}

function GlassArtwork() {
  return (
    <div className={styles.heroArtwork} aria-hidden="true">
      <div className={styles.artHalo} />
      <div className={styles.artOrbit}>
        <span />
        <span />
        <span />
      </div>

      <motion.div
        className={styles.artGlass}
        animate={{ y: [0, -9, 0], rotateX: [0, 2, 0] }}
        transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
      >
        <div className={styles.artGlassTop}>
          <span className={styles.artLive}>
            <i />
            LIFE IN MOTION
          </span>
          <span className={styles.artIndex}>RS / 02</span>
        </div>

        <div className={styles.artDrop}>
          <div className={styles.artDropCore}>
            <Droplet size={57} strokeWidth={1.4} fill="currentColor" />
          </div>
          <span className={styles.artDropRing} />
          <span className={styles.artDropRingTwo} />
        </div>

        <div className={styles.artStatement}>
          <span>YOUR REQUESTS. YOUR IMPACT.</span>
          <strong>
            Every Drop.
            <br />
            Every Life.
          </strong>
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
                ease: "easeInOut",
              }}
            />
          ))}
        </div>

        <div className={styles.artGlassBottom}>
          <span>GIVE HOPE</span>
          <span>KEEP LIFE FLOWING</span>
        </div>
      </motion.div>

      <motion.div
        className={styles.artFloatingTag}
        animate={{ y: [0, -6, 0] }}
        transition={{ duration: 4.5, repeat: Infinity, ease: "easeInOut" }}
      >
        
      </motion.div>

      <span className={styles.artSparkOne} />
      <span className={styles.artSparkTwo} />
    </div>
  );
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
      <Icon size={13} strokeWidth={2.4} />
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

function EditModal({
  request,
  saving,
  onClose,
  onSave,
}: {
  request: RequestItem;
  saving: boolean;
  onClose: () => void;
  onSave: (values: FormValues) => void;
}) {
  const [values, setValues] = useState<FormValues>(() => getFormValues(request));
  const [formError, setFormError] = useState("");

  const updateField = (field: keyof FormValues, value: string) => {
    setValues((current) => ({ ...current, [field]: value }));
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError("");

    const requiredFields: (keyof FormValues)[] = [
      "recipientName",
      "recipientDivision",
      "recipientDistrict",
      "recipientUpazila",
      "hospitalName",
      "fullAddress",
      "bloodGroup",
      "donationDate",
      "donationTime",
    ];

    const missing = requiredFields.some(
      (field) => !values[field].trim(),
    );

    if (missing) {
      setFormError("Please complete all required fields before updating.");
      return;
    }

    if (values.donationDate < new Date().toISOString().slice(0, 10)) {
      setFormError("Donation date cannot be in the past.");
      return;
    }

    onSave(values);
  };

  return (
    <motion.div
      className={styles.modalBackdrop}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !saving) onClose();
      }}
    >
      <motion.section
        className={styles.editModal}
        role="dialog"
        aria-modal="true"
        aria-labelledby="edit-request-title"
        initial={{ opacity: 0, y: 24, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 18, scale: 0.98 }}
        transition={{ duration: 0.25, ease: "easeOut" }}
      >
        <div className={styles.modalHeader}>
          <div className={styles.modalHeadingIcon}>
            <Edit3 size={19} />
          </div>
          <div>
            <span className={styles.modalEyebrow}>REQUEST MANAGEMENT</span>
            <h2 id="edit-request-title">Edit donation request</h2>
            <p>Update the recipient and donation details.</p>
          </div>
          <button
            type="button"
            className={styles.modalClose}
            onClick={onClose}
            disabled={saving}
            aria-label="Close edit dialog"
          >
            <X size={19} />
          </button>
        </div>

        <form className={styles.editForm} onSubmit={handleSubmit}>
          <div className={styles.editFormGrid}>
            <label className={styles.formField}>
              <span>Recipient name <b>*</b></span>
              <input
                value={values.recipientName}
                onChange={(event) => updateField("recipientName", event.target.value)}
                maxLength={100}
                required
              />
            </label>

            <label className={styles.formField}>
              <span>Blood group <b>*</b></span>
              <select
                value={values.bloodGroup}
                onChange={(event) => updateField("bloodGroup", event.target.value)}
                required
              >
                <option value="">Select blood group</option>
                {bloodGroups.map((group) => (
                  <option value={group} key={group}>{group}</option>
                ))}
              </select>
            </label>

            <label className={styles.formField}>
              <span>Division <b>*</b></span>
              <input
                value={values.recipientDivision}
                onChange={(event) => updateField("recipientDivision", event.target.value)}
                maxLength={100}
                required
              />
            </label>

            <label className={styles.formField}>
              <span>District <b>*</b></span>
              <input
                value={values.recipientDistrict}
                onChange={(event) => updateField("recipientDistrict", event.target.value)}
                maxLength={100}
                required
              />
            </label>

            <label className={styles.formField}>
              <span>Upazila <b>*</b></span>
              <input
                value={values.recipientUpazila}
                onChange={(event) => updateField("recipientUpazila", event.target.value)}
                maxLength={100}
                required
              />
            </label>

            <label className={styles.formField}>
              <span>Hospital / clinic <b>*</b></span>
              <input
                value={values.hospitalName}
                onChange={(event) => updateField("hospitalName", event.target.value)}
                maxLength={150}
                required
              />
            </label>

            <label className={`${styles.formField} ${styles.formFieldWide}`}>
              <span>Full address <b>*</b></span>
              <input
                value={values.fullAddress}
                onChange={(event) => updateField("fullAddress", event.target.value)}
                maxLength={500}
                required
              />
            </label>

            <label className={styles.formField}>
              <span>Donation date <b>*</b></span>
              <input
                type="date"
                min={new Date().toISOString().slice(0, 10)}
                value={values.donationDate}
                onChange={(event) => updateField("donationDate", event.target.value)}
                required
              />
            </label>

            <label className={styles.formField}>
              <span>Donation time <b>*</b></span>
              <input
                type="time"
                value={values.donationTime}
                onChange={(event) => updateField("donationTime", event.target.value)}
                required
              />
            </label>

            <label className={`${styles.formField} ${styles.formFieldWide}`}>
              <span>Additional message</span>
              <textarea
                value={values.requestMessage}
                onChange={(event) => updateField("requestMessage", event.target.value)}
                maxLength={1000}
                rows={3}
                placeholder="Add any helpful information for potential donors..."
              />
              <small>{values.requestMessage.length}/1000 characters</small>
            </label>
          </div>

          {formError ? (
            <div className={styles.modalError}>
              <XCircle size={16} />
              {formError}
            </div>
          ) : null}

          <div className={styles.modalFooter}>
            <button
              type="button"
              className={styles.secondaryButton}
              onClick={onClose}
              disabled={saving}
            >
              Cancel
            </button>
            <button
              type="submit"
              className={styles.primaryButton}
              disabled={saving}
            >
              {saving ? <LoaderCircle className={styles.spin} size={16} /> : <Check size={16} />}
              {saving ? "Saving changes..." : "Save changes"}
            </button>
          </div>
        </form>
      </motion.section>
    </motion.div>
  );
}

function ConfirmDeleteModal({
  request,
  deleting,
  onClose,
  onConfirm,
}: {
  request: RequestItem;
  deleting: boolean;
  onClose: () => void;
  onConfirm: () => void;
}) {
  return (
    <motion.div
      className={styles.modalBackdrop}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !deleting) onClose();
      }}
    >
      <motion.section
        className={styles.confirmModal}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="delete-request-title"
        initial={{ opacity: 0, y: 20, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 14, scale: 0.98 }}
      >
        <div className={styles.deleteIcon}>
          <Trash2 size={23} />
        </div>
        <span className={styles.modalEyebrow}>PLEASE CONFIRM</span>
        <h2 id="delete-request-title">Delete this request?</h2>
        <p>
          The request for <strong>{request.recipientName}</strong> will be
          permanently deleted. This action cannot be undone.
        </p>
        <div className={styles.deleteRequestInfo}>
          <span className={styles.deleteBlood}>{request.bloodGroup}</span>
          <span>
            <strong>{request.hospitalName}</strong>
            <small>{formatDate(request.donationDate)}</small>
          </span>
        </div>
        <div className={styles.modalFooter}>
          <button
            type="button"
            className={styles.secondaryButton}
            onClick={onClose}
            disabled={deleting}
          >
            Keep request
          </button>
          <button
            type="button"
            className={styles.dangerButton}
            onClick={onConfirm}
            disabled={deleting}
          >
            {deleting ? <LoaderCircle className={styles.spin} size={16} /> : <Trash2 size={16} />}
            {deleting ? "Deleting..." : "Delete request"}
          </button>
        </div>
      </motion.section>
    </motion.div>
  );
}

export default function MyDonationRequestsPage() {
  const reduceMotion = useReducedMotion();
  const session = useSession();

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
  const [editing, setEditing] = useState<RequestItem | null>(null);
  const [deleting, setDeleting] = useState<RequestItem | null>(null);
  const [saving, setSaving] = useState(false);
  const [deletingNow, setDeletingNow] = useState(false);
  const [updatingId, setUpdatingId] = useState("");
  const [actionError, setActionError] = useState("");

  const user = session.data?.user as SessionUser | undefined;
  const role = user?.role?.toLowerCase() || "";
  const isDonor = role === "donor";
  const isActive = user?.status?.toLowerCase() === "active";

  const loadRequests = useCallback(async (showRefresh = false) => {
    if (showRefresh) setRefreshing(true);
    else setLoading(true);

    setError("");

    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: String(PAGE_SIZE),
      });

      if (filter !== "all") params.set("status", filter);

      const response = await apiRequest<DonationListResponse>(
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
          : "Unable to load your donation requests.",
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [filter, page]);

  useEffect(() => {
    if (session.isPending || !isDonor || !isActive) return;
    void loadRequests();
  }, [session.isPending, isDonor, isActive, loadRequests]);

  useEffect(() => {
    setPage(1);
  }, [filter]);

  useEffect(() => {
    if (!notice) return;
    const timeout = window.setTimeout(() => setNotice(""), 4200);
    return () => window.clearTimeout(timeout);
  }, [notice]);

  const visibleRequests = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return requests;

    return requests.filter((request) =>
      [
        request.recipientName,
        request.hospitalName,
        request.bloodGroup,
        request.recipientDivision,
        request.recipientDistrict,
        request.recipientUpazila,
        request.status,
      ]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(term)),
    );
  }, [requests, search]);

  const counts = useMemo(() => {
    return {
      pending: requests.filter((item) => item.status === "pending").length,
      inprogress: requests.filter((item) => item.status === "inprogress").length,
      done: requests.filter((item) => item.status === "done").length,
      canceled: requests.filter((item) => item.status === "canceled").length,
    };
  }, [requests]);

  const handleEdit = async (values: FormValues) => {
    if (!editing) return;

    setSaving(true);
    setActionError("");

    try {
      const response = await apiRequest<SingleResponse>(
        `/api/donation-requests/${editing._id}`,
        {
          method: "PATCH",
          body: JSON.stringify(values),
        },
      );

      if (!response.success) {
        throw new Error(response.message || "Unable to update this request.");
      }

      setEditing(null);
      setNotice("Your donation request has been updated successfully.");
      await loadRequests(true);
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Unable to update this request.",
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleting) return;

    setDeletingNow(true);
    setActionError("");

    try {
      const response = await apiRequest<{ success: boolean; message?: string }>(
        `/api/donation-requests/${deleting._id}`,
        { method: "DELETE" },
      );

      if (!response.success) {
        throw new Error(response.message || "Unable to delete this request.");
      }

      setDeleting(null);
      setNotice("The donation request has been deleted.");
      if (requests.length === 1 && page > 1) setPage((current) => current - 1);
      else await loadRequests(true);
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Unable to delete this request.",
      );
    } finally {
      setDeletingNow(false);
    }
  };

  const handleStatus = async (
    request: RequestItem,
    status: "done" | "canceled",
  ) => {
    const confirmation =
      status === "done"
        ? "Confirm that this donation request has been completed?"
        : "Are you sure you want to cancel this donation request?";

    if (!window.confirm(confirmation)) return;

    setUpdatingId(request._id);
    setActionError("");

    try {
      const response = await apiRequest<SingleResponse>(
        `/api/donation-requests/${request._id}/status`,
        {
          method: "PATCH",
          body: JSON.stringify({ status }),
        },
      );

      if (!response.success) {
        throw new Error(response.message || "Unable to update request status.");
      }

      setNotice(
        status === "done"
          ? "Request marked as completed."
          : "Request canceled successfully.",
      );
      await loadRequests(true);
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Unable to update request status.",
      );
    } finally {
      setUpdatingId("");
    }
  };

  const statCards = [
    {
      label: "Total requests",
      value: total,
      note: "All your requests",
      icon: Droplet,
      className: styles.statRed,
    },
    {
      label: "Pending",
      value: counts.pending,
      note: "Waiting for a donor",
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
          <p>Preparing your donation workspace</p>
        </div>
      </main>
    );
  }

  if (!isDonor || !isActive) {
    return (
      <main className={styles.page}>
        <section className={styles.accessCard}>
          <div className={styles.accessIcon}><ShieldCheck size={27} /></div>
          <span className={styles.eyebrow}>DONOR WORKSPACE</span>
          <h1>Access is restricted</h1>
          <p>
            This page is available to active donor accounts. Please sign in
            with an active donor account to manage your requests.
          </p>
          <Link href="/dashboard" className={styles.primaryButton}>
            Return to dashboard <ArrowRight size={16} />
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
          transition={{ duration: 0.65 }}
        >
          <div className={styles.heroGlowOne} />
          <div className={styles.heroGlowTwo} />
          <div className={styles.heroGrid} />

          <div className={styles.heroCopy}>
            <div className={styles.brandLine}>
              <span className={styles.brandSymbol}><Droplet size={19} fill="currentColor" /></span>
              <span>ROKTO-SETU</span>
              <i />
              <small>DONOR WORKSPACE</small>
            </div>

            <span className={styles.heroKicker}>
              <span className={styles.liveDot} />
              YOUR DONATION ACTIVITY
            </span>

            <h1>
              Every request
              <br />
              <span>carries a hope.</span>
            </h1>

            <p>
              Keep track of your requests, follow donation progress and manage
              every detail in one place.
            </p>

            <div className={styles.heroActions}>
              <Link href="/dashboard/create-donation-request" className={styles.heroPrimary}>
                <Plus size={17} />
                Create new request
                <ArrowUpRight size={17} />
              </Link>
              <span className={styles.heroTrust}>
                <ShieldCheck size={15} />
                Secure donor workspace
              </span>
            </div>

            <div className={styles.heroMeta}>
              <span><HeartPulse size={14} /> Every connection matters</span>
              <span><Activity size={14} /> Live request tracking</span>
            </div>
          </div>

          <GlassArtwork />
          <div className={styles.heroBottomLine} />
        </motion.section>

        <section className={styles.overviewSection}>
          <div className={styles.sectionHeading}>
            <div>
              <span className={styles.eyebrow}><i /> YOUR OVERVIEW</span>
              <h2>Your activity at a glance</h2>
              <p>A quick snapshot of your donation request journey.</p>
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
                  className={`${styles.statCard} ${item.className}`}
                  key={item.label}
                  initial={reduceMotion ? false : { opacity: 0, y: 17 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.45, delay: index * 0.07 }}
                  whileHover={reduceMotion ? undefined : { y: -4 }}
                >
                  <div className={styles.statTop}>
                    <span className={styles.statIcon}><Icon size={20} /></span>
                    <span className={styles.statTrend}><ArrowDownRight size={14} /></span>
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
            <span /> Summary counts reflect the requests on the current page.
          </p>
        </section>

        <section className={styles.requestsSection}>
          <div className={styles.sectionHeading}>
            <div>
              <span className={styles.eyebrow}><i /> REQUEST MANAGEMENT</span>
              <h2>Your donation requests</h2>
              <p>Review, update and follow the status of your requests.</p>
            </div>
            <Link href="/dashboard/create-donation-request" className={styles.createButton}>
              <Plus size={16} /> New request
            </Link>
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
                    {item.value === "all" ? (
                      <span>{total}</span>
                    ) : (
                      <span>{counts[item.value]}</span>
                    )}
                  </button>
                ))}
              </div>

              <label className={styles.searchBox}>
                <Search size={16} />
                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search your requests..."
                  aria-label="Search requests"
                />
                {search ? (
                  <button type="button" onClick={() => setSearch("")} aria-label="Clear search">
                    <X size={14} />
                  </button>
                ) : null}
              </label>
            </div>

            {actionError ? (
              <div className={styles.errorNotice}>
                <XCircle size={17} />
                <span>{actionError}</span>
                <button type="button" onClick={() => setActionError("")} aria-label="Dismiss error">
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
                  <button type="button" onClick={() => setNotice("")} aria-label="Dismiss message">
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
                <h3>We couldn&apos;t load your requests</h3>
                <p>{error}</p>
                <button type="button" className={styles.primaryButton} onClick={() => void loadRequests()}>
                  <RefreshCw size={15} /> Try again
                </button>
              </div>
            ) : visibleRequests.length === 0 ? (
              <div className={styles.emptyState}>
                <div className={styles.emptyIcon}>
                  {search ? <Search size={25} /> : <Droplet size={25} />}
                </div>
                <h3>{search ? "No matching requests" : "No requests in this view"}</h3>
                <p>
                  {search
                    ? "Try another search term or clear your search."
                    : filter === "all"
                      ? "Your donation requests will appear here after you create one."
                      : `You do not have any ${formatStatus(filter as RequestStatus).toLowerCase()} requests right now.`}
                </p>
                {filter === "all" && !search ? (
                  <Link href="/dashboard/create-donation-request" className={styles.primaryButton}>
                    <Plus size={16} /> Create your first request
                  </Link>
                ) : (
                  <button
                    type="button"
                    className={styles.secondaryButton}
                    onClick={() => { setSearch(""); setFilter("all"); }}
                  >
                    Clear filters
                  </button>
                )}
              </div>
            ) : (
              <>
                <div className={styles.tableWrap}>
                  <table className={styles.requestTable}>
                    <thead>
                      <tr>
                        <th>Recipient</th>
                        <th>Blood group</th>
                        <th>Location</th>
                        <th>Donation schedule</th>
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
                                {getInitials(request.recipientName)}
                              </span>
                              <span className={styles.recipientDetails}>
                                <strong>{request.recipientName}</strong>
                                <small><Hospital size={12} /> {request.hospitalName}</small>
                              </span>
                            </div>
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
                                <strong>{request.recipientDistrict || "Not provided"}</strong>
                                <small>{request.recipientUpazila || request.recipientDivision}</small>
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
                              {request.status === "pending" ? (
                                <>
                                  <button
                                    type="button"
                                    className={styles.editAction}
                                    onClick={() => { setActionError(""); setEditing(request); }}
                                    aria-label={`Edit request for ${request.recipientName}`}
                                    title="Edit request"
                                  >
                                    <Edit3 size={15} />
                                  </button>
                                  <button
                                    type="button"
                                    className={styles.deleteAction}
                                    onClick={() => { setActionError(""); setDeleting(request); }}
                                    aria-label={`Delete request for ${request.recipientName}`}
                                    title="Delete request"
                                  >
                                    <Trash2 size={15} />
                                  </button>
                                </>
                              ) : request.status === "inprogress" ? (
                                <>
                                  <button
                                    type="button"
                                    className={styles.doneAction}
                                    onClick={() => void handleStatus(request, "done")}
                                    disabled={updatingId === request._id}
                                    title="Mark completed"
                                  >
                                    {updatingId === request._id ? <LoaderCircle className={styles.spin} size={14} /> : <Check size={15} />}
                                    Done
                                  </button>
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
                              ) : (
                                <span className={styles.finalizedLabel}>
                                  <ShieldCheck size={14} /> Finalized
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
          <div className={styles.bannerIcon}><HeartPulse size={26} /></div>
          <div>
            <span>ONE COMMUNITY. COUNTLESS LIVES.</span>
            <h2>Your next connection could change a life.</h2>
            <p>Thank you for being part of a community that shows up when it matters.</p>
          </div>
          <Link href="/dashboard/create-donation-request">
            Create request <ArrowUpRight size={16} />
          </Link>
          <div className={styles.bannerOrb} />
        </section>

        <footer className={styles.pageFooter}>
          <strong>ROKTO-SETU</strong>
          <span>Every drop connects a life.</span>
          <span><ShieldCheck size={13} /> Built for humanity</span>
        </footer>
      </div>

      <AnimatePresence>
        {editing ? (
          <EditModal
            key={`edit-${editing._id}`}
            request={editing}
            saving={saving}
            onClose={() => setEditing(null)}
            onSave={handleEdit}
          />
        ) : null}
        {deleting ? (
          <ConfirmDeleteModal
            key={`delete-${deleting._id}`}
            request={deleting}
            deleting={deletingNow}
            onClose={() => setDeleting(null)}
            onConfirm={() => void handleDelete()}
          />
        ) : null}
      </AnimatePresence>
    </main>
  );
}
