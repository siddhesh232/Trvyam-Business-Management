import type { RootState } from '../reducers';

export const selectMembers = (s: RootState) => s.member.items;
export const selectMemberState = (s: RootState) => s.member;
export const selectMemberById = (id: number) => (s: RootState) => s.member.items.find(m => m.id === id);
