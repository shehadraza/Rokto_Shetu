
"use client";

import {
  useEffect,
  useMemo,
  useState,
  type CSSProperties,
  type ChangeEvent,
  type FormEvent,
} from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  Eye,
  EyeOff,
  ImagePlus,
  LockKeyhole,
  Mail,
  MapPin,
  ShieldCheck,
  UserRound,
  X,
  Droplet,
} from "lucide-react";

import { authClient } from "@/lib/auth-client";
import "./register.css";

const backgroundSlides = [
  "https://images.unsplash.com/photo-1615461066841-6116e61058f4?auto=format&fit=crop&w=2200&q=85",
  "https://images.unsplash.com/photo-1579154204601-01588f351e67?auto=format&fit=crop&w=2200&q=85",
  "https://images.unsplash.com/photo-1584515933487-779824d29309?auto=format&fit=crop&w=2200&q=85",
];

type District = {
  id: string;
  name: string;
};

type Upazila = {
  id: string;
  district_id: string;
  name: string;
};

type GeoRecord = {
  type?: string;
  name?: string;
  data?: Array<Record<string, unknown>>;
};

function BrandLogo() {
  return (
    <Link href="/" className="register-brand" aria-label="ROKTO-SETU home">
      <span className="register-brand-wordmark" aria-label="ROKTO-SETU">
        {"ROKTO-SETU".split("").map((letter, index) => (
          <span
            key={`${letter}-${index}`}
            className="register-brand-letter"
            style={{ "--letter-index": index } as CSSProperties}
          >
            {letter}
          </span>
        ))}
      </span>

      <span className="register-brand-tagline">
        EVERY DROP CONNECTS A LIFE
      </span>

      <span className="register-brand-line">
        <span className="register-brand-line-shine" />
      </span>
    </Link>
  );
}

export default function RegisterPage() {
  const router = useRouter();

  const [activeSlide, setActiveSlide] = useState(0);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [bloodGroup, setBloodGroup] = useState("");
  const [districtId, setDistrictId] = useState("");
  const [upazilaId, setUpazilaId] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [districts, setDistricts] = useState<District[]>([]);
  const [upazilas, setUpazilas] = useState<Upazila[]>([]);
  const [geoLoading, setGeoLoading] = useState(true);

  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    const interval = window.setInterval(() => {
      setActiveSlide((current) => (current + 1) % backgroundSlides.length);
    }, 8000);

    return () => window.clearInterval(interval);
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function loadGeoData() {
      try {
        const [districtResponse, upazilaResponse] = await Promise.all([
          fetch("/data/districts.json"),
          fetch("/data/upazilas.json"),
        ]);

        if (!districtResponse.ok || !upazilaResponse.ok) {
          throw new Error("Unable to load Bangladesh location data.");
        }

        const districtPayload = (await districtResponse.json()) as GeoRecord[];
        const upazilaPayload = (await upazilaResponse.json()) as GeoRecord[];

        const districtTable = districtPayload.find(
          (item) => item.type === "table" && item.name === "districts"
        );

        const upazilaTable = upazilaPayload.find(
          (item) => item.type === "table" && item.name === "upazilas"
        );

        const districtRows = districtTable?.data ?? [];
        const upazilaRows = upazilaTable?.data ?? [];

        const parsedDistricts = districtRows
          .filter(
            (item) =>
              typeof item.id === "string" &&
              typeof item.name === "string"
          )
          .map((item) => ({
            id: String(item.id),
            name: String(item.name),
          }))
          .sort((a, b) => a.name.localeCompare(b.name));

        const parsedUpazilas = upazilaRows
          .filter(
            (item) =>
              typeof item.id === "string" &&
              typeof item.district_id === "string" &&
              typeof item.name === "string"
          )
          .map((item) => ({
            id: String(item.id),
            district_id: String(item.district_id),
            name: String(item.name),
          }))
          .sort((a, b) => a.name.localeCompare(b.name));

        if (!parsedDistricts.length || !parsedUpazilas.length) {
          throw new Error("Bangladesh location data is incomplete.");
        }

        if (!cancelled) {
          setDistricts(parsedDistricts);
          setUpazilas(parsedUpazilas);
        }
      } catch {
        if (!cancelled) {
          setError(
            "District and Upazila data could not be loaded. Please refresh the page."
          );
        }
      } finally {
        if (!cancelled) setGeoLoading(false);
      }
    }

    loadGeoData();

    return () => {
      cancelled = true;
    };
  }, []);

  const selectedDistrict = useMemo(
    () => districts.find((district) => district.id === districtId),
    [districts, districtId]
  );

  const filteredUpazilas = useMemo(
    () => upazilas.filter((upazila) => upazila.district_id === districtId),
    [upazilas, districtId]
  );

  const selectedUpazila = useMemo(
    () => filteredUpazilas.find((upazila) => upazila.id === upazilaId),
    [filteredUpazilas, upazilaId]
  );

  function handleAvatarChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];

    if (!file) return;

    setError("");

    if (!file.type.startsWith("image/")) {
      setError("Please choose a valid image file.");
      event.target.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError("Avatar image must be 5 MB or smaller.");
      event.target.value = "";
      return;
    }

    setAvatarFile(file);
    setAvatarPreview(URL.createObjectURL(file));
  }

  function removeAvatar() {
    setAvatarFile(null);
    setAvatarPreview("");

    const input = document.getElementById(
      "register-avatar"
    ) as HTMLInputElement | null;

    if (input) input.value = "";
  }

  useEffect(() => {
    return () => {
      if (avatarPreview) URL.revokeObjectURL(avatarPreview);
    };
  }, [avatarPreview]);

  async function uploadAvatar(): Promise<string> {
    if (!avatarFile) {
      throw new Error("Please select your profile avatar.");
    }

    const formData = new FormData();
    formData.append("image", avatarFile);

    const response = await fetch("/api/upload/avatar", {
      method: "POST",
      body: formData,
    });

    const result = await response.json();

    if (!response.ok || !result.url) {
      throw new Error(result.message || "Avatar upload failed.");
    }

    return result.url as string;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    if (!selectedDistrict || !selectedUpazila) {
      setError("Please select your District and Upazila.");
      return;
    }

    if (!avatarFile) {
      setError("Please upload your profile avatar.");
      return;
    }

    if (password.length < 8) {
      setError("Password must contain at least 8 characters.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Your passwords do not match.");
      return;
    }

    setIsLoading(true);

    try {
      const avatarUrl = await uploadAvatar();

      const result = await authClient.signUp.email({
        name: name.trim(),
        email: email.trim(),
        password,
        image: avatarUrl,
        bloodGroup,
        district: selectedDistrict.name,
        upazila: selectedUpazila.name,
        callbackURL: "/dashboard",
      });

      if (result.error) {
        throw new Error(
          result.error.message || "Unable to create your account."
        );
      }

      router.replace("/dashboard");
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong. Please try again."
      );
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <main className="register-page">
      <div className="register-background">
        <AnimatePresence mode="sync">
          <motion.div
            key={activeSlide}
            className="register-background-image"
            style={{
              backgroundImage: `url("${backgroundSlides[activeSlide]}")`,
            }}
            initial={{ opacity: 0, scale: 1.035 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 2, ease: "easeInOut" }}
          />
        </AnimatePresence>

        <div className="register-background-overlay" />
        <div className="register-background-orb register-orb-one" />
        <div className="register-background-orb register-orb-two" />
        <div className="register-background-lines" />
      </div>

      <header className="register-topbar">
  <BrandLogo />

  <div className="register-topbar-actions">
    <div className="register-topbar-note">
      <span className="register-live-dot" />
      <span>JOIN THE COMMUNITY</span>
    </div>

    <motion.div
      className="register-dashboard-wrap"
      initial={{ opacity: 0, x: 24, scale: 0.94 }}
      animate={{ opacity: 1, x: 0, scale: 1 }}
      transition={{
        duration: 0.85,
        ease: [0.22, 1, 0.36, 1],
      }}
      whileHover={{
        y: -4,
        scale: 1.045,
        transition: {
          type: "spring",
          stiffness: 280,
          damping: 16,
        },
      }}
      whileTap={{ scale: 0.94 }}
    >
      <Link
        href="/"
        className="register-dashboard-button"
        aria-label="Go to homepage"
      >
        <span className="register-dashboard-label">Dashboard</span>

        <motion.span
          className="register-dashboard-arrow"
          whileHover={{ x: 5, rotate: -45 }}
          transition={{
            type: "spring",
            stiffness: 350,
            damping: 12,
          }}
        >
          <ArrowRight size={17} strokeWidth={2.2} />
        </motion.span>

        <span className="register-dashboard-shine" />
        <span className="register-dashboard-glow" />
      </Link>
    </motion.div>
  </div>
</header>

        <section className="register-main-content">
          <motion.section
            className="register-form-section"
            initial={{ opacity: 0, y: 20, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className="register-form-glass">
              <div className="register-card-top-line" />

              <div className="register-form-inner">
                <div className="register-form-heading">
                  <div>
                    <p className="register-form-kicker">
                      CREATE YOUR ACCOUNT
                    </p>
                    <h1>Join ROKTO-SETU</h1>
                    <p className="register-form-description">
                      Your details help us connect donors with those in need.
                    </p>
                  </div>
                </div>

                <form className="register-form" onSubmit={handleSubmit}>
                  <div className="register-avatar-section">
                    <div className="register-avatar-preview">
                      {avatarPreview ? (
                        <img src={avatarPreview} alt="Avatar preview" />
                      ) : (
                        <ImagePlus size={21} />
                      )}
                    </div>

                    <div className="register-avatar-copy">
                      <strong>Profile photo</strong>
                      <span>JPG, PNG or WEBP · Maximum 5 MB</span>

                      <label
                        htmlFor="register-avatar"
                        className="register-avatar-upload"
                      >
                        <ImagePlus size={14} />
                        {avatarFile ? "Change photo" : "Upload photo"}
                      </label>

                      <input
                        id="register-avatar"
                        type="file"
                        accept="image/*"
                        onChange={handleAvatarChange}
                        hidden
                      />
                    </div>

                    {avatarPreview && (
                      <button
                        type="button"
                        className="register-avatar-remove"
                        onClick={removeAvatar}
                        aria-label="Remove avatar"
                      >
                        <X size={15} />
                      </button>
                    )}
                  </div>

                  <div className="register-field">
                    <label htmlFor="register-name">Full name</label>
                    <div className="register-input-wrap">
                      <UserRound size={16} />
                      <input
                        id="register-name"
                        type="text"
                        placeholder="Enter your full name"
                        value={name}
                        onChange={(event) => setName(event.target.value)}
                        autoComplete="name"
                        required
                      />
                    </div>
                  </div>

                  <div className="register-field">
                    <label htmlFor="register-email">Email address</label>
                    <div className="register-input-wrap">
                      <Mail size={16} />
                      <input
                        id="register-email"
                        type="email"
                        placeholder="you@example.com"
                        value={email}
                        onChange={(event) => setEmail(event.target.value)}
                        autoComplete="email"
                        required
                      />
                    </div>
                  </div>

                  <div className="register-field">
                    <label htmlFor="register-blood">Blood group</label>
                    <div className="register-input-wrap">
                      <Droplet size={16} />
                      <select
                        id="register-blood"
                        value={bloodGroup}
                        onChange={(event) => setBloodGroup(event.target.value)}
                        required
                      >
                        <option value="">Select your blood group</option>
                        {[
                          "A+",
                          "A-",
                          "B+",
                          "B-",
                          "AB+",
                          "AB-",
                          "O+",
                          "O-",
                        ].map((group) => (
                          <option value={group} key={group}>
                            {group}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="register-location-grid">
                    <div className="register-field">
                      <label htmlFor="register-district">District</label>
                      <div className="register-input-wrap">
                        <MapPin size={16} />
                        <select
                          id="register-district"
                          value={districtId}
                          onChange={(event) => {
                            setDistrictId(event.target.value);
                            setUpazilaId("");
                          }}
                          disabled={geoLoading}
                          required
                        >
                          <option value="">
                            {geoLoading ? "Loading..." : "Select district"}
                          </option>
                          {districts.map((district) => (
                            <option key={district.id} value={district.id}>
                              {district.name}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="register-field">
                      <label htmlFor="register-upazila">Upazila</label>
                      <div className="register-input-wrap">
                        <MapPin size={16} />
                        <select
                          id="register-upazila"
                          value={upazilaId}
                          onChange={(event) => setUpazilaId(event.target.value)}
                          disabled={!districtId || geoLoading}
                          required
                        >
                          <option value="">Select Upazila</option>
                          {filteredUpazilas.map((upazila) => (
                            <option key={upazila.id} value={upazila.id}>
                              {upazila.name}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </div>

                  <div className="register-field">
                    <label htmlFor="register-password">Password</label>
                    <div className="register-input-wrap">
                      <LockKeyhole size={16} />
                      <input
                        id="register-password"
                        type={showPassword ? "text" : "password"}
                        placeholder="At least 8 characters"
                        value={password}
                        onChange={(event) => setPassword(event.target.value)}
                        autoComplete="new-password"
                        minLength={8}
                        required
                      />
                      <button
                        type="button"
                        className="register-password-toggle"
                        onClick={() => setShowPassword((value) => !value)}
                        aria-label={
                          showPassword ? "Hide password" : "Show password"
                        }
                      >
                        {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                      </button>
                    </div>
                  </div>

                  <div className="register-field">
                    <label htmlFor="register-confirm-password">
                      Confirm password
                    </label>
                    <div className="register-input-wrap">
                      <LockKeyhole size={16} />
                      <input
                        id="register-confirm-password"
                        type={showConfirmPassword ? "text" : "password"}
                        placeholder="Enter your password again"
                        value={confirmPassword}
                        onChange={(event) =>
                          setConfirmPassword(event.target.value)
                        }
                        autoComplete="new-password"
                        required
                      />
                      <button
                        type="button"
                        className="register-password-toggle"
                        onClick={() =>
                          setShowConfirmPassword((value) => !value)
                        }
                        aria-label={
                          showConfirmPassword
                            ? "Hide password"
                            : "Show password"
                        }
                      >
                        {showConfirmPassword ? (
                          <EyeOff size={16} />
                        ) : (
                          <Eye size={16} />
                        )}
                      </button>
                    </div>
                  </div>

                  {error && (
                    <motion.div
                      className="register-error"
                      initial={{ opacity: 0, y: -5 }}
                      animate={{ opacity: 1, y: 0 }}
                    >
                      <X size={15} />
                      <span>{error}</span>
                    </motion.div>
                  )}

                  <motion.button
                    type="submit"
                    className="register-submit"
                    disabled={isLoading || geoLoading}
                    whileHover={{ y: -2 }}
                    whileTap={{ scale: 0.985 }}
                  >
                    <span className="register-submit-shine" />

                    <span className="register-submit-text">
                      {isLoading ? "Creating your account..." : "Create account"}
                    </span>

                    {isLoading ? (
                      <span className="register-button-spinner" />
                    ) : (
                      <ArrowRight
                        size={17}
                        className="register-submit-arrow"
                      />
                    )}
                  </motion.button>
                </form>

                <div className="register-security-note">
                  <ShieldCheck size={15} />
                  <span>Your information is protected.</span>
                </div>

                <div className="register-login-link">
                  Already have an account?{" "}
                  <Link href="/login">
                    Sign in <ArrowRight size={13} />
                  </Link>
                </div>
              </div>
            </div>
          </motion.section>
        </section>

               <footer className="register-page-footer">
          <span>© 2026 ROKTO-SETU</span>
          <span>EVERY DROP CONNECTS A LIFE</span>
        </footer>
    </main>
  );
}