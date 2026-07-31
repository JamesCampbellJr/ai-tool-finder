// Ambient module declaration for @pagefind/default-ui, which ships without
// TypeScript types. The PagefindUI class is only used inside a client-side
// <script> (search.astro); this declaration keeps `astro check` green.
declare module "@pagefind/default-ui" {
  export class PagefindUI {
    constructor(options: {
      element: string | HTMLElement;
      showSubResults?: boolean;
      resetStyles?: boolean;
      [key: string]: unknown;
    });
    triggerSearch(term: string): void;
  }
}
