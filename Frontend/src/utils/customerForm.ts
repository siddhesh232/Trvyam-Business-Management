import type { Customer, ResolveCustomerRequest, UpdateCustomerRequest } from '../types/api';
import { dobTextToIso, isoToDobText } from './dateOfBirth';
import type { CustomerFormValues } from './validation';

export const emptyCustomerForm = (): CustomerFormValues => ({ mobile: '', name: '', address: '', gstin: '', stateCode: '', dateOfBirth: '' });

export const customerToForm = (c: Customer): CustomerFormValues => ({ mobile: c.mobile, name: c.name, address: c.address ?? '', gstin: c.gstin ?? '', stateCode: c.stateCode ?? '', dateOfBirth: isoToDobText(c.dateOfBirth) });

const orNull = (value: string) => value.trim() || null;

/** Typed strings -> request. The mobile is sent as typed; the server normalises it and finds the existing customer. */
export const toResolveRequest = (values: CustomerFormValues): ResolveCustomerRequest => ({
  mobile: values.mobile.trim(),
  name: orNull(values.name),
  address: orNull(values.address),
  stateCode: orNull(values.stateCode),
  gstin: values.gstin.trim().toUpperCase() || null,
  dateOfBirth: dobTextToIso(values.dateOfBirth),
});

export const toUpdateCustomerRequest = (values: CustomerFormValues): UpdateCustomerRequest => ({
  dateOfBirth: dobTextToIso(values.dateOfBirth),
  name: values.name.trim(),
  address: orNull(values.address),
  stateCode: orNull(values.stateCode),
  gstin: values.gstin.trim().toUpperCase() || null,
});
