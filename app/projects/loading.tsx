export default function ProjectsLoading() {
  return (
    <section className="wrap subpage" aria-busy="true" aria-label="Loading projects">
      <div className="skeleton skeleton-title" />
      <div className="work-grid">
        {[0, 1].map((i) => (
          <div className="work skeleton-card" key={i}>
            <div className="skeleton skeleton-media" />
            <div className="skeleton skeleton-heading" />
            <div className="skeleton skeleton-line" />
            <div className="skeleton skeleton-line short" />
          </div>
        ))}
      </div>
    </section>
  )
}
