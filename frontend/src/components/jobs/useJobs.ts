import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { type Job, type JobFile, type JobStatus, getLetters, listJobs, setJobStatus } from '../../api/jobs'
import { listTrackedLinks } from '../../api/admin'

export const JOBS_KEY = ['admin-jobs']
export const jobKey = (id: number) => ['admin-job', id]

export function useJobs() {
  return useQuery({ queryKey: JOBS_KEY, queryFn: listJobs, retry: false, staleTime: 30_000 })
}

export const LETTERS_KEY = ['admin-letters']

const LETTERS_QUERY = { queryKey: LETTERS_KEY, queryFn: getLetters, retry: false, staleTime: Infinity }

export function useLetters() {
  return useQuery(LETTERS_QUERY)
}

/** Hämtar breven redan när man pekar på fliken, så att ingen laddtext blinkar till. */
export function usePrefetchLetters() {
  const queryClient = useQueryClient()
  return () => void queryClient.prefetchQuery(LETTERS_QUERY)
}

/** Samma nyckel som i statistiken, så att länkarna bara hämtas en gång. */
export function useTrackedLinks() {
  return useQuery({ queryKey: ['admin-links'], queryFn: listTrackedLinks, retry: false, refetchInterval: 60_000 })
}

/** Lägger in ett svar från backend i cachen, både i listan och på ansökans sida. */
export function useStoreJob() {
  const queryClient = useQueryClient()
  return (file: JobFile) => {
    queryClient.setQueryData(jobKey(file.job.id), file)
    queryClient.setQueryData<Job[]>(JOBS_KEY, (jobs) => jobs?.map((j) => (j.id === file.job.id ? { ...file.job, adText: null, letter: null } : j)))
    void queryClient.invalidateQueries({ queryKey: JOBS_KEY })
  }
}

export function useSetStatus() {
  const store = useStoreJob()
  return useMutation({
    mutationFn: ({ id, status, on, note }: { id: number; status: JobStatus; on?: string | null; note?: string | null }) =>
      setJobStatus(id, status, on, note),
    onSuccess: store,
  })
}
