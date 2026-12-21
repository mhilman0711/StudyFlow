import './StudyflowLogo.css'

export default function StudyflowLogo({ sidebar = false }) {
  const logo = <img className="studyflow-logo" src="/images/studyflow.png" alt="Studyflow" />
  if (!sidebar) return logo
  return <picture>
    <source media="(max-width: 700px)" srcSet="/images/studyflow-icon.svg" />
    {logo}
  </picture>
}
