// The project originally got its type definitions from the "typings" tool, whose
// registry (api.typings.org) no longer exists. The definitions now come from
// @types/* packages; this file maps the two names the code uses from the old
// definitions onto their @types equivalents.
import { InjectedRouter } from 'react-router';
import { Location as HistoryLocation } from 'history';

declare module 'react-router' {
  export type IRouter = InjectedRouter;
}

declare global {
  namespace HistoryModule {
    type Location = HistoryLocation;
  }
}
