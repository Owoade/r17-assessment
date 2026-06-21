process.env.USE_MOCK_MODEL = '1';

const { expect } = require('chai');
const createMockServer = require('@app-core/mock-server');
const { MockModelStubs } = require('@app/mock-models');

const server = createMockServer(['endpoints/creator-cards']);

describe('DELETE /creator-cards/:slug', () => {
  let findOneStub;

  afterEach(() => {
    if (findOneStub) findOneStub.revert();
  });

  // === SUCCESS CASES ===

  describe('Successful deletion', () => {
    it('should return 200 and deleted card with deleted timestamp', async () => {
      findOneStub = MockModelStubs.CreatorCard.configureStubs({
        method: 'findOne',
        docConfig: {
          _id: '01ABCDEFGHIJKLMNOPQRSTUV',
          title: 'Card To Delete',
          slug: 'card-to-delete',
          status: 'published',
          access_type: 'public',
          creator_reference: '12345678901234567890',
          deleted: null,
        },
      });

      const res = await server.delete('/creator-cards/card-to-delete', {
        body: { creator_reference: '12345678901234567890' },
      });

      expect(res.statusCode).to.equal(200);
      expect(res.data.status).to.equal('success');
      expect(res.data.message).to.equal('Creator Card Deleted Successfully.');
      expect(res.data.data).to.have.property('id');
      expect(res.data.data).to.not.have.property('_id');
      expect(res.data.data.deleted).to.be.a('number');
      expect(res.data.data.deleted).to.not.equal(null);
    });

    it('should return deleted card in same format as creation (with access_code)', async () => {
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
          deleted: null,
        },
      });

      const res = await server.delete('/creator-cards/private-card', {
        body: { creator_reference: '12345678901234567890' },
      });

      expect(res.statusCode).to.equal(200);
      expect(res.data.data.access_code).to.equal('A1B2C3');
      expect(res.data.data.deleted).to.be.a('number');
    });
  });

  // === ERROR CASES ===

  describe('Error cases', () => {
    it('should return 404 NF01 when card does not exist', async () => {
      findOneStub = MockModelStubs.CreatorCard.configureStubs({
        method: 'findOne',
        mockNull: true,
      });

      const res = await server.delete('/creator-cards/nonexistent-slug', {
        body: { creator_reference: '12345678901234567890' },
      });

      expect(res.statusCode).to.equal(404);
      expect(res.data.code).to.equal('NF01');
    });

    it('should return 400 when creator_reference is missing', async () => {
      findOneStub = MockModelStubs.CreatorCard.configureStubs({
        method: 'findOne',
        mockNull: true,
      });

      const res = await server.delete('/creator-cards/some-slug', {
        body: {},
      });

      expect(res.statusCode).to.equal(400);
    });

    it('should return 400 when creator_reference is not exactly 20 chars', async () => {
      findOneStub = MockModelStubs.CreatorCard.configureStubs({
        method: 'findOne',
        mockNull: true,
      });

      const res = await server.delete('/creator-cards/some-slug', {
        body: { creator_reference: '12345' },
      });

      expect(res.statusCode).to.equal(400);
    });
  });
});
