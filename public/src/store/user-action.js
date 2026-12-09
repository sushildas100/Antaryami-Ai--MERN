import { userAction } from "./user";
import { fetchBackend, hasBackendEndpoint } from "../utils/backendFetch";

const formatLocationParts = (parts) =>
  parts
    .map((p) => (typeof p === "string" ? p.trim() : ""))
    .filter(Boolean)
    .filter((item, idx, arr) => arr.indexOf(item) === idx)
    .join(", ");

const persistLocation = (dispatch, label) => {
  if (!label) return;
  dispatch(userAction.setLocation({ location: label }));
  try {
    localStorage.setItem("location", label);
  } catch {}
};

const fetchIpLocation = async () => {
  const providers = [
    async () => {
      const res = await fetch("https://ipwho.is/");
      if (!res.ok) return "";
      const data = await res.json();
      if (data && data.success !== false) {
        return formatLocationParts([data.city, data.region, data.country]);
      }
      return "";
    },
    async () => {
      const res = await fetch("https://ipapi.co/json/");
      if (!res.ok) return "";
      const data = await res.json();
      return formatLocationParts([
        data?.city,
        data?.region,
        data?.country_name,
      ]);
    },
  ];

  for (const probe of providers) {
    try {
      const label = await probe();
      if (label) return label;
    } catch {}
  }
  return "";
};

const reverseGeocodeCoords = async (latitude, longitude) => {
  if (hasBackendEndpoint()) {
    try {
      const res = await fetchBackend("/gemini/api/updatelocation", {
        method: "PUT",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          location: { lat: latitude, long: longitude },
        }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data?.location) return data.location;
      }
    } catch {}
  }

  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${latitude}&lon=${longitude}`
    );
    if (res.ok) {
      const data = await res.json();
      const addr = data?.address || {};
      const city = addr.city || addr.town || addr.village || addr.county;
      const label = formatLocationParts([city, addr.state, addr.country]);
      if (label) return label;
    }
  } catch {}

  return "";
};

export const userUpdateLocation = () => {
  return async (dispatch) => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        async (position) => {
          const { latitude, longitude } = position.coords;
          const resolved =
            (await reverseGeocodeCoords(latitude, longitude)) ||
            (await fetchIpLocation());
          if (resolved) persistLocation(dispatch, resolved);
        },
        async () => {
          const fallback = await fetchIpLocation();
          if (fallback) persistLocation(dispatch, fallback);
        }
      );
    } else {
      const fallback = await fetchIpLocation();
      if (fallback) persistLocation(dispatch, fallback);
    }
  };
};

export const autoDetectLocation = (force = false) => {
  return async (dispatch) => {
    const cached = localStorage.getItem("location") || "";
    if (cached && !force) {
      dispatch(userAction.setLocation({ location: cached }));
      return;
    }

    let canUseGrantedGeo = false;
    try {
      if (navigator.permissions?.query) {
        const status = await navigator.permissions.query({
          name: "geolocation",
        });
        canUseGrantedGeo = status.state === "granted";
      }
    } catch {}

    if (canUseGrantedGeo && navigator.geolocation) {
      dispatch(userUpdateLocation());
      return;
    }

    const ipLabel = await fetchIpLocation();
    if (ipLabel) {
      persistLocation(dispatch, ipLabel);
    }
  };
};
