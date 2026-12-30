import { Link } from "react-router-dom";
import "./About.css";

const propertyTypes = ["Houses", "Apartments", "Land", "Commercial"];

const steps = [
  {
    title: "Explore properties",
    text: "Browse houses, apartments, land, and commercial listings that match your needs.",
  },
  {
    title: "Find your property",
    text: "Compare details, photos, prices, and locations before you decide.",
  },
  {
    title: "Book with confidence",
    text: "Submit a booking request and complete the available payment process on the platform.",
  },
];

const features = [
  { title: "Property discovery", text: "Every property type in one place." },
  { title: "Convenience", text: "Manage your whole property journey on one platform." },
  { title: "Transparency", text: "Clearer property information and a clearer booking process." },
  { title: "Built for Nepal", text: "Designed for Nepal's buyers, sellers, and renters." },
];

function About() {
  return (
    <main className="ab">
      {/* HERO */}
      <section className="ab-hero">
        <div className="ab-hero-text">
          <p className="ab-tag">About Prime Estate</p>
          <h1>Finding your place. Building your future.</h1>
          <p className="ab-lead">
            We make discovering, buying, and renting property in Nepal simpler,
            smarter, and more transparent.
          </p>
          <div className="ab-actions">
            <Link to="/properties" className="ab-btn ab-btn-primary">
              Explore properties
            </Link>
            <a href="#how-it-works" className="ab-btn ab-btn-outline">
              How it works
            </a>
          </div>
        </div>

        <div className="ab-hero-media">
          <img
            src="https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1000&q=75"
            alt="Modern home exterior"
            loading="eager"
          />
          <ul className="ab-chips" aria-label="Property types">
            {propertyTypes.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
        </div>
      </section>

      {/* WHO WE ARE */}
      <section className="ab-who">
        <h2>A better way to find your place in Nepal.</h2>
        <div>
          <p>
            Prime Estate is a modern real estate platform that connects property
            seekers with owners. Whether you want a dream home, land to invest
            in, or a rental, we aim to make the journey easier.
          </p>
          <p>
            Finding the right property should be straightforward, convenient,
            and transparent.
          </p>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section className="ab-how" id="how-it-works">
        <div className="ab-how-head">
          <h2>Three steps to your next property</h2>
        </div>
        <ol className="ab-steps">
          {steps.map((s, i) => (
            <li key={s.title}>
              <span className="ab-num" aria-hidden="true">
                {i + 1}
              </span>
              <h3>{s.title}</h3>
              <p>{s.text}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* MISSION + VISION */}
      <section className="ab-mv">
        <article>
          <h3>Our mission</h3>
          <strong>Making real estate simpler.</strong>
          <p>
            To simplify property discovery and create a convenient experience
            for buyers, sellers, and renters across Nepal.
          </p>
        </article>
        <article>
          <h3>Our vision</h3>
          <strong>Building trust through technology.</strong>
          <p>
            To become a trusted digital destination for real estate through
            transparency, accessibility, and innovation.
          </p>
        </article>
      </section>

      {/* WHY */}
      <section className="ab-why">
        <h2>Why Prime Estate</h2>
        <ul className="ab-feats">
          {features.map((f) => (
            <li key={f.title}>
              <h3>{f.title}</h3>
              <p>{f.text}</p>
            </li>
          ))}
        </ul>
      </section>

      {/* CTA */}
      <section className="ab-cta">
        <h2>Ready to find your place?</h2>
        <Link to="/properties" className="ab-btn ab-btn-primary">
          Browse properties
        </Link>
      </section>
    </main>
  );
}

export default About;