import { dispatchMakersRequest } from '../../src/makers/entry.js';

export function onRequest(context) {
  return dispatchMakersRequest(context);
}
