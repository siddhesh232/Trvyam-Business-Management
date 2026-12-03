import React from 'react';
import { fireEvent } from '@testing-library/react-native';
import { BusinessListScreen } from '../../src/screens/Business/BusinessListScreen';
import { businessService } from '../../src/services/businessService';
import { adminUser, memberUser, renderWithStore, resetMocks, stateFor } from '../../test-utils/renderWithProviders';

const mockNavigate = jest.fn();
jest.mock('@react-navigation/native', () => ({ ...jest.requireActual('@react-navigation/native'), useNavigation: () => ({ navigate: mockNavigate }) }));
jest.mock('../../src/services/businessService');
const businesses = businessService as jest.Mocked<typeof businessService>;

describe('BusinessListScreen', () => {
  beforeEach(() => {
    resetMocks(businesses);
    mockNavigate.mockClear();
    businesses.list.mockResolvedValue({ items: [{ id: 7, name: 'Shree Traders', isActive: true, memberCount: 2 }], total: 1, page: 1, pageSize: 20 });
  });

  it('lets the Admin start a new business', async () => {
    const { findByTestId } = renderWithStore(<BusinessListScreen />, stateFor(adminUser));
    await findByTestId('business-7');
    fireEvent.press(await findByTestId('new-business'));
    expect(mockNavigate).toHaveBeenCalledWith('BusinessForm', {});
  });

  it('lets the Admin open the all-customers list', async () => {
    const { findByTestId } = renderWithStore(<BusinessListScreen />, stateFor(adminUser));
    await findByTestId('business-7');
    fireEvent.press(await findByTestId('all-customers'));
    expect(mockNavigate).toHaveBeenCalledWith('AllCustomers');
  });

  it('does not offer it to a member', async () => {
    const { findByTestId, queryByTestId } = renderWithStore(<BusinessListScreen />, stateFor(memberUser));
    await findByTestId('business-7');
    expect(queryByTestId('new-business')).toBeNull();
    expect(queryByTestId('all-customers')).toBeNull();
  });

  it('opens a business when tapped', async () => {
    const { findByTestId } = renderWithStore(<BusinessListScreen />, stateFor(adminUser));
    fireEvent.press(await findByTestId('business-7'));
    expect(mockNavigate).toHaveBeenCalledWith('Businesses', { screen: 'BusinessDetail', params: { businessId: 7, name: 'Shree Traders' } });
  });
});
