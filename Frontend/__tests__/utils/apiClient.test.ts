import MockAdapter from 'axios-mock-adapter';
import { ApiError, apiClient, configureApiClient } from '../../src/utils/apiClient';

describe('apiClient', () => {
  let mock: MockAdapter;
  let token: string | null;
  let refreshAccessToken: jest.Mock;
  let onSessionExpired: jest.Mock;

  beforeEach(() => {
    mock = new MockAdapter(apiClient);
    token = 'old-token';
    refreshAccessToken = jest.fn(async () => {
      token = 'new-token';
      return 'new-token';
    });
    onSessionExpired = jest.fn();
    configureApiClient({ getAccessToken: () => token, refreshAccessToken, onSessionExpired });
  });
  afterEach(() => mock.restore());

  it('sends the bearer token on protected calls but not on login', async () => {
    mock.onGet('/businesses').reply(200, { items: [] });
    mock.onPost('/auth/login').reply(200, {});
    await apiClient.get('/businesses');
    await apiClient.post('/auth/login', {});
    expect(mock.history.get[0].headers?.Authorization).toBe('Bearer old-token');
    expect(mock.history.post[0].headers?.Authorization).toBeUndefined();
  });

  it('refreshes once after a 401 and retries the request with the new token', async () => {
    mock.onGet('/businesses').replyOnce(401).onGet('/businesses').reply(200, { items: ['ok'] });
    const response = await apiClient.get('/businesses');
    expect(response.data.items).toEqual(['ok']);
    expect(refreshAccessToken).toHaveBeenCalledTimes(1);
    expect(mock.history.get[1].headers?.Authorization).toBe('Bearer new-token');
  });

  it('shares ONE refresh between parallel 401s (the server revokes sessions if a rotated token is reused)', async () => {
    let release: (v: string) => void = () => undefined;
    refreshAccessToken.mockImplementation(() => new Promise<string>(resolve => { release = resolve; }));
    mock.onGet(/\/(a|b|c)$/).reply(config => (config.headers?.Authorization === 'Bearer fresh' ? [200, { ok: true }] : [401]));

    const calls = Promise.all([apiClient.get('/a'), apiClient.get('/b'), apiClient.get('/c')]);
    await new Promise<void>(r => setTimeout(() => r(), 20));
    token = 'fresh'; // the store updates the access token when the refresh completes
    release('fresh');
    const results = await calls;

    expect(results.map(r => r.status)).toEqual([200, 200, 200]);
    expect(refreshAccessToken).toHaveBeenCalledTimes(1);
  });

  it('ends the session when the refresh token is rejected', async () => {
    refreshAccessToken.mockRejectedValue({ message: 'rejected', status: 401 });
    mock.onGet('/businesses').reply(401);
    await expect(apiClient.get('/businesses')).rejects.toMatchObject({ status: 401 });
    expect(onSessionExpired).toHaveBeenCalledTimes(1);
  });

  it('does NOT sign the user out when the refresh fails because the network is down', async () => {
    refreshAccessToken.mockRejectedValue({ message: 'offline', status: null, isNetworkError: true });
    mock.onGet('/businesses').reply(401);
    const error = await apiClient.get('/businesses').catch(e => e);
    expect(error).toBeInstanceOf(ApiError);
    expect(error.isNetworkError).toBe(true);
    expect(onSessionExpired).not.toHaveBeenCalled();
  });

  it('never tries to refresh for auth endpoints', async () => {
    mock.onPost('/auth/login').reply(401, { title: 'Invalid username or password.', code: 'unauthorized' });
    const error = await apiClient.post('/auth/login', {}).catch(e => e);
    expect(error.message).toBe('Invalid username or password.');
    expect(error.code).toBe('unauthorized');
    expect(refreshAccessToken).not.toHaveBeenCalled();
  });

  it('maps problem details: business-rule code, validation fields, network failure', async () => {
    mock.onPost('/pay').reply(422, { title: 'Payment exceeds outstanding.', code: 'overpayment', traceId: 't-1' });
    mock.onPost('/val').reply(400, { title: 'Validation failed', code: 'validation_error', errors: { amount: ['Must be positive'] } });
    mock.onGet('/down').networkError();

    const overpay = await apiClient.post('/pay').catch(e => e);
    expect([overpay.status, overpay.code, overpay.traceId]).toEqual([422, 'overpayment', 't-1']);

    const invalid = await apiClient.post('/val').catch(e => e);
    expect(invalid.message).toBe('Must be positive');
    expect(invalid.fieldErrors).toEqual({ amount: ['Must be positive'] });

    const offline = await apiClient.get('/down').catch(e => e);
    expect(offline.isNetworkError).toBe(true);
  });
});
