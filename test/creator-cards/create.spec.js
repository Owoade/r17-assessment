process.env.USE_MOCK_MODEL = '1';

const { expect } = require('chai');
const createMockServer = require('@app-core/mock-server');
const { MockModelStubs } = require('@app/mock-models');

const server = createMockServer(['endpoints/creator-cards']);

function validPayload(overrides = {}) {
  return {
    title: 'Ada Designs Things',
    creator_reference: '12345678901234567890',
    status: 'published',
    ...overrides,
  };
}

describe('POST /creator-cards', () => {
  let findOneStub;

  beforeEach(() => {
    // Default: findOne returns null (no existing card with slug)
    findOneStub = MockModelStubs.CreatorCard.configureStubs({
      method: 'findOne',
      mockNull: true,
    });
  });

  afterEach(() => {
    if (findOneStub) findOneStub.revert();
  });

  // === SUCCESS CASES ===

  describe('Valid creation', () => {
    it('should create a card with all fields and return 200', async () => {
      const payload = validPayload({
        description: 'A creative portfolio',
        links: [{ title: 'Portfolio', url: 'https://adadesigns.com' }],
        service_rates: {
          currency: 'NGN',
          rates: [{ name: 'Logo Design', description: 'Pro logo', amount: 50000 }],
        },
      });

      const res = await server.post('/creator-cards', { body: payload });
      expect(res.statusCode).to.equal(200);
      expect(res.data.status).to.equal('success');
      expect(res.data.message).to.equal('Creator Card Created Successfully.');
      expect(res.data.data).to.have.property('id');
      expect(res.data.data).to.not.have.property('_id');
    });

    it('should default access_type to public when omitted', async () => {
      const payload = validPayload();
      const res = await server.post('/creator-cards', { body: payload });
      expect(res.statusCode).to.equal(200);
      expect(res.data.data.access_type).to.equal('public');
    });

    it('should auto-generate slug from title', async () => {
      const payload = validPayload({ title: 'Ada Designs Things' });
      const res = await server.post('/creator-cards', { body: payload });
      expect(res.statusCode).to.equal(200);
      expect(res.data.data.slug).to.include('ada-designs-things');
    });

    it('should create a private card with access_code and return it in response', async () => {
      const payload = validPayload({
        access_type: 'private',
        access_code: 'A1B2C3',
      });
      const res = await server.post('/creator-cards', { body: payload });
      expect(res.statusCode).to.equal(200);
      expect(res.data.data.access_code).to.equal('A1B2C3');
      expect(res.data.data.access_type).to.equal('private');
    });

    it('should accept a valid client-provided slug', async () => {
      const payload = validPayload({ slug: 'my-custom-slug' });
      const res = await server.post('/creator-cards', { body: payload });
      expect(res.statusCode).to.equal(200);
      expect(res.data.data.slug).to.equal('my-custom-slug');
    });
  });

  // === BUSINESS RULE ERRORS ===

  describe('Business rule errors', () => {
    it('should return SL02 when slug is already taken', async () => {
      findOneStub.revert();
      // findOne returns a card (slug exists)
      findOneStub = MockModelStubs.CreatorCard.configureStubs({
        method: 'findOne',
        docConfig: { slug: 'taken-slug' },
      });

      const payload = validPayload({ slug: 'taken-slug' });
      const res = await server.post('/creator-cards', { body: payload });
      expect(res.statusCode).to.equal(400);
      expect(res.data.code).to.equal('SL02');
    });

    it('should return AC01 when access_type is private but access_code is missing', async () => {
      const payload = validPayload({ access_type: 'private' });
      const res = await server.post('/creator-cards', { body: payload });
      expect(res.statusCode).to.equal(400);
      expect(res.data.code).to.equal('AC01');
    });

    it('should return AC05 when access_type is public but access_code is set', async () => {
      const payload = validPayload({ access_type: 'public', access_code: 'A1B2C3' });
      const res = await server.post('/creator-cards', { body: payload });
      expect(res.statusCode).to.equal(400);
      expect(res.data.code).to.equal('AC05');
    });
  });

  // === FIELD VALIDATION ERRORS ===

  describe('Field validation errors', () => {
    it('should reject missing title', async () => {
      const payload = validPayload();
      delete payload.title;
      const res = await server.post('/creator-cards', { body: payload });
      expect(res.statusCode).to.equal(400);
    });

    it('should reject title shorter than 3 chars', async () => {
      const payload = validPayload({ title: 'Ab' });
      const res = await server.post('/creator-cards', { body: payload });
      expect(res.statusCode).to.equal(400);
    });

    it('should reject title longer than 100 chars', async () => {
      const payload = validPayload({ title: 'A'.repeat(101) });
      const res = await server.post('/creator-cards', { body: payload });
      expect(res.statusCode).to.equal(400);
    });

    it('should reject description longer than 500 chars', async () => {
      const payload = validPayload({ description: 'A'.repeat(501) });
      const res = await server.post('/creator-cards', { body: payload });
      expect(res.statusCode).to.equal(400);
    });

    it('should reject slug shorter than 5 chars', async () => {
      const payload = validPayload({ slug: 'abcd' });
      const res = await server.post('/creator-cards', { body: payload });
      expect(res.statusCode).to.equal(400);
    });

    it('should reject slug longer than 50 chars', async () => {
      const payload = validPayload({ slug: 'a'.repeat(51) });
      const res = await server.post('/creator-cards', { body: payload });
      expect(res.statusCode).to.equal(400);
    });

    it('should reject missing creator_reference', async () => {
      const payload = validPayload();
      delete payload.creator_reference;
      const res = await server.post('/creator-cards', { body: payload });
      expect(res.statusCode).to.equal(400);
    });

    it('should reject creator_reference not exactly 20 chars', async () => {
      const payload = validPayload({ creator_reference: '12345' });
      const res = await server.post('/creator-cards', { body: payload });
      expect(res.statusCode).to.equal(400);
    });

    it('should reject invalid status value', async () => {
      const payload = validPayload({ status: 'archived' });
      const res = await server.post('/creator-cards', { body: payload });
      expect(res.statusCode).to.equal(400);
    });

    it('should reject missing status', async () => {
      const payload = validPayload();
      delete payload.status;
      const res = await server.post('/creator-cards', { body: payload });
      expect(res.statusCode).to.equal(400);
    });

    it('should reject invalid access_type value', async () => {
      const payload = validPayload({ access_type: 'restricted' });
      const res = await server.post('/creator-cards', { body: payload });
      expect(res.statusCode).to.equal(400);
    });

    it('should reject access_code not exactly 6 chars', async () => {
      const payload = validPayload({ access_type: 'private', access_code: 'ABC' });
      const res = await server.post('/creator-cards', { body: payload });
      expect(res.statusCode).to.equal(400);
    });

    it('should reject link url not starting with http:// or https://', async () => {
      const payload = validPayload({
        links: [{ title: 'Bad Link', url: 'ftp://example.com' }],
      });
      const res = await server.post('/creator-cards', { body: payload });
      expect(res.statusCode).to.equal(400);
    });

    it('should reject link url longer than 200 chars', async () => {
      const payload = validPayload({
        links: [{ title: 'Long URL', url: `https://${'a'.repeat(200)}` }],
      });
      const res = await server.post('/creator-cards', { body: payload });
      expect(res.statusCode).to.equal(400);
    });

    it('should reject link with empty title', async () => {
      const payload = validPayload({
        links: [{ title: '', url: 'https://example.com' }],
      });
      const res = await server.post('/creator-cards', { body: payload });
      expect(res.statusCode).to.equal(400);
    });

    it('should reject invalid service_rates currency', async () => {
      const payload = validPayload({
        service_rates: {
          currency: 'EUR',
          rates: [{ name: 'Logo', amount: 100 }],
        },
      });
      const res = await server.post('/creator-cards', { body: payload });
      expect(res.statusCode).to.equal(400);
    });

    it('should reject service_rates rate name shorter than 3 chars', async () => {
      const payload = validPayload({
        service_rates: {
          currency: 'USD',
          rates: [{ name: 'AB', amount: 100 }],
        },
      });
      const res = await server.post('/creator-cards', { body: payload });
      expect(res.statusCode).to.equal(400);
    });

    it('should reject service_rates rate amount less than 1', async () => {
      const payload = validPayload({
        service_rates: {
          currency: 'USD',
          rates: [{ name: 'Logo Design', amount: 0 }],
        },
      });
      const res = await server.post('/creator-cards', { body: payload });
      expect(res.statusCode).to.equal(400);
    });

    it('should reject service_rates rate description longer than 250 chars', async () => {
      const payload = validPayload({
        service_rates: {
          currency: 'USD',
          rates: [{ name: 'Logo Design', description: 'A'.repeat(251), amount: 100 }],
        },
      });
      const res = await server.post('/creator-cards', { body: payload });
      expect(res.statusCode).to.equal(400);
    });
  });
});
