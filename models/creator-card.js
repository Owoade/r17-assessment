const { ModelSchema, SchemaTypes, DatabaseModel } = require('@app-core/mongoose');

const modelName = 'creator-cards';

/**
 * @typedef {Object} CreatorCardSchema
 * @property {String} _id
 * @property {String} title
 * @property {String} description
 * @property {String} slug
 * @property {String} creator_reference
 * @property {Array} links
 * @property {Object} service_rates
 * @property {String} status
 * @property {String} access_type
 * @property {String} access_code
 * @property {Number} created
 * @property {Number} updated
 * @property {Number|null} deleted
 */

const schemaConfig = {
  _id: { type: SchemaTypes.ULID, required: true },
  title: { type: SchemaTypes.String, required: true, minlength: 3, maxlength: 100 },
  description: { type: SchemaTypes.String, maxlength: 500 },
  slug: {
    type: SchemaTypes.String,
    required: true,
    unique: true,
    index: true,
    minlength: 5,
    maxlength: 50,
  },
  creator_reference: { type: SchemaTypes.String, required: true, minlength: 20, maxlength: 20 },
  links: { type: SchemaTypes.Array, default: [] },
  service_rates: { type: SchemaTypes.Mixed },
  status: { type: SchemaTypes.String, required: true, enum: ['draft', 'published'] },
  access_type: {
    type: SchemaTypes.String,
    required: true,
    default: 'public',
    enum: ['public', 'private'],
  },
  access_code: { type: SchemaTypes.String, minlength: 6, maxlength: 6 },
  created: { type: SchemaTypes.Number, required: true },
  updated: { type: SchemaTypes.Number, required: true },
  deleted: { type: SchemaTypes.Number, default: null },
};

const modelSchema = new ModelSchema(schemaConfig, { collection: modelName });

/** @type {CreatorCardSchema} */
module.exports = DatabaseModel.model(modelName, modelSchema);
