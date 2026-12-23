export const PUBLIC_USERNAME_PATTERN = /^[a-z0-9_-]{2,100}$/;

export const decodeRouteSegment = (value: string) => {
  let decoded = value;

  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const nextValue = decodeURIComponent(decoded);
      if (nextValue === decoded) break;
      decoded = nextValue;
    } catch {
      break;
    }
  }

  return decoded;
};

export const normalizePublicUsername = (value: string) =>
  decodeRouteSegment(value).trim().toLowerCase();

export const hasFileExtension = (value: string) =>
  /\.[a-z0-9]{1,8}$/i.test(decodeRouteSegment(value).trim());

export const resolvePublicIdentifier = (value: string) => {
  const decoded = decodeRouteSegment(value).trim();
  if (!decoded || hasFileExtension(decoded)) {
    return "";
  }

  const lower = decoded.toLowerCase();
  if (PUBLIC_USERNAME_PATTERN.test(lower)) {
    return lower;
  }

  const slug = createBusinessSlug(decoded);
  return PUBLIC_USERNAME_PATTERN.test(slug) ? slug : "";
};

export const isValidPublicUsername = (value: string) =>
  Boolean(resolvePublicIdentifier(value));

export const createBusinessSlug = (businessName: string) =>
  businessName
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80)
    .replace(/-+$/g, "");

export const createServiceSlug = (title: string) =>
  title
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

export const buildPublicServiceUrl = (username: string, serviceTitle: string) => {
  const serviceSlug = createServiceSlug(serviceTitle);
  const profilePath = `/${encodeURIComponent(normalizePublicUsername(username))}`;

  return serviceSlug
    ? `${profilePath}?service=${encodeURIComponent(serviceSlug)}`
    : profilePath;
};
