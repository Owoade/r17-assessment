const validator = require('@app-core/validator');
const { throwAppError } = require('@app-core/errors');
const CreatorCardMessages = require('@app/messages/creator-cards');
const CreatorCardRepo = require('@app/repository/creator-card');

const spec = `root {
  slug string
  creator_reference string<length:20>
}`;

const parsedSpec = validator.parse(spec);

async function deleteCreatorCard(serviceData) {
  let response;

  const data = validator.validate(serviceData, parsedSpec);

  // Find card by slug (non-deleted only)
  const card = await CreatorCardRepo.findOne({
    query: { slug: data.slug, deleted: null, creator_reference: data.creator_reference },
  });

  // No card with slug → 404, NF01
  if (!card) {
    throwAppError(CreatorCardMessages.NOT_FOUND, 'NF01');
  }

  // Soft-delete: set deleted timestamp
  const now = Date.now();
  await CreatorCardRepo.updateOne({
    query: { _id: card._id },
    updateValues: { $set: { deleted: now, updated: now } },
  });

  // Return deleted card in same format as creation (with access_code, with deleted timestamp)
  let { _id, __v, ...rest } = card;
  response = { id: _id, ...rest, deleted: now, updated: now };

  return response;
}

module.exports = deleteCreatorCard;
