export default function ProjectDetailLoading() {
  return (
    <article className="wrap subpage case" aria-busy="true" aria-label="Loading project details">
      <div className="skeleton skeleton-pill" />
      <div className="skeleton skeleton-title" />
      <div className="skeleton skeleton-line" />
      <div className="skeleton skeleton-line short" />
      <div className="skeleton skeleton-media wide" />
      <div className="skeleton skeleton-line" />
      <div className="skeleton skeleton-line" />
    </article>
  )
}
