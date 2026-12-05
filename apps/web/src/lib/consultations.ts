import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
} from '@tanstack/react-query';
import {
  ApiError,
  type Consultation,
  type ConsultationRole,
  type DoctorReview,
  type MessageAttachment,
  type SendMessageRequest,
  type SubmitReviewRequest,
  type UpdateOwnDoctorProfileRequest,
} from '@enlune/core';
import { useSession } from './session';

export const doctorsKey = ['doctors'] as const;
export const myConsultationsKey = ['consultations', 'mine'] as const;
export const doctorInboxKey = ['consultations', 'inbox'] as const;
export const consultationKey = (id: string) => ['consultations', 'detail', id] as const;
export const messagesKey = (id: string) => ['consultations', 'messages', id] as const;
export const myReviewKey = (consultationId: string) => ['reviews', 'mine', consultationId] as const;
export const doctorReviewsKey = (doctorId: string) => ['reviews', 'doctor', doctorId] as const;
export const ownDoctorProfileKey = ['doctor', 'profile'] as const;

/** There is no realtime channel yet, so open chats poll. */
export const CHAT_POLL_MS = 5_000;
const LIST_POLL_MS = 15_000;
/** Download links are short-lived; ask for a fresh one before it runs out. */
const URL_STALE_MS = 4 * 60 * 1000;

export const isOpen = (c: Pick<Consultation, 'status'>) =>
  c.status === 'pending' || c.status === 'accepted';

export function sortConsultations(items: Consultation[]): Consultation[] {
  return [...items].sort((a, b) => {
    const open = Number(isOpen(b)) - Number(isOpen(a));
    return open !== 0 ? open : b.createdAt.localeCompare(a.createdAt);
  });
}

/**
 * The chat is readable by both sides while accepted and by the patient once closed. Pending,
 * declined and cancelled requests have no chat (the endpoint answers 403), so it is not fetched.
 */
export function canReadMessages(c: Pick<Consultation, 'status' | 'viewerRole'>) {
  return c.status === 'accepted' || (c.status === 'closed' && c.viewerRole === 'user');
}

export function useDoctors() {
  const { api, signedIn } = useSession();
  return useQuery({
    queryKey: doctorsKey,
    queryFn: () => api.doctors.list(),
    enabled: signedIn,
    staleTime: 60_000,
  });
}

/** The patient's consultations, open ones first, newest first inside each group. */
export function useMyConsultations() {
  const { api, signedIn } = useSession();
  return useQuery({
    queryKey: myConsultationsKey,
    queryFn: () => api.consultations.mine(),
    select: sortConsultations,
    enabled: signedIn,
    refetchInterval: LIST_POLL_MS,
  });
}

/** Pending and accepted requests addressed to the signed-in doctor. */
export function useDoctorInbox() {
  const { api, signedIn } = useSession();
  return useQuery({
    queryKey: doctorInboxKey,
    queryFn: () => api.consultations.inbox(),
    select: sortConsultations,
    enabled: signedIn,
    refetchInterval: LIST_POLL_MS,
  });
}

export function useConsultation(id: string) {
  const { api } = useSession();
  return useQuery({
    queryKey: consultationKey(id),
    queryFn: () => api.consultations.get(id),
    refetchInterval: (query) =>
      query.state.data && isOpen(query.state.data) ? CHAT_POLL_MS : false,
    retry: (count, error) => !(error instanceof ApiError && error.status < 500) && count < 1,
  });
}

/** Chat messages, newest first in pages of 30. Polls while `live`. */
export function useMessages(id: string, live: boolean, enabled = true) {
  const { api } = useSession();
  return useInfiniteQuery({
    queryKey: messagesKey(id),
    queryFn: ({ pageParam }) => api.consultations.messages(id, pageParam),
    initialPageParam: null as string | null,
    getNextPageParam: (last) => last.nextCursor,
    refetchInterval: live ? CHAT_POLL_MS : false,
    enabled,
  });
}

function refreshLists(client: QueryClient, consultation?: Consultation) {
  if (consultation) client.setQueryData(consultationKey(consultation.id), consultation);
  return Promise.all([
    client.invalidateQueries({ queryKey: myConsultationsKey }),
    client.invalidateQueries({ queryKey: doctorInboxKey }),
  ]);
}

export function useConsultationActions() {
  const { api } = useSession();
  const client = useQueryClient();
  const onSuccess = (consultation: Consultation) => refreshLists(client, consultation);
  return {
    request: useMutation({
      mutationFn: (doctorId: string) => api.consultations.request(doctorId),
      onSuccess,
    }),
    cancel: useMutation({ mutationFn: (id: string) => api.consultations.cancel(id), onSuccess }),
    close: useMutation({
      mutationFn: ({ id, as }: { id: string; as: ConsultationRole }) =>
        api.consultations.close(id, as),
      onSuccess,
    }),
    accept: useMutation({ mutationFn: (id: string) => api.consultations.accept(id), onSuccess }),
    reject: useMutation({ mutationFn: (id: string) => api.consultations.reject(id), onSuccess }),
  };
}

export function useSendMessage(id: string) {
  const { api } = useSession();
  const client = useQueryClient();
  return useMutation({
    mutationFn: (body: SendMessageRequest) => api.consultations.send(id, body),
    onSuccess: () => client.invalidateQueries({ queryKey: messagesKey(id) }),
  });
}

/** A short-lived link to a chat file (photo preview, PDF, voice note). */
export function useAttachmentUrl(
  consultationId: string,
  attachment: MessageAttachment,
  variant: 'primary' | 'thumbnail',
  enabled = true,
) {
  const { api } = useSession();
  return useQuery({
    queryKey: ['attachments', 'url', attachment.id, variant],
    queryFn: () => api.attachments.download(consultationId, attachment.id, variant),
    staleTime: URL_STALE_MS,
    gcTime: URL_STALE_MS,
    enabled,
  });
}

/** The patient's own review of a consultation, or null while they have not rated it. */
export function useMyReview(consultationId: string) {
  const { api } = useSession();
  return useQuery({
    queryKey: myReviewKey(consultationId),
    queryFn: async (): Promise<DoctorReview | null> => {
      try {
        return await api.reviews.mine(consultationId);
      } catch (error) {
        if (error instanceof ApiError && error.status === 404) return null;
        throw error;
      }
    },
  });
}

export function useSubmitReview(consultationId: string, doctorId: string) {
  const { api } = useSession();
  const client = useQueryClient();
  return useMutation({
    mutationFn: (body: SubmitReviewRequest) => api.reviews.submit(consultationId, body),
    onSuccess: (review) => {
      client.setQueryData(myReviewKey(consultationId), review);
      return client.invalidateQueries({ queryKey: doctorReviewsKey(doctorId) });
    },
  });
}

/** Published reviews of a doctor, newest first, a page at a time. */
export function useDoctorReviews(doctorId: string) {
  const { api } = useSession();
  return useInfiniteQuery({
    queryKey: doctorReviewsKey(doctorId),
    queryFn: ({ pageParam }) => api.reviews.forDoctor(doctorId, pageParam),
    initialPageParam: null as string | null,
    getNextPageParam: (last) => last.nextBefore,
  });
}

/** The signed-in doctor's own profile (doctor workspace). */
export function useOwnDoctorProfile() {
  const { api, signedIn } = useSession();
  return useQuery({
    queryKey: ownDoctorProfileKey,
    queryFn: () => api.doctors.mine(),
    enabled: signedIn,
  });
}

export function useUpdateOwnDoctorProfile() {
  const { api } = useSession();
  const client = useQueryClient();
  return useMutation({
    mutationFn: (body: UpdateOwnDoctorProfileRequest) => api.doctors.updateMine(body),
    onSuccess: (profile) => {
      client.setQueryData(ownDoctorProfileKey, profile);
      return client.invalidateQueries({ queryKey: doctorsKey });
    },
  });
}
