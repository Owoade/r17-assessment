const validator = require('@app-core/validator');
const { throwAppError, ERROR_CODE } = require('@app-core/errors');
const { randomBytes } = require('@app-core/randomness');
const CreatorCardMessages = require('@app/messages/creator-cards');
const CreatorCardRepo = require('@app/repository/creator-card');

const spec = `root {
  title string<trim|minLength:3|maxLength:100>
  description? string<maxLength:500>
  slug? string<trim|lengthBetween:5,50>
  creator_reference string<length:20>
  links[]? {
    title string<trim|minLength:1|maxLength:100>
    url string<maxLength:200>
  }
  service_rates? {
    currency string<uppercase>(NGN|USD|GBP|GHS)
    rates[] {
      name string<trim|minLength:3|maxLength:100>
      description? string<maxLength:250>
      amount number<min:1>
    }
  }
  status string(draft|published)
  access_type? string(public|private)
  access_code? string<length:6>
}`;

const parsedSpec = validator.parse(spec);

/**
 * Generate a slug from a title string
 * @param {string} title
 * @returns {string}
 */
function generateSlugFromTitle(title) {
  let slug = title.toLowerCase().trim();

  // Replace whitespace with hyphens
  slug = slug.split(' ').filter(Boolean).join('-');

  // Remove invalid chars (only allow a-z, 0-9, _, -)
  let cleaned = '';
  for (let i = 0; i < slug.length; i++) {
    const ch = slug[i];
    if ((ch >= 'a' && ch <= 'z') || (ch >= '0' && ch <= '9') || ch === '_' || ch === '-') {
      cleaned += ch;
    }
  }

  return cleaned;
}

/**
 * Validate slug contains only allowed chars: [a-zA-Z0-9_-]
 * @param {string} slug
 * @returns {boolean}
 */
function isValidSlugChars(slug) {
  for (let i = 0; i < slug.length; i++) {
    const ch = slug[i];
    if (
      !(ch >= 'a' && ch <= 'z') &&
      !(ch >= 'A' && ch <= 'Z') &&
      !(ch >= '0' && ch <= '9') &&
      ch !== '_' &&
      ch !== '-'
    ) {
      return false;
    }
  }
  return true;
}

/**
 * Validate link URLs start with http:// or https://
 * @param {Array} links
 */
function validateLinks(links) {
  if (!links || !links.length) return;
  for (let i = 0; i < links.length; i++) {
    const link = links[i];
    if (!link.url.startsWith('http://') && !link.url.startsWith('https://')) {
      throwAppError(`links[${i}].url must start with http:// or https://`, ERROR_CODE.INVLDDATA);
    }
  }
}

async function createCreatorCard(serviceData) {
  let response;

  const data = validator.validate(serviceData, parsedSpec);

  // Default access_type to public
  if (!data.access_type) {
    data.access_type = 'public';
  }

  // Validate access_code rules
  if (data.access_type === 'private' && !data.access_code) {
    throwAppError(CreatorCardMessages.ACCESS_CODE_REQUIRED, 'AC01');
  }

  if (data.access_type === 'public' && data.access_code) {
    throwAppError(CreatorCardMessages.ACCESS_CODE_NOT_ALLOWED, 'AC05');
  }

  // Validate slug characters if provided
  if (data.slug && !isValidSlugChars(data.slug)) {
    throwAppError(
      'Slug can only contain letters, numbers, hyphens, and underscores',
      ERROR_CODE.INVLDDATA
    );
  }

  // Validate link URLs
  validateLinks(data.links);

  // Handle slug
  let slug;
  if (data.slug) {
    // Client-provided slug — check uniqueness, do NOT auto-modify
    const existing = await CreatorCardRepo.findOne({ query: { slug: data.slug, deleted: null } });
    if (existing) {
      throwAppError(CreatorCardMessages.SLUG_TAKEN, 'SL02');
    }
    slug = data.slug;
  } else {
    // Auto-generate slug from title
    slug = generateSlugFromTitle(data.title);

    // If <5 chars or taken, append random suffix
    if (slug.length < 5) {
      slug = `${slug}-${randomBytes(6)}`;
    }

    const existing = await CreatorCardRepo.findOne({ query: { slug, deleted: null } });
    if (existing) {
      slug = `${slug}-${randomBytes(6)}`;
    }
  }

  const cardData = {
    title: data.title,
    description: data.description || undefined,
    slug,
    creator_reference: data.creator_reference,
    links: data.links || [],
    service_rates: data.service_rates || undefined,
    status: data.status,
    access_type: data.access_type,
    access_code: data.access_code || undefined,
    deleted: null,
  };

  const created = await CreatorCardRepo.create(cardData);

  // Map _id to id
  let { _id, __v, ...rest } = created;
  response = { id: _id, ...rest };

  return response;
}

module.exports = createCreatorCard;
