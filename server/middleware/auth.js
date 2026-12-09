import { getCookieValue } from "../helper/cookieHandler.js";
import { tokenVerify } from "../helper/tokenVerify.js";
import { user } from "../model/user.js";

export const authMiddleware = (req, res, next) => {
  const cookieSting = req.headers.cookie;
  const cookieName = "access_token";

  const token = getCookieValue(cookieSting, cookieName);

  if (token) {
    tokenVerify(token)
      .then((userData) => {
        req.user = userData;
        req.auth = "auth";
        next();
      })
      .catch((err) => {
        next(err);
      });
  } else {
    const rawNfIp = req.headers["x-nf-client-connection-ip"];
    const ip =
      (Array.isArray(rawNfIp) ? rawNfIp[0] : rawNfIp) ||
      req.clientIp ||
      req.ip ||
      "unknown";

    user
      .findOne({ ip: ip })
      .then((userData) => {
        if (userData) {
          req.user = userData;
          req.auth = "noauth";
          return next();
        }

        const geoKey = process.env.GEO_API_KEY;
        const geoPromise =
          geoKey && ip !== "unknown"
            ? fetch(
                `https://api.ipgeolocation.io/ipgeo?apiKey=${geoKey}&ip=${encodeURIComponent(
                  ip
                )}&fields=geo`,
                { signal: AbortSignal.timeout(4000) }
              )
                .then((response) => (response.ok ? response.json() : {}))
                .catch(() => ({}))
            : Promise.resolve({});

        return geoPromise.then((data) => {
          const location = data?.city
            ? `${data.city}, ${data.state_prov}, ${data.country_name}`
            : ip;

          // Atomic upsert prevents duplicate guest documents when fresh browser tabs fire concurrent requests
          return user
            .findOneAndUpdate(
              { ip: ip },
              { $setOnInsert: { ip: ip, location: location } },
              { upsert: true, new: true }
            )
            .then((upsertedUser) => {
              if (!upsertedUser) {
                const error = new Error("User not found");
                error.statusCode = 403;
                throw error;
              }
              req.user = upsertedUser;
              req.auth = "noauth";
              return next();
            });
        });
      })
      .catch((err) => {
        if (!err.statusCode) {
          err.statusCode = 500;
        }
        next(err);
      });
  }
};
