export default function Section({ id, title, description, danger, children }) {
    return (
      <section className={`panel section${danger ? " panel-danger" : ""}`} id={id} aria-labelledby={`${id}-title`}>
        <div className="section-head">
          <h2 id={`${id}-title`}>{title}</h2>
          {description && <p>{description}</p>}
        </div>
        {children}
      </section>
    );
  }