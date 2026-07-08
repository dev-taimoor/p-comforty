import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { createApp } from '../../src/api/app';
import { createContainer } from '../../src/config/container';

function buildApp() {
  return createApp(createContainer());
}

const managerHeaders = { 'x-user-role': 'ComplianceManager', 'x-user-id': 'mgr-1' };
const viewerHeaders = { 'x-user-role': 'Viewer' };

/**
 * These tests exist to prove HTTP WIRING — auth header parsing, status code
 * mapping, route-level RBAC, request validation — not to re-derive business
 * rules already covered by domain/application tests. One full end-to-end
 * happy path is included because it's the one thing no lower-layer test
 * proves: that a request actually flows through every middleware and
 * service correctly assembled in api/app.ts.
 */
describe('Cases API', () => {
  it('GET /api/health requires no auth header and returns 200', async () => {
    const res = await request(buildApp()).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok' });
  });

  it('a request under /api/cases with no x-user-role header returns 400', async () => {
    const res = await request(buildApp()).get('/api/cases');
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('POST /api/cases as ComplianceManager creates a case', async () => {
    const res = await request(buildApp())
      .post('/api/cases')
      .set(managerHeaders)
      .send({ title: 'Loading bay slip', description: 'Wet floor', reportedBy: 'frontline@example.com' });

    expect(res.status).toBe(201);
    expect(res.body.status).toBe('Reported');
  });

  it('POST /api/cases as Viewer is forbidden', async () => {
    const res = await request(buildApp())
      .post('/api/cases')
      .set(viewerHeaders)
      .send({ title: 'x', description: 'y', reportedBy: 'z' });

    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('AUTHORIZATION_ERROR');
  });

  it('POST /api/cases with a missing title returns 400 with field-level details', async () => {
    const res = await request(buildApp())
      .post('/api/cases')
      .set(managerHeaders)
      .send({ description: 'y', reportedBy: 'z' });

    expect(res.status).toBe(400);
    expect(res.body.error.details).toBeDefined();
  });

  it('GET /api/cases/:id/audit for an unknown case returns 404', async () => {
    const res = await request(buildApp()).get('/api/cases/does-not-exist/audit').set(viewerHeaders);
    expect(res.status).toBe(404);
  });

  it('full happy path: create -> triage -> blocked close (422) -> close with review note (200)', async () => {
    const app = buildApp();

    const created = await request(app)
      .post('/api/cases')
      .set(managerHeaders)
      .send({ title: 'Loading bay slip', description: 'Wet floor, no sign', reportedBy: 'frontline@example.com' });
    const caseId = created.body.id;

    const triaged = await request(app)
      .post(`/api/cases/${caseId}/triage`)
      .set(managerHeaders)
      .send({
        hasInjury: true,
        hazardPresent: true,
        isRepeatIncident: false,
        requiresInvestigation: false,
        requiresCorrectiveAction: false,
      });
    expect(triaged.status).toBe(200);
    expect(triaged.body.riskLevel).toBe('Critical');

    const blockedClose = await request(app).post(`/api/cases/${caseId}/close`).set(managerHeaders).send({});
    expect(blockedClose.status).toBe(422);
    expect(blockedClose.body.error.details.blockers).toContain(
      'A review note is required for high or critical risk cases.',
    );

    const closed = await request(app)
      .post(`/api/cases/${caseId}/close`)
      .set(managerHeaders)
      .send({ reviewNote: 'Reviewed, hazard sign installed.' });
    expect(closed.status).toBe(200);
    expect(closed.body.status).toBe('Closed');

    const audit = await request(app).get(`/api/cases/${caseId}/audit`).set(viewerHeaders);
    expect(audit.body.map((e: { action: string }) => e.action)).toEqual([
      'CaseReported',
      'CaseTriaged',
      'ReviewNoteRecorded',
      'CaseClosed',
    ]);
  });
});
