import { businessAdminService } from '../../src/services/businessAdminService';
import { emptyPermissions } from '../../src/utils/permissions';
import { apiClient } from '../../src/utils/apiClient';

describe('businessAdminService', () => {
  afterEach(() => jest.restoreAllMocks());

  it('reads the Can* wire form into PermissionKey flags', async () => {
    const get = jest.spyOn(apiClient, 'get').mockResolvedValue({ data: { canViewBusiness: true, canAddExpenses: true } });
    const result = await businessAdminService.getPermissions(7, 2);
    expect(get).toHaveBeenCalledWith('/businesses/7/members/2/permissions');
    expect(result.ViewBusiness).toBe(true);
    expect(result.AddExpenses).toBe(true);
    expect(result.ViewSales).toBe(false);
  });

  it('writes all 21 flags in the Can* wire form', async () => {
    const put = jest.spyOn(apiClient, 'put').mockResolvedValue({ data: { canViewSales: true } });
    await businessAdminService.setPermissions(7, 2, { ...emptyPermissions(), ViewSales: true });
    const [url, body] = put.mock.calls[0] as [string, Record<string, boolean>];
    expect(url).toBe('/businesses/7/members/2/permissions');
    expect(Object.keys(body)).toHaveLength(21);
    expect(body.canViewSales).toBe(true);
    expect(body.canAddSales).toBe(false);
  });

  it('replaces the team with member and employee ids', async () => {
    const put = jest.spyOn(apiClient, 'put').mockResolvedValue({ data: { id: 7 } });
    await businessAdminService.setMembers(7, { memberIds: [2], employeeIds: [3] });
    expect(put).toHaveBeenCalledWith('/businesses/7/members', { memberIds: [2], employeeIds: [3] });
  });
});
