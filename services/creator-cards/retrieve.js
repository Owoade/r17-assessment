const { throwAppError } = require('@app-core/errors');
const CreatorCardMessages = require('@app/messages/creator-cards');
const CreatorCardRepo = require('@app/repository/creator-card');

async function retrieveCreatorCard(serviceData, options = {}) {
  let response;

  const { slug, access_code: accessCode } = serviceData;

  // 1. Find card by slug (including non-deleted)
  const card = await CreatorCardRepo.findOne({
    query: { slug, deleted: null },
  });

  // Rule 1: No card with slug → 404, NF01
  if (!card) {
    throwAppError(CreatorCardMessages.NOT_FOUND, 'NF01');
  }

  // Rule 2: Card is draft → 404, NF02
  if (card.status === 'draft') {
    throwAppError(CreatorCardMessages.DRAFT_NOT_ACCESSIBLE, 'NF02');
  }

  // Rule 3: Private card, no access_code query param → 403, AC03
  if (card.access_type === 'private' && !accessCode) {
    throwAppError(CreatorCardMessages.ACCESS_CODE_MISSING, 'AC03');
  }

  // Rule 4: Private card, wrong access_code → 403, AC04
  if (card.access_type === 'private' && accessCode !== card.access_code) {
    throwAppError(CreatorCardMessages.INVALID_ACCESS_CODE, 'AC04');
  }

  // Rule 5: Return card data — omit access_code from response
  const { _id, __v, access_code, ...rest } = card;

  response = { id: _id, ...rest };

  return response;
}

module.exports = retrieveCreatorCard;