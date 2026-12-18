import assert from 'node:assert/strict';
import test from 'node:test';
import { createUserProfileHandlers } from '../controllers/userController.js';

const response = () => {
  const state = { status: 200, body: null };
  return {
    state,
    status(code) { state.status = code; return this; },
    json(body) { state.body = body; return this; },
  };
};

test('profile controller rejects requests without an authenticated Clerk user', async () => {
  const { getProfiles } = createUserProfileHandlers({ users: {} });
  const res = response();
  await getProfiles({ auth: () => ({ userId: null }) }, res);
  assert.equal(res.state.status, 401);
  assert.equal(res.state.body.success, false);
});

test('profile writes use authenticated identity and preserve favorites and unrelated private metadata', async () => {
  const calls = { getUserId: '', updateUserId: '', metadata: null };
  const { createProfile } = createUserProfileHandlers({
    users: {
      getUser: async (userId) => {
        calls.getUserId = userId;
        return {
          fullName: 'ShowLatch User',
          privateMetadata: { favorites: ['historical-movie'], role: 'member', unrelated: { safe: true } },
        };
      },
      updateUserMetadata: async (userId, input) => {
        calls.updateUserId = userId;
        calls.metadata = input.privateMetadata;
      },
    },
  });

  const res = response();
  await createProfile({
    auth: () => ({ userId: 'authenticated-user' }),
    body: { name: 'An', avatarId: 'showlatch-blue' },
    params: { userId: 'attacker-controlled-user' },
  }, res);

  assert.equal(res.state.status, 201);
  assert.equal(calls.getUserId, 'authenticated-user');
  assert.equal(calls.updateUserId, 'authenticated-user');
  assert.deepEqual(calls.metadata.favorites, ['historical-movie']);
  assert.equal(calls.metadata.role, 'member');
  assert.deepEqual(calls.metadata.unrelated, { safe: true });
  assert.equal(calls.metadata.showLatchProfiles.length, 1);
  assert.deepEqual(Object.keys(res.state.body.profile).sort(), ['avatarId', 'id', 'isKids', 'name']);
});

test('existing Clerk profiles survive the rename and later edits take precedence', async () => {
  const prefix = 'nitro';
  const original = { id: 'p1', name: 'Sam', avatarId: `${prefix}-mint`, isKids: true };
  const metadata = { [`${prefix}cineProfiles`]: [original], role: 'owner' };
  let writes = 0;
  const { getProfiles, updateProfile } = createUserProfileHandlers({
    users: {
      getUser: async () => ({ privateMetadata: metadata }),
      updateUserMetadata: async (_, input) => {
        writes += 1;
        Object.assign(metadata, input.privateMetadata);
      },
    },
  });
  const req = { auth: () => ({ userId: 'u1' }), params: { profileId: 'p1' }, body: { name: 'Sammy' } };
  const before = response();
  await getProfiles(req, before);
  assert.deepEqual(before.state.body.profiles, [{ ...original, avatarId: 'showlatch-mint' }]);
  assert.equal(writes, 0);

  await updateProfile(req, response());
  const after = response();
  await getProfiles(req, after);
  assert.equal(writes, 1);
  assert.deepEqual(metadata.showLatchProfiles, [{ ...original, name: 'Sammy', avatarId: 'showlatch-mint' }]);
  assert.deepEqual(after.state.body.profiles, metadata.showLatchProfiles);
  assert.equal(metadata.role, 'owner');
});
