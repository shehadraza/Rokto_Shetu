
"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Activity,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Droplet,
  MapPin,
  Search,
  ShieldCheck,
  Users,
} from "lucide-react";
import districtsJson from "@/data/districts.json";
import upazilasJson from "@/data/upazilas.json";
import "./search-donors.css";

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

const PAGE_LIMIT = 12;

type District = {
  id: string;
  name: string;
  bn_name: string;
};

type Upazila = {
  id: string;
  district_id: string;
  name: string;
  bn_name: string;
};

type Dataset = {
  data: District[] | Upazila[];
};

type Donor = {
  id: string;
  name: string;
  image: string | null;
  bloodGroup: string;
  district: string;
  upazila: string;
  isDemo: boolean;
};

type DonorResponse = {
  success: boolean;
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
  data: Donor[];
  message?: string;
};

const districts = (districtsJson as unknown as [unknown, unknown, Dataset])[2]
  .data as District[];

const upazilas = (upazilasJson as unknown as [unknown, unknown, Dataset])[2]
  .data as Upazila[];

export default function SearchDonorsPage() {
  const [bloodGroup, setBloodGroup] = useState("");
  const [district, setDistrict] = useState("");
  const [upazila, setUpazila] = useState("");

  const [appliedFilters, setAppliedFilters] = useState({
    bloodGroup: "",
    district: "",
    upazila: "",
  });

  const [hasSearched, setHasSearched] = useState(false);
  const [donors, setDonors] = useState<Donor[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const availableUpazilas = useMemo(() => {
    if (!district) return [];

    const selectedDistrict = districts.find(
      (item) => item.name === district,
    );

    if (!selectedDistrict) return [];

    return upazilas.filter(
      (item) => item.district_id === selectedDistrict.id,
    );
  }, [district]);

  useEffect(() => {
    if (!hasSearched) return;

    const controller = new AbortController();

    async function fetchDonors() {
      setLoading(true);
      setError("");

      try {
        const params = new URLSearchParams();

        params.set("page", String(page));
        params.set("limit", String(PAGE_LIMIT));

        if (appliedFilters.bloodGroup) {
          params.set("bloodGroup", appliedFilters.bloodGroup);
        }

        if (appliedFilters.district) {
          params.set("district", appliedFilters.district);
        }

        if (appliedFilters.upazila) {
          params.set("upazila", appliedFilters.upazila);
        }

        const response = await fetch(
          `${API_BASE_URL}/api/donors/search?${params.toString()}`,
          {
            method: "GET",
            cache: "no-store",
            headers: {
              Accept: "application/json",
            },
            signal: controller.signal,
          },
        );

        const result = (await response.json()) as DonorResponse;

        if (!response.ok || !result.success) {
          throw new Error(result.message || "Unable to load donors.");
        }

        setDonors(Array.isArray(result.data) ? result.data : []);
        setTotal(result.total || 0);
        setTotalPages(Math.max(1, result.totalPages || 1));
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") return;

        setError(
          err instanceof Error
            ? err.message
            : "Something went wrong. Please try again.",
        );
        setDonors([]);
        setTotal(0);
        setTotalPages(1);
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    void fetchDonors();

    return () => controller.abort();
  }, [hasSearched, appliedFilters, page]);

  const handleSearch = () => {
    setPage(1);
    setAppliedFilters({
      bloodGroup,
      district,
      upazila,
    });
    setHasSearched(true);
  };

  const handleClear = () => {
    setBloodGroup("");
    setDistrict("");
    setUpazila("");
    setPage(1);
    setAppliedFilters({
      bloodGroup: "",
      district: "",
      upazila: "",
    });
    setHasSearched(true);
  };

  const activeFilterCount = [
    bloodGroup,
    district,
    upazila,
  ].filter(Boolean).length;

  return (
    <main className="public-donor-search">
      <section className="donor-search-hero">
        <div className="donor-hero-image" aria-hidden="true" />
        <div className="donor-hero-shade" aria-hidden="true" />
        <div className="donor-hero-grain" aria-hidden="true" />

        <div className="donor-hero-inner">
          <div className="donor-hero-content">
            <div className="donor-eyebrow">
              <Activity size={19} strokeWidth={1.8} />
              <span>ROKTO-SETU BLOOD NETWORK</span>
            </div>

            <h1>
              Find a donor.
              <br />
              <span>Give hope.</span>
            </h1>

            <p className="donor-hero-description">
              The right donor can make all the difference. Search our
              community by blood group and location to find a potential
              match when it matters most.
            </p>

            <div className="donor-hero-trust">
              <ShieldCheck size={19} />
              <span>Connecting donors with people in need.</span>
            </div>
          </div>

          <div className="donor-hero-art-label">
            <span className="donor-art-line" />
            <span>ONE COMMUNITY. EVERY DROP COUNTS.</span>
          </div>
        </div>

        <div className="donor-search-stats">
          <div className="donor-search-stats-inner">
            <div className="donor-stat">
              <Droplet className="donor-stat-icon" />
              <div>
                <strong>08</strong>
                <span>Blood groups</span>
              </div>
            </div>

            <div className="donor-stat-divider" />

            <div className="donor-stat">
              <MapPin className="donor-stat-icon" />
              <div>
                <strong>64</strong>
                <span>Districts</span>
              </div>
            </div>

            <div className="donor-stat-divider" />

            <div className="donor-stat">
              <Users className="donor-stat-icon" />
              <div>
                <strong>495</strong>
                <span>Upazilas</span>
              </div>
            </div>

            <div className="donor-stat-message">
              <Activity size={25} />
              <span>Every donor matters</span>
            </div>
          </div>
        </div>
      </section>

      <section className="donor-search-main" id="donor-results">
        <div className="donor-search-container">
          <div className="donor-section-heading">
            <div>
              <div className="donor-section-kicker">
                <span />
                FIND YOUR MATCH
              </div>

              <h2>
                Search blood donors.
                <br />
                Find a <span>lifeline.</span>
              </h2>

              <p>
                Select a blood group and location to find active donors
                in your area.
              </p>
            </div>

            {hasSearched && (
              <div className="donor-match-card">
                <Users size={36} />
                <div>
                  <strong>{total}</strong>
                  <span>matching donors</span>
                </div>
              </div>
            )}
          </div>

          <div className="donor-search-workspace">
            <aside className="donor-filter-panel">
              <div className="donor-filter-heading">
                <div>
                  <Search size={19} />
                  <h3>Find a donor</h3>
                </div>

                {activeFilterCount > 0 && (
                  <span className="donor-filter-count">
                    {activeFilterCount}
                  </span>
                )}
              </div>

              <p className="donor-filter-description">
                Choose your preferred blood group and location.
              </p>

              <label htmlFor="donor-blood-group">
                Blood group
              </label>

              <select
                id="donor-blood-group"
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

              <label htmlFor="donor-district">
                District
              </label>

              <select
                id="donor-district"
                value={district}
                onChange={(event) => {
                  setDistrict(event.target.value);
                  setUpazila("");
                }}
              >
                <option value="">All districts</option>
                {districts
                  .slice()
                  .sort((a, b) => a.name.localeCompare(b.name))
                  .map((item) => (
                    <option key={item.id} value={item.name}>
                      {item.name}
                    </option>
                  ))}
              </select>

              <label htmlFor="donor-upazila">
                Upazila
              </label>

              <select
                id="donor-upazila"
                value={upazila}
                disabled={!district}
                onChange={(event) => setUpazila(event.target.value)}
              >
                <option value="">
                  {district ? "All upazilas" : "Select district first"}
                </option>

                {availableUpazilas
                  .slice()
                  .sort((a, b) => a.name.localeCompare(b.name))
                  .map((item) => (
                    <option key={item.id} value={item.name}>
                      {item.name}
                    </option>
                  ))}
              </select>

              <button
                type="button"
                className="donor-search-button"
                onClick={handleSearch}
                disabled={loading}
              >
                {loading ? "Searching..." : "Search donors"}
                <ArrowRight size={18} />
              </button>

              {activeFilterCount > 0 && (
                <button
                  type="button"
                  className="donor-clear-button"
                  onClick={handleClear}
                >
                  Clear all filters
                </button>
              )}

              <div className="donor-filter-help">
                <ShieldCheck size={17} />
                <span>
                  Search results include active registered and demo donors.
                </span>
              </div>
            </aside>

            <div className="donor-results">
              <div className="donor-results-toolbar">
                <div>
                  <span className="donor-results-overline">
                    COMMUNITY DIRECTORY
                  </span>
                  <h3>Available donors</h3>
                  <p>
                    {!hasSearched
                      ? "Apply filters to discover donors."
                      : `Showing ${donors.length} of ${total} donors`}
                  </p>
                </div>

                {hasSearched && !loading && !error && (
                  <span className="donor-results-indicator">
                    <span />
                    Search complete
                  </span>
                )}
              </div>

              {!hasSearched ? (
                <div className="donor-results-state">
                  <div className="donor-state-icon">
                    <Search size={27} />
                  </div>
                  <h3>Start your donor search</h3>
                  <p>
                    Select a blood group, district or upazila, then
                    press Search Donors to view matching people.
                  </p>
                </div>
              ) : loading ? (
                <div className="donor-results-state">
                  <div className="donor-loading-icon">
                    <Droplet size={29} />
                  </div>
                  <h3>Finding potential donors...</h3>
                  <p>Please wait while we search the community.</p>
                </div>
              ) : error ? (
                <div className="donor-results-state donor-state-error">
                  <div className="donor-state-icon">
                    <Activity size={27} />
                  </div>
                  <h3>Unable to load donors</h3>
                  <p>{error}</p>
                  <button
                    type="button"
                    onClick={() => setHasSearched(true)}
                  >
                    Try again <ArrowRight size={16} />
                  </button>
                </div>
              ) : donors.length === 0 ? (
                <div className="donor-results-state">
                  <div className="donor-state-icon">
                    <Users size={27} />
                  </div>
                  <h3>No matching donors found</h3>
                  <p>
                    We could not find active donors for these filters.
                    Try another blood group or location.
                  </p>
                  <button
                    type="button"
                    onClick={handleClear}
                  >
                    View all donors <ArrowRight size={16} />
                  </button>
                </div>
              ) : (
                <div className="donor-card-grid">
                  {donors.map((donor) => (
                    <article className="donor-card" key={donor.id}>
                      <div className="donor-card-top">
                        <div className="donor-avatar">
                          {donor.image ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={donor.image}
                              alt={`${donor.name} profile`}
                              loading="lazy"
                            />
                          ) : (
                            <span>
                              {donor.name.charAt(0).toUpperCase()}
                            </span>
                          )}
                        </div>

                        <span className="donor-blood-badge">
                          <Droplet size={15} fill="currentColor" />
                          {donor.bloodGroup}
                        </span>
                      </div>

                      <div className="donor-card-identity">
                        <h3>{donor.name}</h3>
                        <span>
                          {donor.isDemo
                            ? "Community demo donor"
                            : "Registered donor"}
                        </span>
                      </div>

                      <div className="donor-card-location">
                        <MapPin size={17} />
                        <span>
                          {[donor.upazila, donor.district]
                            .filter(Boolean)
                            .join(", ")}
                        </span>
                      </div>

                      <div className="donor-card-footer">
                        <span className="donor-active-status">
                          <span />
                          Active donor
                        </span>
                        {donor.isDemo && (
                          <span className="donor-demo-label">DEMO</span>
                        )}
                      </div>
                    </article>
                  ))}
                </div>
              )}

              {hasSearched && !loading && !error && totalPages > 1 && (
                <div className="donor-pagination">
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

      <section className="donor-bottom-cta">
        <div className="donor-bottom-cta-inner">
          <div className="donor-cta-icon">
            <HeartIcon />
          </div>

          <div>
            <span>BE PART OF THE COMMUNITY</span>
            <h2>Your donation could be someone&apos;s second chance.</h2>
            <p>Register as a donor and help connect lives.</p>
          </div>

          <a href="/register">
            Become a donor <ArrowRight size={18} />
          </a>
        </div>
      </section>
    </main>
  );
}

function HeartIcon() {
  return <Droplet size={27} />;
}
