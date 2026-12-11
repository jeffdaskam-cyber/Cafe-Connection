import { useState, useEffect } from "react";
import { doc, onSnapshot } from "firebase/firestore";
import { db } from "../firebase.js";
import { useAuth } from "../contexts/AuthContext.jsx";
import { ALL_ROLES, REQUESTER_ROLE } from "../utils/permissions.js";
import { DESIGN_PREVIEW, PREVIEW_ROLE } from "../config/designPreview.js";

export function useRole() {
  const { user } = useAuth();
  const [role, setRole] = useState(DESIGN_PREVIEW ? PREVIEW_ROLE : null);
  const [roleLoading, setRoleLoading] = useState(!DESIGN_PREVIEW);

  useEffect(() => {
    if (DESIGN_PREVIEW) return undefined;
    if (!user) {
      setRole(null);
      setRoleLoading(false);
      return;
    }

    const ref = doc(db, "user_roles", user.uid);
    const unsub = onSnapshot(ref, (snap) => {
      if (snap.exists()) {
        const raw = snap.data().role;
        // ALL_ROLES, not ROLES: `requester` is a valid role that must survive
        // this check. Falling back to "user" for it would silently grant a
        // catering requester Cafe Connection staff access.
        setRole(ALL_ROLES.includes(raw) ? raw : "user");
      } else {
        setRole("user");
      }
      setRoleLoading(false);
    });

    return () => unsub();
  }, [user]);

  const isRequester      = role === REQUESTER_ROLE;
  const isAdministrator  = role === "administrator";
  const isSeniorLeader   = role === "senior_leader" || role === "administrator";
  const isManager        = role === "manager" || role === "administrator";
  // A requester is not a Cafe Connection user.
  const isUser           = role !== null && !isRequester;

  return {
    role, roleLoading, isRequester,
    isAdministrator, isSeniorLeader, isManager, isUser,
  };
}
