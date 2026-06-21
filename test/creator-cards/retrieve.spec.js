process.env.USE_MOCK_MODEL = '1';

const { expect } = require('chai');
const createMockServer = require('@app-core/mock-server');
const { MockModelStubs } = require('@app/mock-models');

const server = createMockServer(['endpoints/creator-cards']);

describe('GET /creator-cards/:slug', () => {
  let findOneStub;

  afterEach(() => {
    if (findOneStub) findOneStub.revert();
  });

  // === SUCCESS CASES ===

  describe('Successful retrieval', () => {
    it('should return 200 for a public published card', async () => {
      findOneStub = MockModelStubs.CreatorCard.configureStubs({
        method: 'findOne',
        docConfig: {
          _id: '01ABCDEFGHIJKLMNOPQRSTUV',
          title: 'Ada Designs Things',
          slug: 'ada-designs-things',
          status: 'published',
          access_type: 'public',
          creator_reference: '12345678901234567890',
        },
      });

      const res = await server.get('/creator-cards/ada-designs-things');
      expect(res.statusCode).to.equal(200);
      expect(res.data.status).to.equal('success');
      expect(res.data.message).to.equal('Creator Card Retrieved Successfully.');
      expect(res.data.data).to.have.property('id');
      expect(res.data.data).to.not.have.property('_id');
    });

    it('should omit access_code from retrieval response', async () => {
      findOneStub = MockModelStubs.CreatorCard.configureStubs({
        method: 'findOne',
        docConfig: {
          _id: '01ABCDEFGHIJKLMNOPQRSTUV',
          title: 'Public Card',
          slug: 'public-card',
          status: 'published',
          access_type: 'public',
          access_code: 'SHOULD_NOT_APPEAR',
          creator_reference: '12345678901234567890',
        },
      });

      const res = await server.get('/creator-cards/public-card');
      expect(res.statusCode).to.equal(200);
      expect(res.data.data).to.not.have.property('access_code');
    });

    it('should return 200 for a private card with correct access_code', async () => {
      findOneStub = MockModelStubs.CreatorCard.configureStubs({
        method: 'findOne',
        docConfig: {
          _id: '01ABCDEFGHIJKLMNOPQRSTUV',
          title: 'Secret Card',
          slug: 'secret-card',
          status: 'published',
          access_type: 'private',
          access_code: 'A1B2C3',
          creator_reference: '12345678901234567890',
        },
      });

      const res = await server.get('/creator-cards/secret-card', {
        query: { access_code: 'A1B2C3' },
      });
      expect(res.statusCode).to.equal(200);
      expect(res.data.data).to.not.have.property('access_code');
    });
  });

  // === ERROR CASES ===

  describe('Error cases', () => {
    it('should return 404 NF01 when card does not exist', async () => {
      findOneStub = MockModelStubs.CreatorCard.configureStubs({
        method: 'findOne',
        mockNull: true,
      });

      const res = await server.get('/creator-cards/nonexistent-slug');
      expect(res.statusCode).to.equal(404);
      expect(res.data.code).to.equal('NF01');
    });

    it('should return 404 NF02 when card is draft', async () => {
      findOneStub = MockModelStubs.CreatorCard.configureStubs({
        method: 'findOne',
        docConfig: {
          _id: '01ABCDEFGHIJKLMNOPQRSTUV',
          title: 'Draft Card',
          slug: 'draft-card',
          status: 'draft',
          access_type: 'public',
          creator_reference: '12345678901234567890',
        },
      });

      const res = await server.get('/creator-cards/draft-card');
      expect(res.statusCode).to.equal(404);
      expect(res.data.code).to.equal('NF02');
    });

    it('should return 403 AC03 when private card accessed without access_code', async () => {
      findOneStub = MockModelStubs.CreatorCard.configureStubs({
        method: 'findOne',
        docConfig: {
          _id: '01ABCDEFGHIJKLMNOPQRSTUV',
          title: 'Private Card',
          slug: 'private-card',
          status: 'published',
          access_type: 'private',
          access_code: 'A1B2C3',
          creator_reference: '12345678901234567890',
        },
      });

      const res = await server.get('/creator-cards/private-card');
      expect(res.statusCode).to.equal(403);
      expect(res.data.code).to.equal('AC03');
    });

    it('should return 403 AC04 when private card accessed with wrong access_code', async () => {
      findOneStub = MockModelStubs.CreatorCard.configureStubs({
        method: 'findOne',
        docConfig: {
          _id: '01ABCDEFGHIJKLMNOPQRSTUV',
          title: 'Private Card',
          slug: 'private-card',
          status: 'published',
          access_type: 'private',
          access_code: 'A1B2C3',
          creator_reference: '12345678901234567890',
        },
      });

      const res = await server.get('/creator-cards/private-card', {
        query: { access_code: 'WRONG1' },
      });
      expect(res.statusCode).to.equal(403);
      expect(res.data.code).to.equal('AC04');
    });

    it('should return 404 NF01 for a deleted card', async () => {
      findOneStub = MockModelStubs.CreatorCard.configureStubs({
        method: 'findOne',
        mockNull: true,
      });

      const res = await server.get('/creator-cards/deleted-card');
      expect(res.statusCode).to.equal(404);
      expect(res.data.code).to.equal('NF01');
    });
  });
});
