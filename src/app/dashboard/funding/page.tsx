
"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ArrowDownLeft,
  CheckCircle2,
  Clock3,
  CreditCard,
  Heart,
  LoaderCircle,
  RefreshCw,
  ShieldCheck,
  X,
  XCircle,
} from "lucide-react";
import { apiRequest } from "@/lib/api";
import "./funding.css";

type Funding = {
  _id?: string;
  amount: number;
  currency: string;
  tranId: string;
  paymentMethod: string;
  status: "pending" | "paid" | "failed" | "canceled";
  validatedAt: string | null;
  createdAt: string;
};

type FundingListResponse = {
  success: boolean;
  message?: string;
  data: Funding[];
};

type CreateFundingResponse = {
  success: boolean;
  message?: string;
  data: {
    paymentUrl: string;
    tranId: string;
  };
};

export default function FundingPage() {
  const reduceMotion = useReducedMotion();

  const [amount, setAmount] = useState("100");
  const [customerPhone, setCustomerPhone] = useState("");
  const [fundings, setFundings] = useState<Funding[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadFundings = useCallback(async (showRefresh = false) => {
    if (showRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    setError("");

    try {
      const response = await apiRequest<FundingListResponse>(
        "/api/funding/my",
      );

      setFundings(
        Array.isArray(response.data) ? response.data : [],
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load your funding history.",
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadFundings();
  }, [loadFundings]);

  useEffect(() => {
    if (!success) return;

    const timeout = window.setTimeout(() => setSuccess(""), 4000);
    return () => window.clearTimeout(timeout);
  }, [success]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const numericAmount = Number(amount);

    if (!Number.isInteger(numericAmount) || numericAmount < 10) {
      setError("Minimum funding amount is 10 BDT.");
      return;
    }

    if (numericAmount > 500000) {
      setError("Maximum funding amount is 500,000 BDT.");
      return;
    }

    if (!customerPhone.trim()) {
      setError("Please enter your phone number.");
      return;
    }

    setSubmitting(true);
    setError("");
    setSuccess("");

    try {
      const response = await apiRequest<CreateFundingResponse>(
        "/api/funding",
        {
          method: "POST",
          body: JSON.stringify({
            amount: numericAmount,
            customerPhone: customerPhone.trim(),
          }),
        },
      );

      if (!response.data?.paymentUrl) {
        throw new Error("Payment gateway did not return a payment URL.");
      }

      window.location.assign(response.data.paymentUrl);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to start the payment.",
      );
      setSubmitting(false);
    }
  }

  const totalPaid = fundings
    .filter((item) => item.status === "paid")
    .reduce((total, item) => total + item.amount, 0);

  const pendingCount = fundings.filter(
    (item) => item.status === "pending",
  ).length;

  const transition = reduceMotion
    ? { duration: 0 }
    : { duration: 0.4, ease: "easeOut" as const };

  function formatDate(value: string) {
    if (!value) return "Not available";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return "Not available";

    return date.toLocaleDateString("en-GB", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  }

  function statusIcon(status: Funding["status"]) {
    if (status === "paid") return <CheckCircle2 size={15} />;
    if (status === "failed") return <XCircle size={15} />;
    if (status === "canceled") return <X size={15} />;
    return <Clock3 size={15} />;
  }

  return (
    <main className="funding-page">
      <div className="funding-container">
        <motion.header
          className="funding-heading"
          initial={reduceMotion ? false : { opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={transition}
        >
          <div>
            <div className="funding-eyebrow">
              <span className="funding-eyebrow-dot" />
              SUPPORT OUR MISSION
            </div>
            <h1>Fund ROKTO-SETU</h1>
            <p>
              Your contribution helps us build a stronger blood donation
              community and connect more lives.
            </p>
          </div>

          <div className="funding-breadcrumb">
            <span>Dashboard</span>
            <span className="funding-breadcrumb-divider">/</span>
            <strong>Funding</strong>
          </div>
        </motion.header>

        <AnimatePresence>
          {error && (
            <motion.div
              className="funding-alert funding-alert-error"
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
            >
              <XCircle size={17} />
              <span>{error}</span>
              <button onClick={() => setError("")} aria-label="Dismiss">
                <X size={16} />
              </button>
            </motion.div>
          )}

          {success && (
            <motion.div
              className="funding-alert funding-alert-success"
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
            >
              <CheckCircle2 size={17} />
              <span>{success}</span>
              <button onClick={() => setSuccess("")} aria-label="Dismiss">
                <X size={16} />
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        <section className="funding-summary-grid">
          <motion.article
            className="funding-summary-card funding-summary-highlight"
            initial={reduceMotion ? false : { opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={transition}
          >
            <div className="funding-summary-icon">
              <Heart size={21} />
            </div>
            <div>
              <span>Total contributed</span>
              <strong>৳{totalPaid.toLocaleString("en-BD")}</strong>
              <small>Successfully completed payments</small>
            </div>
          </motion.article>

          <motion.article
            className="funding-summary-card"
            initial={reduceMotion ? false : { opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ ...transition, delay: 0.08 }}
          >
            <div className="funding-summary-icon funding-summary-icon-soft">
              <CreditCard size={21} />
            </div>
            <div>
              <span>Total transactions</span>
              <strong>{fundings.length}</strong>
              <small>All your funding activities</small>
            </div>
          </motion.article>

          <motion.article
            className="funding-summary-card"
            initial={reduceMotion ? false : { opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ ...transition, delay: 0.16 }}
          >
            <div className="funding-summary-icon funding-summary-icon-pending">
              <Clock3 size={21} />
            </div>
            <div>
              <span>Pending payments</span>
              <strong>{pendingCount}</strong>
              <small>Awaiting payment confirmation</small>
            </div>
          </motion.article>
        </section>

        <section className="funding-content-grid">
          <motion.div
            className="funding-form-card"
            initial={reduceMotion ? false : { opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ ...transition, delay: 0.12 }}
          >
            <div className="funding-card-heading">
              <div className="funding-card-icon">
                <Heart size={19} />
              </div>
              <div>
                <h2>Make a contribution</h2>
                <p>Choose an amount to support our platform.</p>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="funding-form">
              <label htmlFor="funding-amount">Funding amount (BDT)</label>

              <div className="funding-amount-input">
                <span>৳</span>
                <input
                  id="funding-amount"
                  type="number"
                  min="10"
                  max="500000"
                  step="1"
                  value={amount}
                  onChange={(event) => setAmount(event.target.value)}
                  placeholder="Enter amount"
                  required
                  disabled={submitting}
                />
              </div>

              <div className="funding-quick-amounts">
                {[100, 200, 500, 1000].map((value) => (
                  <button
                    type="button"
                    key={value}
                    className={amount === String(value) ? "active" : ""}
                    onClick={() => setAmount(String(value))}
                    disabled={submitting}
                  >
                    ৳{value.toLocaleString("en-BD")}
                  </button>
                ))}
              </div>

              <label htmlFor="funding-phone">Phone number</label>
              <input
                className="funding-phone-input"
                id="funding-phone"
                type="tel"
                value={customerPhone}
                onChange={(event) => setCustomerPhone(event.target.value)}
                placeholder="01XXXXXXXXX"
                maxLength={20}
                required
                disabled={submitting}
              />

              <div className="funding-payment-note">
                <ShieldCheck size={17} />
                <span>
                  Secure payment processing through SSLCommerz.
                  Your payment details are handled by the payment gateway.
                </span>
              </div>

              <button
                className="funding-submit-button"
                type="submit"
                disabled={submitting}
              >
                {submitting ? (
                  <>
                    <LoaderCircle className="funding-spin" size={18} />
                    Connecting to payment gateway...
                  </>
                ) : (
                  <>
                    <CreditCard size={18} />
                    Continue to payment
                    <ArrowDownLeft size={17} />
                  </>
                )}
              </button>

              <p className="funding-minimum-note">
                Minimum ৳10 · Maximum ৳500,000
              </p>
            </form>
          </motion.div>

          <motion.aside
            className="funding-impact-card"
            initial={reduceMotion ? false : { opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ ...transition, delay: 0.2 }}
          >
            <div className="funding-impact-top">
              <span className="funding-impact-label">WHY YOUR SUPPORT MATTERS</span>
              <div className="funding-impact-icon">
                <Heart size={23} />
              </div>
            </div>

            <h2>Every contribution makes a difference.</h2>
            <p>
              Your support helps ROKTO-SETU maintain its platform,
              improve donor connections and make the donation process
              more accessible.
            </p>

            <div className="funding-impact-divider" />

            <div className="funding-impact-points">
              <div>
                <CheckCircle2 size={17} />
                <span>Support platform maintenance</span>
              </div>
              <div>
                <CheckCircle2 size={17} />
                <span>Improve donor accessibility</span>
              </div>
              <div>
                <CheckCircle2 size={17} />
                <span>Strengthen the donation community</span>
              </div>
            </div>

            <div className="funding-impact-footer">
              ROKTO-SETU
              <span>EVERY DROP CONNECTS A LIFE</span>
            </div>
          </motion.aside>
        </section>

        <section className="funding-history-card">
          <div className="funding-history-heading">
            <div>
              <h2>Funding history</h2>
              <p>Review your previous contributions and payment status.</p>
            </div>

            <button
              className="funding-refresh-button"
              type="button"
              onClick={() => void loadFundings(true)}
              disabled={refreshing || loading}
            >
              <RefreshCw
                size={15}
                className={refreshing ? "funding-spin" : ""}
              />
              Refresh
            </button>
          </div>

          {loading ? (
            <div className="funding-history-state">
              <LoaderCircle className="funding-spin" size={25} />
              <span>Loading your funding history...</span>
            </div>
          ) : fundings.length === 0 ? (
            <div className="funding-empty-state">
              <div className="funding-empty-icon">
                <CreditCard size={24} />
              </div>
              <h3>No contributions yet</h3>
              <p>Your completed and pending transactions will appear here.</p>
            </div>
          ) : (
            <div className="funding-table-wrap">
              <table className="funding-table">
                <thead>
                  <tr>
                    <th>Transaction</th>
                    <th>Date</th>
                    <th>Method</th>
                    <th>Amount</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {fundings.map((funding, index) => (
                    <tr key={funding._id || funding.tranId || index}>
                      <td>
                        <span className="funding-transaction-id">
                          {funding.tranId}
                        </span>
                      </td>
                      <td>{formatDate(funding.createdAt)}</td>
                      <td>SSLCommerz</td>
                      <td className="funding-table-amount">
                        ৳{funding.amount.toLocaleString("en-BD")}
                      </td>
                      <td>
                        <span className={`funding-status funding-status-${funding.status}`}>
                          {statusIcon(funding.status)}
                          {funding.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
