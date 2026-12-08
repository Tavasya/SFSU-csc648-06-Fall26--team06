import AvatarPreview from "@/components/student/AvatarPreview";
import { PROFILE_DEFAULTS } from "@/lib/student/profile";
import "@/components/student/profile.css";

export default function SharedProfile({ profile, fallbackName = "Private profile" }) {
  const p = { ...PROFILE_DEFAULTS, ...Object.fromEntries(Object.entries(profile || {}).filter(([, value]) => value != null)) };
  return <section className="ga-card shared-profile">
    <div className="avatar-stage"><AvatarPreview skin={p.avatar_skin_color} hair={p.avatar_hair_color} shirt={p.avatar_shirt_color} pants={p.avatar_pants_color} presentation={p.avatar_presentation} /></div>
    <div className="shared-profile-info">
      <h2>{p.profile_public ? p.display_name : fallbackName}</h2>
      {p.profile_public ? <p>{[p.academic_year, p.major].filter(Boolean).join(" · ") || "No additional details shared."}</p> : <p className="ga-muted">This profile is private.</p>}
    </div>
  </section>;
}
