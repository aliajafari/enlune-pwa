import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type {
  CreatePartnerInvitationRequest,
  EmotionKey,
  LocalDate,
  PartnerPermission,
} from '@enlune/core';
import { meContextKey } from '@/lib/queries';
import { isPaymentRequired } from './copy';
import { useSession } from '@/lib/session';

export const activeLinkKey = ['partner', 'link'] as const;
export const invitationsKey = (direction: 'sent' | 'received') =>
  ['partner', 'invitations', direction] as const;
export const dashboardKey = (linkId: string, date: LocalDate) =>
  ['partner', 'dashboard', linkId, date] as const;
export const feelingsKey = (linkId: string) => ['partner', 'feelings', linkId] as const;

/** Feelings and the shared day refresh while the tab is open (the web has no push yet). */
const POLL_MS = 15_000;

export function useActiveLink() {
  const { api, signedIn } = useSession();
  return useQuery({
    queryKey: activeLinkKey,
    queryFn: async () => (await api.partner.activeLink()).link,
    enabled: signedIn,
  });
}

/** Pending invitations only; answered ones are history. */
export function useInvitations(direction: 'sent' | 'received', enabled = true) {
  const { api, signedIn } = useSession();
  return useQuery({
    queryKey: invitationsKey(direction),
    queryFn: async () =>
      (await api.partner.invitations(direction)).filter(
        (i) => i.status === 'pending' && new Date(i.expiresAt).getTime() > Date.now(),
      ),
    enabled: signedIn && enabled,
  });
}

export function useDashboard(linkId: string, date: LocalDate) {
  const { api } = useSession();
  return useQuery({
    queryKey: dashboardKey(linkId, date),
    queryFn: () => api.partner.dashboard(linkId, date),
    refetchInterval: POLL_MS,
    // 402: the owner's plan ended; asking again will not change that.
    retry: (count, error) => !isPaymentRequired(error) && count < 1,
  });
}

/** Feelings in both directions, newest first. */
export function useFeelings(linkId: string) {
  const { api } = useSession();
  return useInfiniteQuery({
    queryKey: feelingsKey(linkId),
    queryFn: ({ pageParam }) => api.partner.messages(linkId, pageParam),
    initialPageParam: null as string | null,
    getNextPageParam: (last) => last.nextCursor,
    refetchInterval: POLL_MS,
    retry: (count, error) => !isPaymentRequired(error) && count < 1,
  });
}

export function usePartnerActions() {
  const { api } = useSession();
  const client = useQueryClient();
  const refresh = () =>
    Promise.all([
      client.invalidateQueries({ queryKey: ['partner'] }),
      client.invalidateQueries({ queryKey: meContextKey }),
    ]);
  return {
    invite: useMutation({
      mutationFn: (body: CreatePartnerInvitationRequest) => api.partner.invite(body),
      onSuccess: refresh,
    }),
    withdraw: useMutation({
      mutationFn: (id: string) => api.partner.revokeInvitation(id),
      onSuccess: refresh,
    }),
    accept: useMutation({ mutationFn: (id: string) => api.partner.accept(id), onSuccess: refresh }),
    decline: useMutation({
      mutationFn: (id: string) => api.partner.reject(id),
      onSuccess: refresh,
    }),
    updatePermissions: useMutation({
      mutationFn: ({ linkId, permissions }: { linkId: string; permissions: PartnerPermission[] }) =>
        api.partner.updatePermissions(linkId, permissions),
      onSuccess: refresh,
    }),
    unlink: useMutation({
      mutationFn: (linkId: string) => api.partner.unlink(linkId),
      onSuccess: refresh,
    }),
  };
}

export function useSendFeeling(linkId: string) {
  const { api } = useSession();
  const client = useQueryClient();
  return useMutation({
    mutationFn: (key: EmotionKey) => api.partner.send(linkId, key),
    onSuccess: () => client.invalidateQueries({ queryKey: feelingsKey(linkId) }),
  });
}
