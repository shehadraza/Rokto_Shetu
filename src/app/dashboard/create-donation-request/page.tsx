
"use client";

import { useState, type FormEvent } from "react";
import {
  AlertCircle,
  ArrowUpRight,
  CalendarDays,
  CheckCircle2,
  Clock3,
  MapPin,
  Send,
  ShieldCheck,
  Sparkles,
  UserRound,
} from "lucide-react";

import districtsJson from "@/data/districts.json";
import upazilasJson from "@/data/upazilas.json";

import { authClient } from "@/lib/auth-client";
import { apiRequest } from "@/lib/api";

import styles from "./create-donation-request.module.css";

type DonationForm = {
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

type GeoRecord = {
  id: string;
  division_id?: string;
  district_id?: string;
  name: string;
  bn_name?: string;
};

type GeoJsonEntry = {
  type: string;
  name?: string;
  data?: GeoRecord[];
};

type CreateDonationResponse = {
  success: boolean;
  message?: string;
  data: {
    _id: string;
  };
};

type SessionUser = {
  role?: string;
  status?: string;
};

const divisions = [
  { id: "1", name: "Chattogram", bnName: "চট্টগ্রাম" },
  { id: "2", name: "Rajshahi", bnName: "রাজশাহী" },
  { id: "3", name: "Khulna", bnName: "খুলনা" },
  { id: "4", name: "Barishal", bnName: "বরিশাল" },
  { id: "5", name: "Sylhet", bnName: "সিলেট" },
  { id: "6", name: "Dhaka", bnName: "ঢাকা" },
  { id: "7", name: "Rangpur", bnName: "রংপুর" },
  { id: "8", name: "Mymensingh", bnName: "ময়মনসিংহ" },
];

const districtFile = districtsJson as unknown as GeoJsonEntry[];
const upazilaFile = upazilasJson as unknown as GeoJsonEntry[];

const districtRecords =
  districtFile.find((item) => item.type === "table")?.data ?? [];

const upazilaRecords =
  upazilaFile.find((item) => item.type === "table")?.data ?? [];

const bloodGroups = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];

const initialForm: DonationForm = {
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

function getTodayDate() {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

export default function CreateDonationRequestPage() {
  const { data: session, isPending } = authClient.useSession();

  const user = session?.user as SessionUser | undefined;
  const role = user?.role?.toLowerCase() || "donor";
  const accountStatus = user?.status?.toLowerCase() || "active";

  const [form, setForm] = useState<DonationForm>(initialForm);
  const [selectedDivisionId, setSelectedDivisionId] = useState("");
  const [selectedDistrictId, setSelectedDistrictId] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const today = getTodayDate();

  const availableDistricts = districtRecords
    .filter((district) => district.division_id === selectedDivisionId)
    .sort((a, b) => a.name.localeCompare(b.name));

  const availableUpazilas = upazilaRecords
    .filter((upazila) => upazila.district_id === selectedDistrictId)
    .sort((a, b) => a.name.localeCompare(b.name));

  function clearFeedback() {
    if (error) setError("");
    if (success) setSuccess("");
  }

  function updateField(field: keyof DonationForm, value: string) {
    setForm((current) => ({
      ...current,
      [field]: value,
    }));

    clearFeedback();
  }

  function handleDivisionChange(divisionId: string) {
    const selectedDivision = divisions.find(
      (division) => division.id === divisionId,
    );

    setSelectedDivisionId(divisionId);
    setSelectedDistrictId("");

    setForm((current) => ({
      ...current,
      recipientDivision: selectedDivision?.name ?? "",
      recipientDistrict: "",
      recipientUpazila: "",
    }));

    clearFeedback();
  }

  function handleDistrictChange(districtId: string) {
    const selectedDistrict = districtRecords.find(
      (district) => district.id === districtId,
    );

    setSelectedDistrictId(districtId);

    setForm((current) => ({
      ...current,
      recipientDistrict: selectedDistrict?.name ?? "",
      recipientUpazila: "",
    }));

    clearFeedback();
  }

  function handleUpazilaChange(upazilaId: string) {
    const selectedUpazila = availableUpazilas.find(
      (upazila) => upazila.id === upazilaId,
    );

    updateField("recipientUpazila", selectedUpazila?.name ?? "");
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (submitting) return;

    setError("");
    setSuccess("");

    if (role !== "donor") {
      setError("Only donor accounts can create donation requests.");
      return;
    }

    if (accountStatus !== "active") {
      setError("Your account must be active to create a request.");
      return;
    }

    if (
      !form.recipientDivision ||
      !form.recipientDistrict ||
      !form.recipientUpazila
    ) {
      setError("Please select your division, district and upazila.");
      return;
    }

    if (form.donationDate < today) {
      setError("Please select today or a future date.");
      return;
    }

    setSubmitting(true);

    try {
      const response = await apiRequest<CreateDonationResponse>(
        "/api/donation-requests",
        {
          method: "POST",
          body: JSON.stringify(form),
        },
      );

      setForm({ ...initialForm });
      setSelectedDivisionId("");
      setSelectedDistrictId("");

      setError("");
      setSuccess(
        response.message ||
          "Your donation request has been created successfully.",
      );
    } catch (err) {
      setSuccess("");
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong. Please try again.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  if (isPending || !session) {
    return (
      <main className={styles.loadingPage}>
        <div className={styles.loadingCard}>
          <div className={styles.loadingBrand}>
            <span className={styles.loadingBrandMark}>
              <Sparkles size={17} />
            </span>
            <span>ROKTO-SETU</span>
          </div>

          <div className={styles.loadingTrack}>
            <span className={styles.loadingTrackFill} />
          </div>

          <p>
            {isPending
              ? "Preparing your workspace..."
              : "Checking your account..."}
          </p>
        </div>
      </main>
    );
  }

  if (role !== "donor") {
    return (
      <section className={styles.accessDenied}>
        <span className={styles.accessIcon}>
          <ShieldCheck size={25} />
        </span>
        <h2>Donor access required</h2>
        <p>
          Only donor accounts are allowed to create blood donation
          requests.
        </p>
      </section>
    );
  }

  if (accountStatus !== "active") {
    return (
      <section className={styles.accessDenied}>
        <span className={styles.accessIcon}>
          <ShieldCheck size={25} />
        </span>
        <h2>Account unavailable</h2>
        <p>
          Your account must be active before you can create a
          donation request.
        </p>
      </section>
    );
  }

  return (
    <main className={styles.page}>
      <section className={styles.hero}>
        <div className={styles.heroGlow} aria-hidden="true" />
        <div className={styles.heroGrid} aria-hidden="true" />

        <div className={styles.heroContent}>
          <div className={styles.heroEyebrow}>
            <span className={styles.eyebrowDot} />
            DONATION REQUESTS
            <span className={styles.eyebrowLine} />
          </div>

          <h1>
            Make a difference.
            <span> Start with a request.</span>
          </h1>

          <p className={styles.heroDescription}>
            Every meaningful connection starts somewhere. Share the
            details, reach the community, and help someone find the
            support they need.
          </p>

          <div className={styles.heroBottom}>
            <div className={styles.heroMeta} />
            <span className={styles.heroMetaDivider} />
            <div className={styles.heroMeta} />
          </div>
        </div>

        <div className={styles.heroArtwork} aria-hidden="true">
          <div className={styles.artHalo} />
          <div className={styles.artGlass}>
            <div className={styles.artGlassTop}>
              <span className={styles.artStatusDot} />
              COMMUNITY CONNECTION
              <ArrowUpRight size={15} />
            </div>

            <div className={styles.artStatement}>
              <span>ONE REQUEST.</span>
              <strong>Many possibilities.</strong>
            </div>

            <div className={styles.artDivider} />

            <div className={styles.artFooter}>
              <span>CARE</span>
              <span className={styles.artFooterDot} />
              <span>CONNECTION</span>
              <span className={styles.artFooterDot} />
              <span>HOPE</span>
            </div>
          </div>

          <div className={styles.floatingTag} />

          <span className={styles.artAccentOne} />
          <span className={styles.artAccentTwo} />
        </div>

        <div className={styles.heroBottomLine} />
      </section>

      <header className={styles.formHeading}>
        <div>
          <span className={styles.sectionEyebrow}>
            <span />
            LET&apos;S GET STARTED
          </span>
          <h2>Donation details</h2>
          <p>
            Provide accurate information so donors can respond
            effectively.
          </p>
        </div>

        <div className={styles.secureBadge}>
          <ShieldCheck size={16} />
          <span>Secure submission</span>
        </div>
      </header>

      <form className={styles.form} onSubmit={handleSubmit}>
        {submitting && (
          <div className={styles.submitProgress} aria-label="Submitting">
            <span />
          </div>
        )}

        <section className={styles.formSection}>
          <div className={styles.sectionHeader}>
            <div className={styles.sectionIcon}>
              <UserRound size={19} />
            </div>

            <div className={styles.sectionHeaderText}>
              <span>01 / RECIPIENT</span>
              <h3>Who needs support?</h3>
              <p>Tell us who the donation is for.</p>
            </div>
          </div>

          <div className={styles.fieldGrid}>
            <label className={styles.field}>
              <span>
                Recipient name <b>*</b>
              </span>
              <input
                type="text"
                value={form.recipientName}
                onChange={(event) =>
                  updateField("recipientName", event.target.value)
                }
                placeholder="Enter recipient's full name"
                maxLength={100}
                autoComplete="off"
                required
              />
            </label>

            <label className={styles.field}>
              <span>
                Blood group <b>*</b>
              </span>
              <select
                value={form.bloodGroup}
                onChange={(event) =>
                  updateField("bloodGroup", event.target.value)
                }
                required
              >
                <option value="">Choose blood group</option>
                {bloodGroups.map((group) => (
                  <option key={group} value={group}>
                    {group}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </section>

        <section className={styles.formSection}>
          <div className={styles.sectionHeader}>
            <div className={styles.sectionIcon}>
              <MapPin size={19} />
            </div>

            <div className={styles.sectionHeaderText}>
              <span>02 / LOCATION</span>
              <h3>Where is the recipient?</h3>
              <p>
                Select the correct division, district and upazila.
              </p>
            </div>
          </div>

          <div className={styles.fieldGrid}>
            <label className={styles.field}>
              <span>
                Division <b>*</b>
              </span>
              <select
                value={selectedDivisionId}
                onChange={(event) =>
                  handleDivisionChange(event.target.value)
                }
                required
              >
                <option value="">Choose division</option>
                {divisions.map((division) => (
                  <option key={division.id} value={division.id}>
                    {division.name} — {division.bnName}
                  </option>
                ))}
              </select>
            </label>

            <label className={styles.field}>
              <span>
                District <b>*</b>
              </span>
              <select
                value={selectedDistrictId}
                onChange={(event) =>
                  handleDistrictChange(event.target.value)
                }
                disabled={!selectedDivisionId}
                required
              >
                <option value="">
                  {selectedDivisionId
                    ? "Choose district"
                    : "Select division first"}
                </option>
                {availableDistricts.map((district) => (
                  <option key={district.id} value={district.id}>
                    {district.name}
                    {district.bn_name
                      ? ` — ${district.bn_name}`
                      : ""}
                  </option>
                ))}
              </select>
            </label>

            <label className={styles.field}>
              <span>
                Upazila / Area <b>*</b>
              </span>
              <select
                value={
                  availableUpazilas.find(
                    (upazila) =>
                      upazila.name === form.recipientUpazila,
                  )?.id ?? ""
                }
                onChange={(event) =>
                  handleUpazilaChange(event.target.value)
                }
                disabled={!selectedDistrictId}
                required
              >
                <option value="">
                  {selectedDistrictId
                    ? "Choose upazila"
                    : "Select district first"}
                </option>
                {availableUpazilas.map((upazila) => (
                  <option key={upazila.id} value={upazila.id}>
                    {upazila.name}
                    {upazila.bn_name
                      ? ` — ${upazila.bn_name}`
                      : ""}
                  </option>
                ))}
              </select>
            </label>

            <label className={`${styles.field} ${styles.fullWidth}`}>
              <span>
                Hospital name <b>*</b>
              </span>
              <input
                type="text"
                value={form.hospitalName}
                onChange={(event) =>
                  updateField("hospitalName", event.target.value)
                }
                placeholder="Enter hospital or medical center name"
                maxLength={150}
                required
              />
            </label>

            <label className={`${styles.field} ${styles.fullWidth}`}>
              <span>
                Full address <b>*</b>
              </span>
              <textarea
                value={form.fullAddress}
                onChange={(event) =>
                  updateField("fullAddress", event.target.value)
                }
                placeholder="Enter complete address and nearby landmarks"
                maxLength={500}
                rows={3}
                required
              />
            </label>
          </div>
        </section>

        <section className={styles.formSection}>
          <div className={styles.sectionHeader}>
            <div className={styles.sectionIcon}>
              <CalendarDays size={19} />
            </div>

            <div className={styles.sectionHeaderText}>
              <span>03 / SCHEDULE</span>
              <h3>When is it needed?</h3>
              <p>Choose the date and time for the donation.</p>
            </div>
          </div>

          <div className={styles.fieldGrid}>
            <label className={styles.field}>
              <span>
                Donation date <b>*</b>
              </span>
              <input
                type="date"
                value={form.donationDate}
                min={today}
                onChange={(event) =>
                  updateField("donationDate", event.target.value)
                }
                required
              />
            </label>

            <label className={styles.field}>
              <span>
                Donation time <b>*</b>
              </span>
              <div className={styles.inputWithIcon}>
                <Clock3 size={16} />
                <input
                  type="time"
                  value={form.donationTime}
                  onChange={(event) =>
                    updateField("donationTime", event.target.value)
                  }
                  required
                />
              </div>
            </label>

            <label className={`${styles.field} ${styles.fullWidth}`}>
              <span>Additional message</span>
              <textarea
                value={form.requestMessage}
                onChange={(event) =>
                  updateField("requestMessage", event.target.value)
                }
                placeholder="Add any useful details that may help potential donors..."
                maxLength={1000}
                rows={4}
              />
              <small className={styles.characterCount}>
                {form.requestMessage.length} / 1000 characters
              </small>
            </label>
          </div>
        </section>

        <footer className={styles.formFooter}>
          <div className={styles.footerNote}>
            <span className={styles.footerShield}>
              <ShieldCheck size={17} />
            </span>
            <div>
              <strong>Your information is protected</strong>
              <p>
                Your request will be submitted using your account
                identity.
              </p>
            </div>
          </div>

          <button
            type="submit"
            className={styles.submitButton}
            disabled={submitting}
          >
            {submitting ? (
              <>
                <span className={styles.buttonLoader} />
                Submitting request
              </>
            ) : (
              <>
                Submit request
                <Send size={16} />
              </>
            )}
          </button>
        </footer>
      </form>

      {success && (
        <div className={styles.successMessage} role="status">
          <span className={styles.feedbackIcon}>
            <CheckCircle2 size={19} />
          </span>
          <div>
            <strong>Request submitted successfully</strong>
            <p>{success}</p>
          </div>
        </div>
      )}

      {error && (
        <div className={styles.errorMessage} role="alert">
          <span className={styles.feedbackIcon}>
            <AlertCircle size={19} />
          </span>
          <div>
            <strong>We couldn&apos;t submit your request</strong>
            <p>{error}</p>
          </div>
        </div>
      )}

      <div className={styles.bottomNote}>
        <span>ROKTO-SETU</span>
        <span className={styles.bottomNoteDot} />
        <span>Connecting people through care.</span>
      </div>
    </main>
  );
}
