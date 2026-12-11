import type { BusinessDetail, CreateBusinessRequest, UpdateBusinessRequest } from '../types/api';
import type { BusinessFormValues } from './validation';

export const emptyBusinessForm = (): BusinessFormValues => ({ name: '', category: '', description: '', gstNumber: '', stateCode: '', addressLine: '', phone: '', email: '' });

export const businessToForm = (b: BusinessDetail): BusinessFormValues => ({
  name: b.name,
  category: b.category ?? '',
  description: b.description ?? '',
  gstNumber: b.gstNumber ?? '',
  stateCode: b.stateCode ?? '',
  addressLine: b.addressLine ?? '',
  phone: b.phone ?? '',
  email: b.email ?? '',
});

const orNull = (value: string) => value.trim() || null;

function common(values: BusinessFormValues) {
  return {
    name: values.name.trim(),
    category: orNull(values.category),
    description: orNull(values.description),
    gstNumber: values.gstNumber.trim().toUpperCase() || null,
    stateCode: orNull(values.stateCode),
    addressLine: orNull(values.addressLine),
    phone: orNull(values.phone),
    email: orNull(values.email),
  };
}

export const toCreateBusinessRequest = (values: BusinessFormValues, team: { memberIds: number[]; employeeIds: number[] }): CreateBusinessRequest => ({
  ...common(values),
  logoUrl: null,
  memberIds: team.memberIds,
  employeeIds: team.employeeIds,
});

export const toUpdateBusinessRequest = (existing: BusinessDetail, values: BusinessFormValues, isActive: boolean): UpdateBusinessRequest => ({
  ...common(values),
  logoUrl: existing.logoUrl ?? null,
  isActive,
});
