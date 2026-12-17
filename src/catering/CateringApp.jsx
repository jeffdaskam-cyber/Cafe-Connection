/**
 * CateringApp.jsx — Catering Companion entry point (mounted at /catering).
 *
 * A second entry point into the same Vite app, sharing Firebase config, theme,
 * and auth with the Cafe Connection staff shell. Any @ucar.edu user who signs
 * in here without an existing staff role is provisioned as `requester`.
 */
import { useEffect, useState } from "react";

import { AuthProvider, useAuth } from "../contexts/AuthContext.jsx";
import { useRole } from "../hooks/useRole.js";
import LoginPage from "../pages/LoginPage.jsx";
import { COLORS, FONT, RADIUS, SHADOWS } from "../theme.js";
import { SANDBOX_MODE, isCateringAllowed } from "../config/features.js";
import { hasDraft } from "./formState.js";
import IntakeForm from "./IntakeForm.jsx";
import MyRequests from "./MyRequests.jsx";
import { Banner } from "./ui.jsx";
import { Icon } from "./artwork.jsx";
import bannerPhoto from "./assets/flatirons-winter.webp";

export default function CateringApp() {
  return (
    <AuthProvider selfProvisionRole="requester">
      <CateringShell />
    </AuthProvider>
  );
}

function CateringShell() {
  const { user, loading, logout } = useAuth();
  const { role, roleLoading } = useRole();
  // "list" | "form" — the form is a mode of the same page rather than a route,
  // matching the tab-state navigation the staff shell already uses.
  // An unfinished new request reopens itself, so a refresh mid-form lands the
  // user back in their work rather than on an empty list.
  const [view, setView] = useState(() => (hasDraft() ? "form" : "list"));
  // Set when reopening a saved event for editing; null for a brand-new request.
  const [editing, setEditing] = useState(null);
  // { id, kind } after a save/submit, to highlight and confirm on the list.
  const [justDone, setJustDone] = useState(null);
  // Which sidebar list is showing: "current" or "history".
  const [section, setSection] = useState("current");
  const narrow = useNarrow();

  if (loading) return <Splash label="Loading…" />;

  if (!user) {
    return (
      <LoginPage
        productName="Catering Companion"
        tagline="Event Services"
        description="Sign in with your UCAR Google account to request catering for an event."
      />
    );
  }

  // During the pilot the module is limited to named people. Say so plainly:
  // without this the rules deny self-provisioning and AuthContext reports
  // "We couldn't verify your account", which reads as a broken sign-in rather
  // than an intentional limit. The rules are the boundary; this is the message.
  if (!isCateringAllowed(user.email)) {
    return (
      <NoticeScreen
        title="Not open yet"
        body={`The Catering Companion is in a limited pilot and ${user.email} is not on the list yet. Event Services can add you.`}
        onSignOut={logout}
      />
    );
  }

  if (roleLoading) return <Splash label="Checking your access…" />;

  const goToList = (next) => {
    setSection(next);
    setView("list");
    setEditing(null);
    setJustDone(null);
  };

  return (
    <div style={{
      minHeight: "100vh",
      display: "flex", flexDirection: "column",
      background: SHELL.PAGE_BG,
      color: COLORS.TEXT_PRIMARY,
      fontFamily: FONT.FAMILY,
    }}>
      {SANDBOX_MODE && <SandboxBanner />}

      <header style={{
        background: SHELL.HEADER_BG,
        padding: "0 clamp(16px, 2vw, 24px)",
        minHeight: 64,
        display: "flex", alignItems: "center",
        boxShadow: SHADOWS.MD,
        position: "relative", zIndex: 1,
      }}>
        <button
          onClick={() => goToList("current")}
          style={{
            background: "none", border: "none", cursor: "pointer", padding: "12px 0",
            fontFamily: FONT.FAMILY, fontWeight: 800, fontSize: 22,
            letterSpacing: "0.01em", color: "#FFFFFF", textAlign: "left",
          }}>
          <span style={{ color: COLORS.AQUA }}>UCAR</span> Cafe Connection
        </button>
      </header>

      <div style={{ flex: 1, display: "flex", flexDirection: narrow ? "column" : "row" }}>
        <SideNav
          narrow={narrow}
          active={view === "list" ? section : null}
          onSelect={goToList}
          onSignOut={logout}
        />

        <main style={{
          flex: 1, minWidth: 0,
          padding: narrow ? "16px 14px 48px" : "18px 22px 56px 18px",
        }}>
          {view === "list" && <WelcomeBanner user={user} />}

          {role === null && (
            <Banner tone="warning" title="Setting up your account">
              We&apos;re finishing your first sign-in. If this message stays put, sign out and back in.
            </Banner>
          )}

          {view === "form" ? (
            <div style={{ maxWidth: 940 }}>
              <IntakeForm
                user={user}
                existing={editing}
                onCancel={() => { setEditing(null); setView("list"); }}
                onDone={(eventId, kind) => {
                  setJustDone(eventId ? { id: eventId, kind } : null);
                  setEditing(null);
                  setSection("current");
                  setView("list");
                }}
              />
            </div>
          ) : (
            <MyRequests
              user={user}
              section={section}
              justDone={justDone}
              onNewRequest={() => { setJustDone(null); setEditing(null); setView("form"); }}
              onEdit={(loaded) => { setJustDone(null); setEditing(loaded); setView("form"); }}
            />
          )}
        </main>
      </div>
    </div>
  );
}

// Shell surfaces from the Catering Requests design: a navy header and sidebar
// around a pale, cool-blue page.
const SHELL = {
  PAGE_BG:    "linear-gradient(180deg, #EEF4F8 0%, #E6EEF4 100%)",
  HEADER_BG:  `linear-gradient(90deg, ${COLORS.NAV_BG} 0%, #0B2F5C 60%, #1C4C80 100%)`,
  SIDEBAR_BG: `linear-gradient(180deg, #0B2C55 0%, ${COLORS.NAV_BG} 100%)`,
};

const NAV_ITEMS = [
  { id: "current", label: "Current Events", icon: "calendar" },
  { id: "history", label: "Event History",  icon: "history" },
];

/** Left navigation; collapses to a row above the content on narrow screens. */
function SideNav({ narrow, active, onSelect, onSignOut }) {
  const itemStyle = (isActive) => ({
    display: "flex", alignItems: "center", gap: 12,
    width: narrow ? "auto" : "100%",
    padding: narrow ? "9px 12px" : "11px 12px",
    background: isActive ? "rgba(120, 170, 220, 0.32)" : "transparent",
    border: "none", borderRadius: 6, cursor: "pointer",
    fontFamily: FONT.FAMILY, fontSize: 13, fontWeight: 600,
    color: "#FFFFFF", textAlign: "left", whiteSpace: "nowrap",
    transition: "background .15s",
  });

  return (
    <nav aria-label="Catering" style={{
      background: SHELL.SIDEBAR_BG,
      width: narrow ? "auto" : 200, flexShrink: 0,
      padding: narrow ? "8px 10px" : "16px 8px",
      display: "flex", flexDirection: narrow ? "row" : "column",
      alignItems: narrow ? "center" : "stretch",
      gap: narrow ? 4 : 6, flexWrap: "wrap",
    }}>
      {NAV_ITEMS.map((item) => (
        <button key={item.id} onClick={() => onSelect(item.id)}
          aria-current={active === item.id ? "page" : undefined}
          style={itemStyle(active === item.id)}>
          <Icon name={item.icon} size={20} />
          {item.label}
        </button>
      ))}

      <div style={{
        marginTop: narrow ? 0 : "auto", marginLeft: narrow ? "auto" : 0,
        paddingTop: narrow ? 0 : 14,
        borderTop: narrow ? "none" : "1px solid rgba(255,255,255,0.22)",
        marginInline: narrow ? 0 : 6,
      }}>
        <button onClick={onSignOut} style={{ ...itemStyle(false), padding: narrow ? "9px 12px" : "10px 6px" }}>
          <Icon name="signOut" size={20} />
          Sign Out
        </button>
      </div>
    </nav>
  );
}

/** Greeting card with today's date and a Flatirons photo fading in from the right. */
function WelcomeBanner({ user }) {
  const name = user.displayName || user.email;
  const today = new Date().toLocaleDateString("en-US", {
    weekday: "long", month: "long", day: "numeric", year: "numeric",
  });

  return (
    <section style={{
      position: "relative", overflow: "hidden",
      background: "#FFFFFF",
      border: "1px solid #D6E3EE", borderRadius: 6,
      boxShadow: SHADOWS.SM,
      minHeight: 92, marginBottom: 18,
    }}>
      <div style={{
        position: "absolute", top: 0, right: 0, bottom: 0, width: "72%",
        WebkitMaskImage: "linear-gradient(90deg, transparent 0%, #000 38%)",
        maskImage: "linear-gradient(90deg, transparent 0%, #000 38%)",
      }}>
        <img src={bannerPhoto} alt="" style={{
          display: "block", width: "100%", height: "100%",
          objectFit: "cover", objectPosition: "center 45%",
        }} />
      </div>

      <div style={{ position: "relative", padding: "16px 22px 14px" }}>
        <div style={{
          fontSize: 10, fontWeight: 700, letterSpacing: "0.06em",
          textTransform: "uppercase", color: COLORS.TEXT_PRIMARY, marginBottom: 4,
        }}>
          {today}
        </div>
        <div style={{ fontSize: 24, fontWeight: 800, color: COLORS.TEXT_PRIMARY, lineHeight: 1.25 }}>
          Welcome back, <span style={{ color: COLORS.AQUA, fontStyle: "italic" }}>{name}.</span>
        </div>
        <div style={{ fontSize: 11, color: COLORS.AQUA, fontStyle: "italic", marginTop: 4 }}>
          &ldquo;Good food fuels great science.&rdquo;
        </div>
      </div>
    </section>
  );
}

/** True below the width where the sidebar stops fitting beside the content. */
function useNarrow(maxWidth = 760) {
  const query = `(max-width: ${maxWidth}px)`;
  const [narrow, setNarrow] = useState(() =>
    typeof window !== "undefined" && window.matchMedia(query).matches);
  useEffect(() => {
    const mq = window.matchMedia(query);
    const onChange = () => setNarrow(mq.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, [query]);
  return narrow;
}

function SandboxBanner() {
  return (
    <div style={{
      background: COLORS.ORANGE, color: COLORS.TEXT_PRIMARY,
      padding: "8px 24px", fontSize: 12, fontWeight: FONT.WEIGHT_BOLD,
      letterSpacing: "0.04em", textAlign: "center",
    }}>
      SANDBOX — connected to the local Firebase Emulator Suite. No production data is reachable.
    </div>
  );
}

/** Full-page message for a signed-in user who cannot use the module yet. */
function NoticeScreen({ title, body, onSignOut }) {
  return (
    <div style={{
      minHeight: "100vh", background: COLORS.BG_PAGE,
      display: "flex", alignItems: "center", justifyContent: "center",
      fontFamily: FONT.FAMILY, padding: 24,
    }}>
      <div style={{
        background: COLORS.BG_CARD, border: `1px solid ${COLORS.BORDER}`,
        borderRadius: RADIUS.LG, boxShadow: SHADOWS.SM,
        padding: "32px 36px", maxWidth: 460,
      }}>
        <div style={{
          fontSize: 18, fontWeight: 800, color: COLORS.TEXT_PRIMARY, marginBottom: 10,
        }}>
          {title}
        </div>
        <p style={{
          fontSize: 13, color: COLORS.TEXT_SECONDARY, lineHeight: 1.65, marginBottom: 22,
        }}>
          {body}
        </p>
        <button onClick={onSignOut} style={{
          background: "transparent", border: `1px solid ${COLORS.BORDER}`,
          borderRadius: RADIUS.MD, padding: "7px 16px", cursor: "pointer",
          fontFamily: FONT.FAMILY, fontWeight: 600, fontSize: 11,
          color: COLORS.TEXT_SECONDARY,
        }}>
          Sign out
        </button>
      </div>
    </div>
  );
}

function Splash({ label }) {
  return (
    <div style={{
      minHeight: "100vh", background: COLORS.BG_PAGE,
      display: "flex", alignItems: "center", justifyContent: "center",
      fontFamily: FONT.FAMILY,
    }}>
      <div style={{
        color: COLORS.TEXT_MUTED, fontSize: 12, fontWeight: 500,
        letterSpacing: "0.08em", textTransform: "uppercase",
      }}>
        {label}
      </div>
    </div>
  );
}
