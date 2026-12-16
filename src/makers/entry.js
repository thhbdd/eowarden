import { getStore } from '@edgeone/pages-blob';

// Makers includes the built router beside its generated function entry point.
const handlerUrl = new URL('./included_files/build/makers-handler.mjs', import.meta.url);

export async function dispatchMakersRequest(context) {
  const { handleMakersRequest } = await import(handlerUrl.href);
  let store;
  const getAttachmentStore = () => store ??= getStore({ name: 'nodewarden-files', consistency: 'strong' });
  return handleMakersRequest(context, getAttachmentStore);
}
