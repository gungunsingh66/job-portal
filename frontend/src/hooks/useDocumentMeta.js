import { useEffect } from "react";

export const SITE_URL = "https://job-portal-self-beta.vercel.app";
export const SITE_NAME = "Job Portal";
export const DEFAULT_TITLE = "Job Portal — Find Jobs & Hire Talent";
export const DEFAULT_DESCRIPTION =
  "Browse job openings by role, location, and experience level, or post openings and review applicants on Job Portal.";

const EMPLOYMENT_TYPE_MAP = {
  "Full-time": "FULL_TIME",
  "Part-time": "PART_TIME",
  Internship: "INTERN",
  Contract: "CONTRACTOR",
};

const upsertMeta = (attributeName, attributeValue, content) => {
  const selector = `meta[${attributeName}="${attributeValue}"]`;
  const existing = document.head.querySelector(selector);

  if (!content) {
    existing?.remove();
    return;
  }

  const tag = existing || document.createElement("meta");
  tag.setAttribute(attributeName, attributeValue);
  tag.setAttribute("content", content);

  if (!existing) {
    document.head.appendChild(tag);
  }
};

const upsertCanonical = (href) => {
  const existing = document.head.querySelector('link[rel="canonical"]');

  if (!href) {
    existing?.remove();
    return;
  }

  const link = existing || document.createElement("link");
  link.setAttribute("rel", "canonical");
  link.setAttribute("href", href);

  if (!existing) {
    document.head.appendChild(link);
  }
};

const removeJsonLdScript = () => {
  document.head.querySelector('script[data-seo-jsonld="true"]')?.remove();
};

/**
 * Build schema.org JobPosting JSON-LD strictly from verified job fields without inventing missing data.
 */
export const buildJobPostingJsonLd = (job, fallbackId) => {
  if (
    !job ||
    !job.title ||
    !job.description ||
    !job.company ||
    job.isClosed === true ||
    job.expired === true ||
    String(job.status || "").toLowerCase() === "closed"
  ) {
    return null;
  }

  const jobId = job._id || fallbackId;
  const schema = {
    "@context": "https://schema.org",
    "@type": "JobPosting",
    title: job.title,
    description: job.description,
    hiringOrganization: {
      "@type": "Organization",
      name: job.company,
    },
  };

  if (jobId) {
    schema.url = `${SITE_URL}/jobs/${jobId}`;
  }

  if (job.createdAt) {
    const parsedDate = new Date(job.createdAt);
    if (!Number.isNaN(parsedDate.getTime())) {
      schema.datePosted = parsedDate.toISOString();
    }
  }

  if (job.jobType && EMPLOYMENT_TYPE_MAP[job.jobType]) {
    schema.employmentType = EMPLOYMENT_TYPE_MAP[job.jobType];
  }

  if (job.location) {
    schema.jobLocation = {
      "@type": "Place",
      address: {
        "@type": "PostalAddress",
        addressLocality: job.location,
      },
    };
  }

  if (Array.isArray(job.requirements) && job.requirements.length > 0) {
    const skills = job.requirements
      .map((item) => String(item).trim())
      .filter(Boolean);
    if (skills.length > 0) {
      schema.skills = skills.join(", ");
    }
  }

  return schema;
};

/**
 * Synchronize per-route document title, meta description, robots, canonical URL, OG/Twitter tags, and JSON-LD.
 */
export function useDocumentMeta({
  title = DEFAULT_TITLE,
  description = DEFAULT_DESCRIPTION,
  robots = "noindex, nofollow",
  canonicalPath = null,
  ogType = "website",
  jsonLd = null,
}) {
  const serializedJsonLd = jsonLd ? JSON.stringify(jsonLd) : null;

  useEffect(() => {
    const canonicalUrl = canonicalPath ? `${SITE_URL}${canonicalPath}` : null;

    document.title = title;
    upsertMeta("name", "description", description);
    upsertMeta("name", "robots", robots);
    upsertMeta("property", "og:site_name", SITE_NAME);
    upsertMeta("property", "og:type", ogType);
    upsertMeta("property", "og:title", title);
    upsertMeta("property", "og:description", description);
    upsertMeta("property", "og:url", canonicalUrl);
    upsertMeta("name", "twitter:card", "summary");
    upsertMeta("name", "twitter:title", title);
    upsertMeta("name", "twitter:description", description);
    upsertCanonical(canonicalUrl);

    if (serializedJsonLd) {
      const existingScript = document.head.querySelector(
        'script[data-seo-jsonld="true"]',
      );
      const script = existingScript || document.createElement("script");
      script.setAttribute("type", "application/ld+json");
      script.setAttribute("data-seo-jsonld", "true");
      script.textContent = serializedJsonLd;
      if (!existingScript) {
        document.head.appendChild(script);
      }
    } else {
      removeJsonLdScript();
    }

    return () => {
      removeJsonLdScript();
      upsertCanonical(null);
      upsertMeta("property", "og:url", null);
    };
  }, [title, description, robots, canonicalPath, ogType, serializedJsonLd]);
}
