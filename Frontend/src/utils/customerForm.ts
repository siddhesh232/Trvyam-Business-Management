import type { Customer, ResolveCustomerRequest, UpdateCustomerRequest } from '../types/api';
import type { CustomerFormValues } from './validation';

export const emptyCustomerForm = (): CustomerFormValues => ({ mobile: '', name: '', address: '', gstin: '', stateCode: '' });

export const customerToForm = (c: Customer): CustomerFormValues => ({ mobile: c.mobile, name: c.name, address: c.address ?? '', gstin: c.gstin ?? '', stateCode: c.stateCode ?? '' });

const orNull = (value: string) => value.trim() || null;

/** Typed strings -> request. The mobile is sent as typed; the server normalises it and finds the existing customer. */
export const toResolveRequest = (values: CustomerFormValues): ResolveCustomerRequest => ({
  mobile: values.mobile.trim(),
  name: orNull(values.name),
  address: orNull(values.address),
  stateCode: orNull(values.stateCode),
  gstin: values.gstin.trim().toUpperCase() || null,
});

export const toUpdateCustomerRequest = (values: CustomerFormValues): UpdateCustomerRequest => ({
  name: values.name.trim(),
  address: orNull(values.address),
  stateCode: orNull(values.stateCode),
  gstin: values.gstin.trim().toUpperCase() || null,
});
