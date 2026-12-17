
import type { DefineComponent, SlotsType } from 'vue'
type IslandComponent<T> = DefineComponent<{}, {refresh: () => Promise<void>}, {}, {}, {}, {}, {}, {}, {}, {}, {}, {}, SlotsType<{ fallback: { error: unknown } }>> & T

type HydrationStrategies = {
  hydrateOnVisible?: IntersectionObserverInit | true
  hydrateOnIdle?: number | true
  hydrateOnInteraction?: keyof HTMLElementEventMap | Array<keyof HTMLElementEventMap> | true
  hydrateOnMediaQuery?: string
  hydrateAfter?: number
  hydrateWhen?: boolean
  hydrateNever?: true
}
type LazyComponent<T> = DefineComponent<HydrationStrategies, {}, {}, {}, {}, {}, {}, { hydrated: () => void }> & T

interface _GlobalComponents {
  CanvasUnitActions: typeof import("../../components/CanvasUnitActions.vue")['default']
  DocumentCanvas: typeof import("../../components/DocumentCanvas.vue")['default']
  LivePdfPreview: typeof import("../../components/LivePdfPreview.vue")['default']
  NewTemplateDialog: typeof import("../../components/NewTemplateDialog.vue")['default']
  NodeTree: typeof import("../../components/NodeTree.vue")['default']
  PropertyForm: typeof import("../../components/PropertyForm.vue")['default']
  PropertyInspector: typeof import("../../components/PropertyInspector.vue")['default']
  TextTemplateEditor: typeof import("../../components/TextTemplateEditor.vue")['default']
  UnitPalette: typeof import("../../components/UnitPalette.vue")['default']
  UnitPicker: typeof import("../../components/UnitPicker.vue")['default']
  UnitTree: typeof import("../../components/UnitTree.vue")['default']
  VisualUnit: typeof import("../../components/VisualUnit.vue")['default']
  NuxtWelcome: typeof import("../../node_modules/.pnpm/nuxt@3.21.11_@oxc-project+types@0.143.0_@vue+compiler-sfc@3.5.45_bare-buffer@3.7.1_cac@_55e3b61bbc97765e0309ca30792f9bba/node_modules/nuxt/dist/app/components/welcome.vue")['default']
  NuxtLayout: typeof import("../../node_modules/.pnpm/nuxt@3.21.11_@oxc-project+types@0.143.0_@vue+compiler-sfc@3.5.45_bare-buffer@3.7.1_cac@_55e3b61bbc97765e0309ca30792f9bba/node_modules/nuxt/dist/app/components/nuxt-layout")['default']
  NuxtErrorBoundary: typeof import("../../node_modules/.pnpm/nuxt@3.21.11_@oxc-project+types@0.143.0_@vue+compiler-sfc@3.5.45_bare-buffer@3.7.1_cac@_55e3b61bbc97765e0309ca30792f9bba/node_modules/nuxt/dist/app/components/nuxt-error-boundary.vue")['default']
  ClientOnly: typeof import("../../node_modules/.pnpm/nuxt@3.21.11_@oxc-project+types@0.143.0_@vue+compiler-sfc@3.5.45_bare-buffer@3.7.1_cac@_55e3b61bbc97765e0309ca30792f9bba/node_modules/nuxt/dist/app/components/client-only")['default']
  DevOnly: typeof import("../../node_modules/.pnpm/nuxt@3.21.11_@oxc-project+types@0.143.0_@vue+compiler-sfc@3.5.45_bare-buffer@3.7.1_cac@_55e3b61bbc97765e0309ca30792f9bba/node_modules/nuxt/dist/app/components/dev-only")['default']
  ServerPlaceholder: typeof import("../../node_modules/.pnpm/nuxt@3.21.11_@oxc-project+types@0.143.0_@vue+compiler-sfc@3.5.45_bare-buffer@3.7.1_cac@_55e3b61bbc97765e0309ca30792f9bba/node_modules/nuxt/dist/app/components/server-placeholder")['default']
  NuxtLink: typeof import("../../node_modules/.pnpm/nuxt@3.21.11_@oxc-project+types@0.143.0_@vue+compiler-sfc@3.5.45_bare-buffer@3.7.1_cac@_55e3b61bbc97765e0309ca30792f9bba/node_modules/nuxt/dist/app/components/nuxt-link")['default']
  NuxtLoadingIndicator: typeof import("../../node_modules/.pnpm/nuxt@3.21.11_@oxc-project+types@0.143.0_@vue+compiler-sfc@3.5.45_bare-buffer@3.7.1_cac@_55e3b61bbc97765e0309ca30792f9bba/node_modules/nuxt/dist/app/components/nuxt-loading-indicator")['default']
  NuxtTime: typeof import("../../node_modules/.pnpm/nuxt@3.21.11_@oxc-project+types@0.143.0_@vue+compiler-sfc@3.5.45_bare-buffer@3.7.1_cac@_55e3b61bbc97765e0309ca30792f9bba/node_modules/nuxt/dist/app/components/nuxt-time.vue")['default']
  NuxtRouteAnnouncer: typeof import("../../node_modules/.pnpm/nuxt@3.21.11_@oxc-project+types@0.143.0_@vue+compiler-sfc@3.5.45_bare-buffer@3.7.1_cac@_55e3b61bbc97765e0309ca30792f9bba/node_modules/nuxt/dist/app/components/nuxt-route-announcer")['default']
  NuxtImg: typeof import("../../node_modules/.pnpm/nuxt@3.21.11_@oxc-project+types@0.143.0_@vue+compiler-sfc@3.5.45_bare-buffer@3.7.1_cac@_55e3b61bbc97765e0309ca30792f9bba/node_modules/nuxt/dist/app/components/nuxt-stubs")['NuxtImg']
  NuxtPicture: typeof import("../../node_modules/.pnpm/nuxt@3.21.11_@oxc-project+types@0.143.0_@vue+compiler-sfc@3.5.45_bare-buffer@3.7.1_cac@_55e3b61bbc97765e0309ca30792f9bba/node_modules/nuxt/dist/app/components/nuxt-stubs")['NuxtPicture']
  NuxtPage: typeof import("../../node_modules/.pnpm/nuxt@3.21.11_@oxc-project+types@0.143.0_@vue+compiler-sfc@3.5.45_bare-buffer@3.7.1_cac@_55e3b61bbc97765e0309ca30792f9bba/node_modules/nuxt/dist/pages/runtime/page")['default']
  NoScript: typeof import("../../node_modules/.pnpm/nuxt@3.21.11_@oxc-project+types@0.143.0_@vue+compiler-sfc@3.5.45_bare-buffer@3.7.1_cac@_55e3b61bbc97765e0309ca30792f9bba/node_modules/nuxt/dist/head/runtime/components")['NoScript']
  Link: typeof import("../../node_modules/.pnpm/nuxt@3.21.11_@oxc-project+types@0.143.0_@vue+compiler-sfc@3.5.45_bare-buffer@3.7.1_cac@_55e3b61bbc97765e0309ca30792f9bba/node_modules/nuxt/dist/head/runtime/components")['Link']
  Base: typeof import("../../node_modules/.pnpm/nuxt@3.21.11_@oxc-project+types@0.143.0_@vue+compiler-sfc@3.5.45_bare-buffer@3.7.1_cac@_55e3b61bbc97765e0309ca30792f9bba/node_modules/nuxt/dist/head/runtime/components")['Base']
  Title: typeof import("../../node_modules/.pnpm/nuxt@3.21.11_@oxc-project+types@0.143.0_@vue+compiler-sfc@3.5.45_bare-buffer@3.7.1_cac@_55e3b61bbc97765e0309ca30792f9bba/node_modules/nuxt/dist/head/runtime/components")['Title']
  Meta: typeof import("../../node_modules/.pnpm/nuxt@3.21.11_@oxc-project+types@0.143.0_@vue+compiler-sfc@3.5.45_bare-buffer@3.7.1_cac@_55e3b61bbc97765e0309ca30792f9bba/node_modules/nuxt/dist/head/runtime/components")['Meta']
  Style: typeof import("../../node_modules/.pnpm/nuxt@3.21.11_@oxc-project+types@0.143.0_@vue+compiler-sfc@3.5.45_bare-buffer@3.7.1_cac@_55e3b61bbc97765e0309ca30792f9bba/node_modules/nuxt/dist/head/runtime/components")['Style']
  Head: typeof import("../../node_modules/.pnpm/nuxt@3.21.11_@oxc-project+types@0.143.0_@vue+compiler-sfc@3.5.45_bare-buffer@3.7.1_cac@_55e3b61bbc97765e0309ca30792f9bba/node_modules/nuxt/dist/head/runtime/components")['Head']
  Html: typeof import("../../node_modules/.pnpm/nuxt@3.21.11_@oxc-project+types@0.143.0_@vue+compiler-sfc@3.5.45_bare-buffer@3.7.1_cac@_55e3b61bbc97765e0309ca30792f9bba/node_modules/nuxt/dist/head/runtime/components")['Html']
  Body: typeof import("../../node_modules/.pnpm/nuxt@3.21.11_@oxc-project+types@0.143.0_@vue+compiler-sfc@3.5.45_bare-buffer@3.7.1_cac@_55e3b61bbc97765e0309ca30792f9bba/node_modules/nuxt/dist/head/runtime/components")['Body']
  NuxtIsland: typeof import("../../node_modules/.pnpm/nuxt@3.21.11_@oxc-project+types@0.143.0_@vue+compiler-sfc@3.5.45_bare-buffer@3.7.1_cac@_55e3b61bbc97765e0309ca30792f9bba/node_modules/nuxt/dist/app/components/nuxt-island")['default']
  LazyCanvasUnitActions: LazyComponent<typeof import("../../components/CanvasUnitActions.vue")['default']>
  LazyDocumentCanvas: LazyComponent<typeof import("../../components/DocumentCanvas.vue")['default']>
  LazyLivePdfPreview: LazyComponent<typeof import("../../components/LivePdfPreview.vue")['default']>
  LazyNewTemplateDialog: LazyComponent<typeof import("../../components/NewTemplateDialog.vue")['default']>
  LazyNodeTree: LazyComponent<typeof import("../../components/NodeTree.vue")['default']>
  LazyPropertyForm: LazyComponent<typeof import("../../components/PropertyForm.vue")['default']>
  LazyPropertyInspector: LazyComponent<typeof import("../../components/PropertyInspector.vue")['default']>
  LazyTextTemplateEditor: LazyComponent<typeof import("../../components/TextTemplateEditor.vue")['default']>
  LazyUnitPalette: LazyComponent<typeof import("../../components/UnitPalette.vue")['default']>
  LazyUnitPicker: LazyComponent<typeof import("../../components/UnitPicker.vue")['default']>
  LazyUnitTree: LazyComponent<typeof import("../../components/UnitTree.vue")['default']>
  LazyVisualUnit: LazyComponent<typeof import("../../components/VisualUnit.vue")['default']>
  LazyNuxtWelcome: LazyComponent<typeof import("../../node_modules/.pnpm/nuxt@3.21.11_@oxc-project+types@0.143.0_@vue+compiler-sfc@3.5.45_bare-buffer@3.7.1_cac@_55e3b61bbc97765e0309ca30792f9bba/node_modules/nuxt/dist/app/components/welcome.vue")['default']>
  LazyNuxtLayout: LazyComponent<typeof import("../../node_modules/.pnpm/nuxt@3.21.11_@oxc-project+types@0.143.0_@vue+compiler-sfc@3.5.45_bare-buffer@3.7.1_cac@_55e3b61bbc97765e0309ca30792f9bba/node_modules/nuxt/dist/app/components/nuxt-layout")['default']>
  LazyNuxtErrorBoundary: LazyComponent<typeof import("../../node_modules/.pnpm/nuxt@3.21.11_@oxc-project+types@0.143.0_@vue+compiler-sfc@3.5.45_bare-buffer@3.7.1_cac@_55e3b61bbc97765e0309ca30792f9bba/node_modules/nuxt/dist/app/components/nuxt-error-boundary.vue")['default']>
  LazyClientOnly: LazyComponent<typeof import("../../node_modules/.pnpm/nuxt@3.21.11_@oxc-project+types@0.143.0_@vue+compiler-sfc@3.5.45_bare-buffer@3.7.1_cac@_55e3b61bbc97765e0309ca30792f9bba/node_modules/nuxt/dist/app/components/client-only")['default']>
  LazyDevOnly: LazyComponent<typeof import("../../node_modules/.pnpm/nuxt@3.21.11_@oxc-project+types@0.143.0_@vue+compiler-sfc@3.5.45_bare-buffer@3.7.1_cac@_55e3b61bbc97765e0309ca30792f9bba/node_modules/nuxt/dist/app/components/dev-only")['default']>
  LazyServerPlaceholder: LazyComponent<typeof import("../../node_modules/.pnpm/nuxt@3.21.11_@oxc-project+types@0.143.0_@vue+compiler-sfc@3.5.45_bare-buffer@3.7.1_cac@_55e3b61bbc97765e0309ca30792f9bba/node_modules/nuxt/dist/app/components/server-placeholder")['default']>
  LazyNuxtLink: LazyComponent<typeof import("../../node_modules/.pnpm/nuxt@3.21.11_@oxc-project+types@0.143.0_@vue+compiler-sfc@3.5.45_bare-buffer@3.7.1_cac@_55e3b61bbc97765e0309ca30792f9bba/node_modules/nuxt/dist/app/components/nuxt-link")['default']>
  LazyNuxtLoadingIndicator: LazyComponent<typeof import("../../node_modules/.pnpm/nuxt@3.21.11_@oxc-project+types@0.143.0_@vue+compiler-sfc@3.5.45_bare-buffer@3.7.1_cac@_55e3b61bbc97765e0309ca30792f9bba/node_modules/nuxt/dist/app/components/nuxt-loading-indicator")['default']>
  LazyNuxtTime: LazyComponent<typeof import("../../node_modules/.pnpm/nuxt@3.21.11_@oxc-project+types@0.143.0_@vue+compiler-sfc@3.5.45_bare-buffer@3.7.1_cac@_55e3b61bbc97765e0309ca30792f9bba/node_modules/nuxt/dist/app/components/nuxt-time.vue")['default']>
  LazyNuxtRouteAnnouncer: LazyComponent<typeof import("../../node_modules/.pnpm/nuxt@3.21.11_@oxc-project+types@0.143.0_@vue+compiler-sfc@3.5.45_bare-buffer@3.7.1_cac@_55e3b61bbc97765e0309ca30792f9bba/node_modules/nuxt/dist/app/components/nuxt-route-announcer")['default']>
  LazyNuxtImg: LazyComponent<typeof import("../../node_modules/.pnpm/nuxt@3.21.11_@oxc-project+types@0.143.0_@vue+compiler-sfc@3.5.45_bare-buffer@3.7.1_cac@_55e3b61bbc97765e0309ca30792f9bba/node_modules/nuxt/dist/app/components/nuxt-stubs")['NuxtImg']>
  LazyNuxtPicture: LazyComponent<typeof import("../../node_modules/.pnpm/nuxt@3.21.11_@oxc-project+types@0.143.0_@vue+compiler-sfc@3.5.45_bare-buffer@3.7.1_cac@_55e3b61bbc97765e0309ca30792f9bba/node_modules/nuxt/dist/app/components/nuxt-stubs")['NuxtPicture']>
  LazyNuxtPage: LazyComponent<typeof import("../../node_modules/.pnpm/nuxt@3.21.11_@oxc-project+types@0.143.0_@vue+compiler-sfc@3.5.45_bare-buffer@3.7.1_cac@_55e3b61bbc97765e0309ca30792f9bba/node_modules/nuxt/dist/pages/runtime/page")['default']>
  LazyNoScript: LazyComponent<typeof import("../../node_modules/.pnpm/nuxt@3.21.11_@oxc-project+types@0.143.0_@vue+compiler-sfc@3.5.45_bare-buffer@3.7.1_cac@_55e3b61bbc97765e0309ca30792f9bba/node_modules/nuxt/dist/head/runtime/components")['NoScript']>
  LazyLink: LazyComponent<typeof import("../../node_modules/.pnpm/nuxt@3.21.11_@oxc-project+types@0.143.0_@vue+compiler-sfc@3.5.45_bare-buffer@3.7.1_cac@_55e3b61bbc97765e0309ca30792f9bba/node_modules/nuxt/dist/head/runtime/components")['Link']>
  LazyBase: LazyComponent<typeof import("../../node_modules/.pnpm/nuxt@3.21.11_@oxc-project+types@0.143.0_@vue+compiler-sfc@3.5.45_bare-buffer@3.7.1_cac@_55e3b61bbc97765e0309ca30792f9bba/node_modules/nuxt/dist/head/runtime/components")['Base']>
  LazyTitle: LazyComponent<typeof import("../../node_modules/.pnpm/nuxt@3.21.11_@oxc-project+types@0.143.0_@vue+compiler-sfc@3.5.45_bare-buffer@3.7.1_cac@_55e3b61bbc97765e0309ca30792f9bba/node_modules/nuxt/dist/head/runtime/components")['Title']>
  LazyMeta: LazyComponent<typeof import("../../node_modules/.pnpm/nuxt@3.21.11_@oxc-project+types@0.143.0_@vue+compiler-sfc@3.5.45_bare-buffer@3.7.1_cac@_55e3b61bbc97765e0309ca30792f9bba/node_modules/nuxt/dist/head/runtime/components")['Meta']>
  LazyStyle: LazyComponent<typeof import("../../node_modules/.pnpm/nuxt@3.21.11_@oxc-project+types@0.143.0_@vue+compiler-sfc@3.5.45_bare-buffer@3.7.1_cac@_55e3b61bbc97765e0309ca30792f9bba/node_modules/nuxt/dist/head/runtime/components")['Style']>
  LazyHead: LazyComponent<typeof import("../../node_modules/.pnpm/nuxt@3.21.11_@oxc-project+types@0.143.0_@vue+compiler-sfc@3.5.45_bare-buffer@3.7.1_cac@_55e3b61bbc97765e0309ca30792f9bba/node_modules/nuxt/dist/head/runtime/components")['Head']>
  LazyHtml: LazyComponent<typeof import("../../node_modules/.pnpm/nuxt@3.21.11_@oxc-project+types@0.143.0_@vue+compiler-sfc@3.5.45_bare-buffer@3.7.1_cac@_55e3b61bbc97765e0309ca30792f9bba/node_modules/nuxt/dist/head/runtime/components")['Html']>
  LazyBody: LazyComponent<typeof import("../../node_modules/.pnpm/nuxt@3.21.11_@oxc-project+types@0.143.0_@vue+compiler-sfc@3.5.45_bare-buffer@3.7.1_cac@_55e3b61bbc97765e0309ca30792f9bba/node_modules/nuxt/dist/head/runtime/components")['Body']>
  LazyNuxtIsland: LazyComponent<typeof import("../../node_modules/.pnpm/nuxt@3.21.11_@oxc-project+types@0.143.0_@vue+compiler-sfc@3.5.45_bare-buffer@3.7.1_cac@_55e3b61bbc97765e0309ca30792f9bba/node_modules/nuxt/dist/app/components/nuxt-island")['default']>
}

declare module 'vue' {
  export interface GlobalComponents extends _GlobalComponents { }
}

export {}
