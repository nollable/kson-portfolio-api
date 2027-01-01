export const LIST_PATH = '/admin/homelab'
export const LOOK_PATH = '/admin/homelab?tab=look'
export const NEW_PATH = '/admin/homelab/new'
/** Under machine/, så att en maskin som heter "new" inte krockar med formuläret för en ny. */
export const editPath = (id: string) => `/admin/homelab/machine/${encodeURIComponent(id)}`

export const MACHINES_KEY = ['admin-machines']
