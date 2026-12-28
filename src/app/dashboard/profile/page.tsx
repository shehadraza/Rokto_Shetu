
"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
} from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  Activity,
  ArrowLeft,
  Camera,
  Check,
  ChevronRight,
  Droplet,
  Edit3,
  ImagePlus,
  LoaderCircle,
  Mail,
  MapPin,
  RefreshCw,
  Save,
  ShieldCheck,
  UserRound,
  X,
} from "lucide-react";
import { apiRequest } from "@/lib/api";
import "./profile.css";

type Profile = {
  id: string;
  name: string;
  email: string;
  image: string | null;
  bloodGroup: string | null;
  district: string | null;
  upazila: string | null;
  role: string;
  status: string;
  createdAt?: string;
  updatedAt?: string;
};

type ProfileResponse = {
  success: boolean;
  message?: string;
  data: Profile;
};

type UploadResponse = {
  url: string;
};

const BLOOD_GROUPS = [
  "A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-",
];

const initialForm = {
  name: "",
  bloodGroup: "",
  district: "",
  upazila: "",
};

export default function ProfilePage() {
  const reduceMotion = useReducedMotion();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [profile, setProfile] = useState<Profile | null>(null);
  const [form, setForm] = useState(initialForm);
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadProfile = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await apiRequest<ProfileResponse>(
        "/api/users/me",
      );

      setProfile(response.data);
      setForm({
        name: response.data.name || "",
        bloodGroup: response.data.bloodGroup || "",
        district: response.data.district || "",
        upazila: response.data.upazila || "",
      });
      setAvatarPreview(response.data.image || "");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load your profile.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadProfile();
  }, [loadProfile]);

  useEffect(() => {
    if (!success) return;

    const timeout = window.setTimeout(() => setSuccess(""), 3500);
    return () => window.clearTimeout(timeout);
  }, [success]);

  useEffect(() => {
    if (!avatarFile) return;

    const previewUrl = URL.createObjectURL(avatarFile);
    setAvatarPreview(previewUrl);

    return () => URL.revokeObjectURL(previewUrl);
  }, [avatarFile]);

  function handleFieldChange(
    field: keyof typeof initialForm,
    value: string,
  ) {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  }

  function handleAvatarChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];

    if (!file) return;

    setError("");
    setSuccess("");

    if (!file.type.startsWith("image/")) {
      setError("Please select a valid image file.");
      event.target.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError("Image size must be 5 MB or smaller.");
      event.target.value = "";
      return;
    }

    setAvatarFile(file);
  }

  function cancelEditing() {
    if (!profile) return;

    setForm({
      name: profile.name || "",
      bloodGroup: profile.bloodGroup || "",
      district: profile.district || "",
      upazila: profile.upazila || "",
    });

    setAvatarFile(null);
    setAvatarPreview(profile.image || "");

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }

    setEditing(false);
    setError("");
    setSuccess("");
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!form.name.trim() || form.name.trim().length < 2) {
      setError("Name must contain at least 2 characters.");
      return;
    }

    if (form.name.trim().length > 80) {
      setError("Name cannot exceed 80 characters.");
      return;
    }

    if (form.district.trim() && form.district.trim().length < 2) {
      setError("District must contain at least 2 characters.");
      return;
    }

    if (form.upazila.trim() && form.upazila.trim().length < 2) {
      setError("Upazila must contain at least 2 characters.");
      return;
    }

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      let imageUrl = profile?.image ?? null;

      if (avatarFile) {
        const uploadForm = new FormData();
        uploadForm.append("image", avatarFile);

        const uploadResponse = await fetch("/api/upload/avatar", {
          method: "POST",
          body: uploadForm,
        });

        const uploadResult = (await uploadResponse.json()) as
          | UploadResponse
          | { message?: string };

        if (!uploadResponse.ok || !("url" in uploadResult)) {
          throw new Error(
            "message" in uploadResult
              ? uploadResult.message || "Avatar upload failed."
              : "Avatar upload failed.",
          );
        }

        imageUrl = uploadResult.url;
      }

      const payload: {
        name: string;
        bloodGroup?: string;
        district?: string;
        upazila?: string;
        image?: string | null;
      } = {
        name: form.name.trim(),
      };

      if (form.bloodGroup) {
        payload.bloodGroup = form.bloodGroup;
      }

      if (form.district.trim()) {
        payload.district = form.district.trim();
      }

      if (form.upazila.trim()) {
        payload.upazila = form.upazila.trim();
      }

      if (avatarFile) {
        payload.image = imageUrl;
      }

      const response = await apiRequest<ProfileResponse>(
        "/api/users/me",
        {
          method: "PATCH",
          body: JSON.stringify(payload),
        },
      );

      setProfile(response.data);
      setForm({
        name: response.data.name || "",
        bloodGroup: response.data.bloodGroup || "",
        district: response.data.district || "",
        upazila: response.data.upazila || "",
      });

      setAvatarFile(null);
      setAvatarPreview(response.data.image || "");

      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }

      setEditing(false);
      setSuccess("Your profile has been updated successfully.");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to update your profile.",
      );
    } finally {
      setSaving(false);
    }
  }

  const displayName = profile?.name || "ROKTO-SETU Member";
  const initials = displayName
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();

  const roleLabel = profile?.role
    ? profile.role.charAt(0).toUpperCase() + profile.role.slice(1)
    : "Member";

  const joinedDate = profile?.createdAt
    ? new Date(profile.createdAt).toLocaleDateString("en-GB", {
        day: "numeric",
        month: "long",
        year: "numeric",
      })
    : "Not available";

  const transition = reduceMotion
    ? { duration: 0 }
    : { duration: 0.45, ease: "easeOut" as const };

  if (loading) {
    return (
      <main className="profile-page">
        <div className="profile-loading">
          <LoaderCircle size={30} className="profile-spin" />
          <p>Preparing your profile...</p>
        </div>
      </main>
    );
  }

  if (!profile) {
    return (
      <main className="profile-page">
        <div className="profile-error-screen">
          <div className="profile-error-icon">
            <UserRound size={28} />
          </div>
          <h2>Profile unavailable</h2>
          <p>{error || "We could not retrieve your profile."}</p>
          <button
            className="profile-primary-button"
            onClick={() => void loadProfile()}
          >
            <RefreshCw size={16} />
            Try again
          </button>
        </div>
      </main>
    );
  }

  return (
    <main className="profile-page">
      <div className="profile-container">
        <motion.header
          className="profile-heading"
          initial={reduceMotion ? false : { opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={transition}
        >
          <div>
            <div className="profile-eyebrow">
              <span className="profile-eyebrow-dot" />
              YOUR ACCOUNT
            </div>
            <h1>My Profile</h1>
            <p>
              Manage your personal information and keep your donor
              profile up to date.
            </p>
          </div>

          <div className="profile-breadcrumb">
            <span>Dashboard</span>
            <ChevronRight size={14} />
            <strong>My Profile</strong>
          </div>
        </motion.header>

        <AnimatePresence>
          {error && (
            <motion.div
              className="profile-alert profile-alert-error"
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
            >
              <X size={17} />
              <span>{error}</span>
              <button onClick={() => setError("")} aria-label="Dismiss">
                <X size={16} />
              </button>
            </motion.div>
          )}

          {success && (
            <motion.div
              className="profile-alert profile-alert-success"
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
            >
              <Check size={17} />
              <span>{success}</span>
              <button onClick={() => setSuccess("")} aria-label="Dismiss">
                <X size={16} />
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        <motion.section
          className="profile-hero-card"
          initial={reduceMotion ? false : { opacity: 0, y: 22 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ ...transition, delay: 0.08 }}
        >
          <div className="profile-hero-decoration" />
          <div className="profile-hero-content">
            <div className="profile-avatar-wrap">
              <div className="profile-avatar">
                {avatarPreview ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={avatarPreview} alt={displayName} />
                ) : (
                  <span>{initials || "RS"}</span>
                )}
              </div>

              {editing && (
                <button
                  className="profile-avatar-edit"
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  aria-label="Change profile picture"
                >
                  <Camera size={16} />
                </button>
              )}
            </div>

            <div className="profile-hero-info">
              <div className="profile-hero-name-row">
                <h2>{displayName}</h2>
                <span className="profile-verified">
                  <ShieldCheck size={14} />
                  Verified account
                </span>
              </div>

              <p className="profile-hero-email">
                <Mail size={15} />
                {profile.email}
              </p>

              <div className="profile-hero-meta">
                <span>
                  <UserRound size={14} />
                  {roleLabel}
                </span>
                <span>
                  <Activity size={14} />
                  {profile.status === "active" ? "Active" : "Inactive"}
                </span>
                {profile.bloodGroup && (
                  <span className="profile-blood-chip">
                    <Droplet size={14} />
                    {profile.bloodGroup}
                  </span>
                )}
              </div>
            </div>

            <div className="profile-hero-action">
              {!editing ? (
                <button
                  className="profile-edit-button"
                  onClick={() => {
                    setError("");
                    setSuccess("");
                    setEditing(true);
                  }}
                >
                  <Edit3 size={16} />
                  Edit Profile
                </button>
              ) : (
                <button
                  className="profile-cancel-button"
                  onClick={cancelEditing}
                  disabled={saving}
                >
                  <X size={16} />
                  Cancel
                </button>
              )}
            </div>
          </div>
        </motion.section>

        <div className="profile-content-grid">
          <motion.section
            className="profile-form-card"
            initial={reduceMotion ? false : { opacity: 0, y: 22 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ ...transition, delay: 0.15 }}
          >
            <div className="profile-card-heading">
              <div className="profile-card-icon">
                <UserRound size={19} />
              </div>
              <div>
                <h2>Personal Information</h2>
                <p>Your personal and contact details</p>
              </div>
            </div>

            <form onSubmit={handleSubmit}>
              {editing && (
                <div className="profile-upload-panel">
                  <div className="profile-upload-icon">
                    <ImagePlus size={21} />
                  </div>
                  <div className="profile-upload-copy">
                    <strong>Profile photograph</strong>
                    <span>JPG, PNG or WEBP · Maximum 5 MB</span>
                  </div>
                  <button
                    type="button"
                    className="profile-upload-button"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <Camera size={15} />
                    {avatarFile ? "Change photo" : "Upload photo"}
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    hidden
                    onChange={handleAvatarChange}
                  />
                </div>
              )}

              <div className="profile-fields-grid">
                <div className="profile-field profile-field-full">
                  <label htmlFor="profile-name">Full name</label>
                  <div className="profile-input-wrap">
                    <UserRound size={17} />
                    <input
                      id="profile-name"
                      type="text"
                      value={form.name}
                      disabled={!editing || saving}
                      maxLength={80}
                      onChange={(event) =>
                        handleFieldChange("name", event.target.value)
                      }
                      placeholder="Enter your full name"
                    />
                  </div>
                </div>

                <div className="profile-field profile-field-full">
                  <label htmlFor="profile-email">Email address</label>
                  <div className="profile-input-wrap profile-input-disabled">
                    <Mail size={17} />
                    <input
                      id="profile-email"
                      type="email"
                      value={profile.email}
                      disabled
                      readOnly
                    />
                    <span className="profile-readonly-label">Read only</span>
                  </div>
                </div>

                <div className="profile-field">
                  <label htmlFor="profile-blood">Blood group</label>
                  <div className="profile-input-wrap">
                    <Droplet size={17} />
                    <select
                      id="profile-blood"
                      value={form.bloodGroup}
                      disabled={!editing || saving}
                      onChange={(event) =>
                        handleFieldChange("bloodGroup", event.target.value)
                      }
                    >
                      <option value="">Select blood group</option>
                      {BLOOD_GROUPS.map((group) => (
                        <option key={group} value={group}>
                          {group}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="profile-field">
                  <label htmlFor="profile-district">District</label>
                  <div className="profile-input-wrap">
                    <MapPin size={17} />
                    <input
                      id="profile-district"
                      type="text"
                      value={form.district}
                      disabled={!editing || saving}
                      maxLength={100}
                      onChange={(event) =>
                        handleFieldChange("district", event.target.value)
                      }
                      placeholder="Your district"
                    />
                  </div>
                </div>

                <div className="profile-field profile-field-full">
                  <label htmlFor="profile-upazila">Upazila</label>
                  <div className="profile-input-wrap">
                    <MapPin size={17} />
                    <input
                      id="profile-upazila"
                      type="text"
                      value={form.upazila}
                      disabled={!editing || saving}
                      maxLength={100}
                      onChange={(event) =>
                        handleFieldChange("upazila", event.target.value)
                      }
                      placeholder="Your upazila"
                    />
                  </div>
                </div>
              </div>

              {editing && (
                <div className="profile-form-actions">
                  <button
                    type="button"
                    className="profile-secondary-button"
                    onClick={cancelEditing}
                    disabled={saving}
                  >
                    Discard changes
                  </button>
                  <button
                    type="submit"
                    className="profile-primary-button"
                    disabled={saving}
                  >
                    {saving ? (
                      <>
                        <LoaderCircle className="profile-spin" size={17} />
                        Saving...
                      </>
                    ) : (
                      <>
                        <Save size={17} />
                        Save changes
                      </>
                    )}
                  </button>
                </div>
              )}
            </form>
          </motion.section>

          <motion.aside
            className="profile-side-column"
            initial={reduceMotion ? false : { opacity: 0, y: 22 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ ...transition, delay: 0.22 }}
          >
            <div className="profile-info-card">
              <div className="profile-card-heading">
                <div className="profile-card-icon">
                  <ShieldCheck size={19} />
                </div>
                <div>
                  <h2>Account Overview</h2>
                  <p>Your account information</p>
                </div>
              </div>

              <div className="profile-info-list">
                <div className="profile-info-item">
                  <span>Account role</span>
                  <strong>{roleLabel}</strong>
                </div>
                <div className="profile-info-item">
                  <span>Account status</span>
                  <strong className="profile-status-active">
                    <span />
                    {profile.status}
                  </strong>
                </div>
                <div className="profile-info-item">
                  <span>Member since</span>
                  <strong>{joinedDate}</strong>
                </div>
                <div className="profile-info-item">
                  <span>Blood group</span>
                  <strong>{profile.bloodGroup || "Not added"}</strong>
                </div>
              </div>
            </div>

            <div className="profile-note-card">
              <div className="profile-note-icon">
                <Droplet size={21} />
              </div>
              <h3>Every drop matters.</h3>
              <p>
                Keeping your blood group and location updated helps
                the community connect with the right donors when it
                matters most.
              </p>
              <div className="profile-note-footer">
                <span>ROKTO-SETU</span>
                <span>Every Drop Connects a Life.</span>
              </div>
            </div>
          </motion.aside>
        </div>

        <footer className="profile-page-footer">
          <span>Keep your information accurate and up to date.</span>
          <span>ROKTO-SETU · Your profile</span>
        </footer>
      </div>
    </main>
  );
}
