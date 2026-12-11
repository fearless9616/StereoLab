import test from 'node:test';
import assert from 'node:assert/strict';
import { parseApiJsonResponse } from './api';

test('parseApiJsonResponse parses valid JSON on HTTP 200', () => {
  const result = parseApiJsonResponse<{ iupacName: string }>(
    200,
    true,
    '{"iupacName":"Ethanol"}',
    'Structure scan',
  );
  assert.equal(result.iupacName, 'Ethanol');
});

test('parseApiJsonResponse reports actionable message on empty 404/405 static host response', () => {
  assert.throws(
    () => parseApiJsonResponse(405, false, '', 'Structure scan'),
    /requires the StereoLab 3D backend server/i,
  );
});

test('parseApiJsonResponse reports actionable message on empty 504 gateway timeout', () => {
  assert.throws(
    () => parseApiJsonResponse(504, false, '', 'Structure scan'),
    /timed out or is temporarily busy/i,
  );
});

test('parseApiJsonResponse catches HTML SPA fallback instead of throwing raw JSON error', () => {
  assert.throws(
    () =>
      parseApiJsonResponse(
        200,
        true,
        '<!doctype html><html><body>StereoLab</body></html>',
        'Structure scan',
      ),
    /reached a static page instead of the backend API/i,
  );
});

test('parseApiJsonResponse surfaces server JSON error message on 503', () => {
  assert.throws(
    () =>
      parseApiJsonResponse(
        503,
        false,
        '{"error":"AI vision service is experiencing a brief demand spike."}',
        'Structure scan',
      ),
    /brief demand spike/i,
  );
});
