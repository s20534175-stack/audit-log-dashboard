const mongoose = require('mongoose');

/**
 * AuditLog schema
 *
 * Field choices mirror the sample record in the assignment PDF exactly
 * (actor, role, action, resource, resourceType, ipAddress, region,
 * severity, status, timestamp) so uploaded JSON needs zero transformation.
 *
 * Indexing strategy (documented further in README "Technical Decisions"):
 *  - Compound index on the fields most commonly filtered together
 *    (severity + status + region) to keep filtered dashboard queries fast.
 *  - Single-field indexes on actor, action, resourceType and timestamp
 *    since each is independently filterable/sortable per the spec.
 *  - A text index on actor/action/resource/ipAddress powers the free-text
 *    search box without needing a separate search service.
 */
const AuditLogSchema = new mongoose.Schema(
  {
    actor: { type: String, required: true, trim: true, index: true },
    role: { type: String, required: true, trim: true },
    action: { type: String, required: true, trim: true, index: true },
    resource: { type: String, required: true, trim: true },
    resourceType: { type: String, required: true, trim: true, index: true },
    ipAddress: { type: String, required: true, trim: true },
    region: { type: String, required: true, trim: true },
    severity: {
      type: String,
      required: true,
      enum: ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'],
      index: true,
    },
    status: {
      type: String,
      required: true,
      enum: ['Unresolved', 'Investigating', 'Resolved'],
      index: true,
    },
    timestamp: { type: Date, required: true, index: true },
  },
  {
    timestamps: { createdAt: 'ingestedAt', updatedAt: false },
    versionKey: false,
  }
);

// Compound index for the most common combined filter (dashboard "hot path")
AuditLogSchema.index({ severity: 1, status: 1, region: 1 });

// Text index for the search bar (actor, action, resource, ipAddress)
AuditLogSchema.index(
  { actor: 'text', action: 'text', resource: 'text', ipAddress: 'text' },
  { name: 'AuditLogTextIndex', weights: { actor: 3, action: 2, resource: 2, ipAddress: 1 } }
);

module.exports = mongoose.model('AuditLog', AuditLogSchema);
