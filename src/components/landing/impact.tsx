
import { Activity, Droplet, HeartHandshake, Users } from "lucide-react";

const impactItems = [
  {
    icon: Users,
    value: "01",
    label: "One connected community",
  },
  {
    icon: Droplet,
    value: "04",
    label: "Major blood group categories",
  },
  {
    icon: HeartHandshake,
    value: "∞",
    label: "Opportunities to help",
  },
  {
    icon: Activity,
    value: "24/7",
    label: "The need never waits",
  },
];

export default function Impact() {
  return (
    <section className="impact-section">
      <div className="section-heading">
        <span className="section-kicker">WHY WE EXIST</span>
        <h2>
          Small act.
          <br />
          <span>Extraordinary impact.</span>
        </h2>
        <p>
          Every connection brings someone closer to the help they need.
          We make those connections easier.
        </p>
      </div>

      <div className="impact-grid">
        {impactItems.map((item) => {
          const Icon = item.icon;

          return (
            <article className="impact-card" key={item.label}>
              <div className="impact-icon">
                <Icon size={21} />
              </div>
              <strong>{item.value}</strong>
              <span>{item.label}</span>
            </article>
          );
        })}
      </div>

      <p className="impact-disclaimer">
        These are platform design highlights, not verified donation
        or user statistics.
      </p>
    </section>
  );
}
