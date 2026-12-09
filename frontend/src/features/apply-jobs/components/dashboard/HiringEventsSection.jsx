import React from "react";
import { Link } from "react-router-dom";
import { MapPin, Building2, Briefcase } from "lucide-react";

export default function HiringEventsSection({
  events = [],
  registeredEvents = [],
  onRegister,
}) {
  const liveCount = events.filter((e) => e.isLive).length || events.length;

  return (
    <section className="ajd-card" id="ajd-events">
      <div className="ajd-card-head">
        <div>
          <h2>Hiring events &amp; walk-ins</h2>
          <p className="ajd-card-kicker">Fairs, campus drives and on-site interviews this week</p>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
          <span className="ajd-live-mini">
            <span className="ajd-pulse" /> {liveCount} live
          </span>
          <Link to="/apply-jobs/events" className="ajd-view-link">
            View all →
          </Link>
        </div>
      </div>
      <div className="ajd-events">
        {events.map((ev) => {
          const evId = ev._id || ev.id;
          const isRegistered = Boolean(ev.registered) || registeredEvents.includes(evId);
          return (
            <article key={evId} className="ajd-event">
              <div className="ajd-event-date">
                <strong>{ev.dateLabel || ev.date}</strong>
                <span>{ev.type}</span>
              </div>
              <div className="ajd-event-body">
                <h3>{ev.title}</h3>
                <p><MapPin size={12} /> {ev.location || ev.loc} · {ev.time}</p>
                <div className="ajd-event-meta">
                  <span><Building2 size={12} /> {ev.companiesCount ?? ev.companies} companies</span>
                  <span><Briefcase size={12} /> {ev.rolesLabel || ev.roles} roles</span>
                </div>
              </div>
              <button
                type="button"
                className={`ajd-event-cta ${isRegistered ? "done" : ""}`}
                onClick={() => onRegister(evId, ev)}
              >
                {isRegistered ? "Registered" : ev.cta}
              </button>
            </article>
          );
        })}
      </div>
    </section>
  );
}
